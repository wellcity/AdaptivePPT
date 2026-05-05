/**
 * BaseLayout - 所有版面的基礎類（優化版）
 * 
 * 改良：
 * 1. 統一边界計算（pageMargin → 可配置的頁邊距）
 * 2. 統一的內容區域計算（避免超出投影片邊界）
 * 3. 動態間距調整（根據內容量）
 */

const BaseLayout = require('./base-layout');

class BaseLayoutOptimized extends BaseLayout {
  constructor(pres, slide, designSystem) {
    super(pres, slide, designSystem);
    
    // 標準投影片尺寸（10" x 5.625"，16:9，與你的現有 PPT 一致）
    this.SLIDE_W = 10;
    this.SLIDE_H = 5.625;
    
    // 預設頁邊距（使用 S 屬性）
    this.DEFAULT_MARGIN = this.S?.pageMargin || 0.4;
    
    // Header/Footer 高度（從 ds.layouts 取得）
    this.HEADER_H = this.ds?.layouts?.header?.height || 0;
    this.FOOTER_H = this.ds?.layouts?.footer?.height || 0;
    
    // 計算內容區域（排除 header/footer）
    this.CONTENT_Y = this.HEADER_H > 0 ? this.HEADER_H + 0.15 : 0.3;
    this.CONTENT_H = this.SLIDE_H - this.CONTENT_Y - this.FOOTER_H - 0.2;
    this.CONTENT_W = this.SLIDE_W - this.DEFAULT_MARGIN * 2;
    this.CONTENT_X = this.DEFAULT_MARGIN;
    
    // 最大邊界（協助檢查）
    this.MAX_X = this.SLIDE_W - this.DEFAULT_MARGIN;
    this.MAX_Y = this.SLIDE_H - this.FOOTER_H - 0.1;
  }

  /**
   * 取得字體名稱（含 fallback）
   */
  getFontFace(type = 'body') {
    const font = type === 'title' ? this.F.title : this.F.body;
    if (font.fallback) {
      return `${font.family}, ${font.fallback}`;
    }
    return font.family;
  }

  /**
   * 安全地將元素限制在投影片邊界內
   */
  safeX(x, margin = this.DEFAULT_MARGIN) {
    return Math.max(margin, Math.min(x, this.SLIDE_W - margin));
  }

  safeY(y, margin = 0.15) {
    return Math.max(margin, Math.min(y, this.MAX_Y));
  }

  safeW(w, x, margin = this.DEFAULT_MARGIN) {
    return Math.min(w, this.SLIDE_W - x - margin);
  }

  safeH(h, y) {
    return Math.min(h, this.MAX_Y - y);
  }

  /**
   * 計算內容區佔比（用於動態分配）
   */
  getContentZone() {
    return {
      x: this.CONTENT_X,
      y: this.CONTENT_Y,
      w: this.CONTENT_W,
      h: this.CONTENT_H,
      maxX: this.MAX_X,
      maxY: this.MAX_Y
    };
  }

  /**
   * 建立陰影物件（每次都要 new）
   */
  makeShadow() {
    return {
      type: 'outer',
      blur: this.E.shadowBlur,
      offset: this.E.shadowOffset,
      angle: 135,
      color: '000000',
      opacity: this.E.shadowShadow || this.E.shadowOpacity || 0.2
    };
  }

  /**
   * 繪製背景色
   */
  fillBackground(color = 'background') {
    this.slide.background = { color: this.color(color) };
  }

