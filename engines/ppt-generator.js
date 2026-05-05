/**
 * PPT Generator - 核心渲染引擎
 * 
 * 職責：
 * 1. 載入設計系統
 * 2. 根據 slide 決策陣列，依次渲染每頁
 * 3. 輸出 .pptx 檔案
 */

const PptxGenJS = require('pptxgenjs');
const path = require('path');
const fs = require('fs');
const { loadDesignSystem } = require('../design-systems');
const { getLayout, LAYOUTS } = require('../layouts');
const ResponsiveLayoutEngine = require('./responsive-layout');

// 標準投影片尺寸（10" x 5.625"，16:9，與你的現有 PPT 一致）
const SLIDE_WIDTH_INCH = 10;
const SLIDE_HEIGHT_INCH = 5.625;

class PPTGenerator {
  constructor(options = {}) {
    this.options = options;
    this.pres = null;
    this.designSystem = null;
    this.slides = [];
    this.totalSlides = 0;
  }

  /**
   * 初始化簡報
   */
  init(designSystemId = 'midnight-executive') {
    // 載入設計系統
    this.designSystem = loadDesignSystem(designSystemId);

    // 建立 PptxGenJS 實例
    this.pres = new PptxGenJS();

    // 設定投影片尺寸（10" x 5.625"，16:9）
    this.pres.slideSize = {
      width: SLIDE_WIDTH_INCH,
      height: SLIDE_HEIGHT_INCH,
      type: 'screen16x9'
    };

    // 設定簡報屬性
    this.pres.author = this.options.author || 'AdaptivePPT';
    this.pres.title = this.options.title || 'Generated Presentation';
    this.pres.subject = this.options.subject || '';
    this.pres.company = this.options.company || '';

    // 自動處理設計系統中的背景圖
    if (this.designSystem.master && this.designSystem.master.backgroundImage) {
      this.setBackgroundImage(
        this.designSystem.master.backgroundImage,
        this.designSystem._dir
      );
    }

    return this;
  }

  /**
   * 新增一頁投影片（同步版本）
   */
  addSlide(layoutId, content, options = {}) {
    if (!this.pres) {
      throw new Error('PPTGenerator not initialized. Call init() first.');
    }

    const slide = this.pres.addSlide();
    const LayoutClass = getLayout(layoutId);
    const layout = new LayoutClass(this.pres, slide, this.designSystem);

    // 檢查是否有 async renderAsync 方法
    if (typeof layout.renderAsync === 'function') {
      throw new Error(`Layout '${layoutId}' requires async rendering. Use addSlideAsync() instead.`);
    }

    layout.render(content, options);
    this.slides.push({ layoutId, content, options });
    this.totalSlides++;

    return this;
  }

  /**
   * 新增一頁投影片（支援 async 版面，如需要載入 icon）
   */
  async addSlideAsync(layoutId, content, options = {}) {
    if (!this.pres) {
      throw new Error('PPTGenerator not initialized. Call init() first.');
    }

    const slide = this.pres.addSlide();
    const LayoutClass = getLayout(layoutId);
    const layout = new LayoutClass(this.pres, slide, this.designSystem);

    // 優先使用 renderAsync
    if (typeof layout.renderAsync === 'function') {
      await layout.renderAsync(content, options);
    } else {
      layout.render(content, options);
    }

    this.slides.push({ layoutId, content, options });
    this.totalSlides++;

    return this;
  }

  /**
   * 新增多頁（從決策陣列，自動偵測 async 版面）
   */
  async addSlidesAsync(slides) {
    for (const slide of slides) {
      const { layout, content, options = {} } = slide;
      await this.addSlideAsync(layout, content, options);
    }
    return this;
  }

  /**
   * 儲存檔案（同時修復 ghost references 並注入母片背景圖）
   */
  async save(outputPath) {
    if (!this.pres) {
      throw new Error('No presentation to save.');
    }

    // 確保輸出目錄存在
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    await this.pres.writeFile({ fileName: outputPath });

    // 修復 Content_Types.xml 的 ghost references（async）
    await this._fixContentTypes(outputPath);

    // 如果有設定背景圖，加入到 PPTX
    if (this.options.backgroundImage) {
      await this._injectBackgroundImage(outputPath, this.options.backgroundImage);
    }

    return outputPath;
  }

  /**
   * 修復 pptxgenjs 產生的 Content_Types.xml 中的 ghost references
   * 
   * pptxgenjs 有時會在 Content_Types.xml 中留下對不存在檔案的引用
   * （如 slideMaster2~7.xml），需要清理乾淨才能用 PowerPoint 開啟
   */
  async _fixContentTypes(pptxPath) {
    const jszip = require('jszip');

    try {
      const original = fs.readFileSync(pptxPath);
      const zip = await jszip.loadAsync(original, { checkCRC32: false });

      const ctFile = zip.file('[Content_Types].xml');
      if (!ctFile) return;

      const ctContent = await ctFile.async('string');

      // 找出所有 SlideMaster 的引用
      const ghostPattern = /<Override PartName="\/ppt\/slideMasters\/slideMaster(\d+)\.xml"[^>]+\/>/g;
      let match;
      const ghosts = [];

      while ((match = ghostPattern.exec(ctContent)) !== null) {
        ghosts.push(match[1]);
      }

      if (ghosts.length === 0) return;

      // 檢查哪些 master 實際存在
      const existingMasters = new Set();
      zip.forEach((filepath) => {
        const m = filepath.match(/ppt\/slideMasters\/slideMaster(\d+)\.xml$/);
        if (m) existingMasters.add(m[1]);
      });

      // 移除 ghost references
      let fixedContent = ctContent;
      let modified = false;

      for (const num of ghosts) {
        if (!existingMasters.has(num)) {
          const ghostRef = `<Override PartName="/ppt/slideMasters/slideMaster${num}.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>`;
          if (fixedContent.includes(ghostRef)) {
            fixedContent = fixedContent.replace(ghostRef, '');
            modified = true;
          }
        }
      }

      if (modified) {
        zip.file('[Content_Types].xml', fixedContent);
        const buffer = await zip.generateAsync({
          type: 'nodebuffer',
          compression: 'DEFLATE',
          compressionOptions: { level: 6 }
        });
        fs.writeFileSync(pptxPath, buffer);
      }
    } catch (e) {
      // 修復失敗時繼續使用原檔
    }
  }