  /**
   * 繪製裝飾性元素（邊緣漸變效果）
   */
  addEdgeGlow(side = 'right', options = {}) {
    const {
      color = 'accent',
      width = 0.3,
      transparency = 70
    } = options;

    let x, y, w, h;
    
    switch (side) {
      case 'right':
        x = this.SLIDE_W - width;
        y = 0;
        w = width;
        h = this.SLIDE_H;
        break;
      case 'left':
        x = 0;
        y = 0;
        w = width;
        h = this.SLIDE_H;
        break;
      case 'bottom':
        x = 0;
        y = this.SLIDE_H - width;
        w = this.SLIDE_W;
        h = width;
        break;
      case 'top':
        x = 0;
        y = 0;
        w = this.SLIDE_W;
        h = width;
        break;
    }

    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x, y, w, h,
      fill: { color: this.color(color), transparency }
    });
  }

  /**
   * 加入 Header
   */
  addHeader(title, options = {}) {
    const {
      bgColor = 'primary',
      textColor = 'text',
      height = this.HEADER_H,
      showLine = this.ds?.layouts?.header?.showLine ?? true,
      lineColor = this.ds?.layouts?.header?.lineColor || 'accent'
    } = options;

    if (height === 0) return;

    // Header 背景
    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: this.SLIDE_W, h: height,
      fill: { color: this.color(bgColor) }
    });

    // 底部裝飾線
    if (showLine && lineColor) {
      this.slide.addShape(this.pres.shapes.RECTANGLE, {
        x: 0, y: height - 0.05, w: this.SLIDE_W, h: 0.05,
        fill: { color: this.color(lineColor) }
      });
    }

    // 標題文字
    this.slide.addText(title, {
      x: this.DEFAULT_MARGIN, 
      y: 0.2, 
      w: this.SLIDE_W - this.DEFAULT_MARGIN * 2, 
      h: height - 0.25,
      fontSize: this.fontSize('title', 'h2'),
      fontFace: this.getFontFace('title'),
      color: this.color(textColor),
      bold: true,
      valign: 'middle',
      margin: 0
    });
  }

  /**
   * 加入 Footer
   */
  addFooter(text, options = {}) {
    const {
      bgColor = 'primary',
      textColor = 'textMuted',
      height = this.FOOTER_H,
      showYear = this.ds?.layouts?.footer?.showYear ?? true
    } = options;

    if (height === 0) return;

    const y = this.SLIDE_H - height;

    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x: 0, y, w: this.SLIDE_W, h: height,
      fill: { color: this.color(bgColor) }
    });

    const footerText = showYear ? `${text} · ${new Date().getFullYear()}` : text;

    this.slide.addText(footerText, {
      x: this.DEFAULT_MARGIN, 
      y: y + 0.05, 
      w: this.SLIDE_W - this.DEFAULT_MARGIN * 2 - 1, 
      h: height - 0.1,
      fontSize: 9,
      fontFace: this.getFontFace('body'),
      color: this.color(textColor),
      valign: 'middle',
      margin: 0
    });

    if (showYear) {
      this.slide.addText(String(new Date().getFullYear()), {
        x: this.SLIDE_W - 1.2,
        y: y + 0.05,
        w: 1,
        h: height - 0.1,
        fontSize: 9,
        fontFace: this.getFontFace('body'),
        color: this.color(textColor),
        align: 'right',
        valign: 'middle',
        margin: 0
      });
    }
  }

  /**
   * 繪製裝飾性元素（圓形）
   */
  addDecorCircle(x, y, size, options = {}) {
    const {
      fillColor = 'secondary',
      fillTransparency = 50,
      lineColor = 'accent',
      lineWidth = 2
    } = options;

    this.slide.addShape(this.pres.shapes.OVAL, {
      x, y, w: size, h: size,
      fill: { color: this.color(fillColor), transparency: fillTransparency },
      line: { color: this.color(lineColor), width: lineWidth }
    });
  }

  /**
   * 繪製連接線
   */
  addConnector(x1, y1, x2, y2, options = {}) {
    const {
      color = 'accent',
      width = 2,
      transparency = 40,
      type = 'straight'  // straight, curved
    } = options;

    // 計算線條路徑
    if (type === 'straight') {
      // 簡化的直線：使用矩形模擬
      const dx = Math.abs(x2 - x1);
      const dy = Math.abs(y2 - y1);
      
      if (dx > dy) {
        // 水平線
        this.slide.addShape(this.pres.shapes.RECTANGLE, {
          x: Math.min(x1, x2),
          y: y1 - width / 2,
          w: dx,
          h: width,
          fill: { color: this.color(color), transparency }
        });
      } else {
        // 垂直線
        this.slide.addShape(this.pres.shapes.RECTANGLE, {
          x: x1 - width / 2,
          y: Math.min(y1, y2),
          w: width,
          h: dy,
          fill: { color: this.color(color), transparency }
        });
      }
    }
  }

  /**
   * 加入頁碼
   */
  addPageNumber(num, total, textColor = 'textMuted') {
    this.slide.addText(`${num} / ${total}`, {
      x: this.SLIDE_W - 1.2,
      y: this.SLIDE_H - 0.4,
      w: 1,
      h: 0.3,
      fontSize: 9,
      fontFace: this.getFontFace('body'),
      color: this.color(textColor),
      align: 'right',
      margin: 0
    });
  }

  /**
   * 建立一個卡片背景（安全版本）
   */
  makeCard(x, y, w, h, options = {}) {
    const {
      fillColor = 'surface',
      shadow = this.E.cardShadow,
      accentLeft = false,
      accentColor = 'accent',
      borderOnly = this.E.borderOnly
    } = options;

    // 安全裁切
    const safeW = this.safeW(w, x);
    const safeH = this.safeH(h, y);
    const safeX = this.safeX(x);
    const safeY = this.safeY(y);

    const props = {
      x: safeX,
      y: safeY,
      w: safeW,
      h: safeH,
      fill: { color: this.color(fillColor) }
    };

    if (borderOnly && !shadow) {
      props.line = { color: this.C.accentAlt || this.C.textMuted, width: 0.5 };
    }

    if (shadow) {
      props.shadow = this.makeShadow();
    }

    this.slide.addShape(this.pres.shapes.RECTANGLE, props);

    // 左側色條
    if (accentLeft) {
      this.slide.addShape(this.pres.shapes.RECTANGLE, {
        x: safeX,
        y: safeY,
        w: 0.08,
        h: safeH,
        fill: { color: this.color(accentColor) }
      });
    }

    return { x: safeX, y: safeY, w: safeW, h: safeH };
  }
}

module.exports = BaseLayoutOptimized;