  /**
   * 將母片背景圖注入到 PPTX
   * 
   * 1. 將圖片檔案寫入 ppt/media/
   * 2. 在 presentation.xml.rels 加入 relationship
   * 3. 在 presentation.xml 的每頁 slide 加入背景設定
   */
  async _injectBackgroundImage(pptxPath, imagePath) {
    const jszip = require('jszip');
    const pathModule = require('path');

    if (!fs.existsSync(imagePath)) {
      console.warn(`[PPTGenerator] Background image not found: ${imagePath}`);
      return;
    }

    const imageBuffer = fs.readFileSync(imagePath);
    const imageExt = pathModule.extname(imagePath).toLowerCase();
    const imageName = `master-bg${imageExt}`;
    const mediaPath = `ppt/media/${imageName}`;

    try {
      const zip = await jszip.loadAsync(fs.readFileSync(pptxPath), { checkCRC32: false });

      // 1. 加入圖片檔案
      zip.file(mediaPath, imageBuffer);

      // 2. 更新 presentation.xml.rels 加入 image relationship
      const relsFile = zip.file('ppt/_rels/presentation.xml.rels');
      if (relsFile) {
        let relsContent = await relsFile.async('string');

        // 檢查是否已有 image relationship
        if (!relsContent.includes('rId999')) {
          // 加入新的 image relationship（在 </Relationships> 之前）
          const newRel = `<Relationship Id="rId999" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/${imageName}"/>`;
          relsContent = relsContent.replace('</Relationships>', `${newRel}</Relationships>`);
          zip.file('ppt/_rels/presentation.xml.rels', relsContent);
        }
      }

      // 3. 更新 presentation.xml 加入 blipFill 背景
      const presFile = zip.file('ppt/presentation.xml');
      if (presFile) {
        let presContent = await presFile.async('string');

        // 將 <p:sldSz .../> 改為包含背景
        // 找到 sldSz 並在其後加入默認背景
        const bgBlip = `<p:sldBg><p:bgPr><a:blipFill dpi="0" rotWithShape="1"><a:blip r:embed="rId999"/><a:stretch><a:fillRect/></a:stretch></a:blipFill></p:bgPr></p:sldBg>`;

        if (!presContent.includes('p:sldBg')) {
          presContent = presContent.replace(
            '<p:sldSz ',
            `${bgBlip}<p:sldSz `
          );
          zip.file('ppt/presentation.xml', presContent);
        }
      }

      // 4. 更新 [Content_Types].xml 加入 jpeg/png 類型
      const ctFile = zip.file('[Content_Types].xml');
      if (ctFile) {
        let ctContent = await ctFile.async('string');
        const ext = imageExt.replace('.', '');
        if (!ctContent.includes(`Extension="${ext}"`)) {
          // 加入 Default 類型
          const newDefault = `<Default Extension="${ext}" ContentType="image/${ext === 'jpg' ? 'jpeg' : ext}"/>`;
          ctContent = ctContent.replace('<Default Extension="xml"', `${newDefault}<Default Extension="xml"`);
          zip.file('[Content_Types].xml', ctContent);
        }
      }

      // 寫回
      const buffer = await zip.generateAsync({
        type: 'nodebuffer',
        compression: 'DEFLATE',
        compressionOptions: { level: 6 }
      });
      fs.writeFileSync(pptxPath, buffer);
    } catch (e) {
      console.warn(`[PPTGenerator] Failed to inject background image: ${e.message}`);
    }
  }

  /**
   * 設定背景圖（母片背景）
   * 
   * 支援相對路徑（相對於設計系統目錄）和絕對路徑
   */
  setBackgroundImage(imagePath, designSystemDir = null) {
    let finalPath = imagePath;

    // 如果是相對路徑，且有提供 designSystemDir，則轉為絕對路徑
    if (!path.isAbsolute(imagePath) && designSystemDir) {
      finalPath = path.join(designSystemDir, imagePath);
    }

    this.options.backgroundImage = finalPath;
    return this;
  }

  /**
   * 取得簡報物件（供預覽）
   */
  getPresentation() {
    return this.pres;
  }

  /**
   * 取得已新增的投影片數量
   */
  getSlideCount() {
    return this.totalSlides;
  }

  /**
   * 取得目前使用的設計系統
   */
  getDesignSystem() {
    return this.designSystem;
  }

  /**
   * 確保內容不超出投影片邊界（安全裁切）
   */
  ensureBounds(element, maxX, maxY) {
    if (element.x < 0) element.x = 0;
    if (element.y < 0) element.y = 0;
    if (element.x + element.w > maxX) {
      element.w = maxX - element.x;
    }
    if (element.y + element.h > maxY) {
      element.h = maxY - element.y;
    }
    return element;
  }

  /**
   * 新增一頁投影片（自動響應式版面 - 根據內容自動選擇最佳版面）
   * 
   * @param {object} content - 內容物件
   * @param {object} options - 額外選項
   *   - layout: 指定的版面（可選）
   *   - forceStrategy: 強制使用某種策略（可選）
   */
  addSlideAutoLayout(content, options = {}) {
    if (!this.pres) {
      throw new Error('PPTGenerator not initialized. Call init() first.');
    }

    // 標準投影片尺寸
    const SLIDE_W = 13.33;
    const SLIDE_H = 7.5;
    const MARGIN = 0.4;
    const FOOTER_H = 0.5;
    const HEADER_H = 0.8;

    const availableWidth = SLIDE_W - MARGIN * 2;
    const availableHeight = SLIDE_H - HEADER_H - FOOTER_H - 0.3;

    // 使用 Responsive Layout Engine 分析並選擇版面
    const engine = new ResponsiveLayoutEngine();
    const layoutType = options.layout || 'features-grid';
    
    const { strategy, analysis, adjustments } = engine.selectStrategy(
      content,
      layoutType,
      availableWidth,
      availableHeight
    );

    // 檢查是否需要換頁（如果預測會超出）
    const prediction = engine.predictOverflow(
      strategy,
      analysis.itemCount,
      availableWidth,
      availableHeight
    );

    // 如果預測會超出，嘗試更緊湊的策略
    let finalStrategy = strategy;
    if (prediction.willOverflow && adjustments.useCompactMode === false) {
      const compactAdjustments = engine.calculateAdjustments(
        { ...analysis, density: 'high' },
        availableWidth,
        availableHeight
      );
      Object.assign(adjustments, compactAdjustments);
    }

    // 創建投影片
    const slide = this.pres.addSlide();
    const LayoutClass = getLayout(finalStrategy);
    const layout = new LayoutClass(this.pres, slide, this.designSystem);

    // 應用調整參數到 options
    const enhancedOptions = {
      ...options,
      adjustments,
      designParams: engine.selectDesignParams(content, analysis)
    };

    // 渲染
    layout.render(content, enhancedOptions);
    this.slides.push({ layoutId: finalStrategy, content, options: enhancedOptions });
    this.totalSlides++;

    return {
      strategy: finalStrategy,
      analysis,
      adjustments,
      confidence: analysis.complexity === 'complex' ? 'low' : 'high'
    };
  }
}

/**
 * 快速函式：從決策物件生成 PPT
 * 
 * @param {object} decision - 設計決策物件
 *   {
 *     theme: 'technical-dark',
 *     slides: [
 *       { layout: 'hero-title', content: {...}, options: {...} },
 *       ...
 *     ]
 *   }
 * @param {string} outputPath - 輸出檔案路徑
 * @param {object} options - 選項
 */
async function generateFromDecision(decision, outputPath, options = {}) {
  const {
    theme = decision.theme || 'midnight-executive',
    title = 'Generated Presentation',
    author = 'AdaptivePPT',
    autoLayout = true  // 預設啟用自動版面
  } = options;

  const generator = new PPTGenerator({ title, author });
  generator.init(theme);

  // 根據每個 slide 的 content 自動選擇最佳版面
  for (const slide of decision.slides) {
    const { layout, content, options: slideOptions = {} } = slide;
    
    if (autoLayout && !layout) {
      // 使用自動版面決策
      generator.addSlideAutoLayout(content, slideOptions);
    } else {
      // 使用指定的版面
      await generator.addSlideAsync(layout, content, slideOptions);
    }
  }

  await generator.save(outputPath);

  return {
    outputPath,
    slideCount: generator.getSlideCount(),
    theme
  };
}

/**
 * 快速函式：從結構化輸入生成 PPT（單一簡報）
 * 
 * @param {object} input - 結構化輸入
 *   {
 *     title: '簡報標題',
 *     theme: 'technical-dark',
 *     slides: [...]
 *   }
 * @param {string} outputPath - 輸出檔案路徑
 */
async function generateFromInput(input, outputPath) {
  const { title = 'Presentation', theme = 'midnight-executive', slides = [] } = input;

  const generator = new PPTGenerator({ title });
  generator.init(theme);
  generator.addSlides(slides);
  await generator.save(outputPath);

  return {
    outputPath,
    slideCount: generator.getSlideCount(),
    theme
  };
}

module.exports = {
  PPTGenerator,
  generateFromDecision,
  generateFromInput
};
