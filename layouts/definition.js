/**
 * Definition Layout - 定義說明版面（優化版）
 * 
 * 改進：
 * 1. 充分利用投影片寬度
 * 2. 動態調整術語和定義的比例
 * 3. 減少空白，讓定義更密集
 */

const BaseLayoutOptimized = require('./base-layout-optimized');

class DefinitionLayout extends BaseLayoutOptimized {
  constructor(pres, slide, designSystem) {
    super(pres, slide, designSystem);
  }

  render(content, options = {}) {
    const {
      title = '',
      subtitle = '',
      term = '',
      definition = '',
      items = []  // 多個術語定義對
    } = content;

    // Header
    if (title) {
      this.addHeader(title);
      if (subtitle) {
        this.slide.addText(subtitle, {
          x: this.DEFAULT_MARGIN,
          y: this.HEADER_H + 0.1,
          w: this.CONTENT_W,
          h: 0.35,
          fontSize: this.fontSize('body', 'small'),
          fontFace: this.getFontFace('body'),
          color: this.color('textMuted'),
          margin: 0
        });
      }
    }

    // 如果有單一定義（legacy 格式）
    if (term && definition && items.length === 0) {
      this.renderSingle(term, definition);
    } else if (items.length > 0) {
      // 多個定義對
      this.renderMultiple(items);
    }

    return this.slide;
  }

  /**
   * 渲染單一定義（legacy）
   */
  renderSingle(term, definition) {
    // 大標題區 - 術語
    const termY = this.CONTENT_Y + 0.3;
    
    // 術語背景色塊
    const termW = this.CONTENT_W * 0.35;
    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x: this.DEFAULT_MARGIN,
      y: termY,
      w: termW,
      h: 1.8,
      fill: { color: this.color('primary') }
    });

    // 術語文字
    this.slide.addText(term, {
      x: this.DEFAULT_MARGIN + 0.3,
      y: termY + 0.3,
      w: termW - 0.5,
      h: 1.2,
      fontSize: 24,
      fontFace: this.getFontFace('title'),
      color: this.color('text'),
      bold: true,
      valign: 'middle',
      margin: 0
    });

    // 定義內容區
    const defX = this.DEFAULT_MARGIN + termW + 0.3;
    const defW = this.SLIDE_W - defX - this.DEFAULT_MARGIN;

    this.slide.addText(definition, {
      x: defX,
      y: termY,
      w: defW,
      h: 1.8,
      fontSize: 14,
      fontFace: this.getFontFace('body'),
      color: this.color('text'),
      valign: 'middle',
      margin: 0
    });
  }

  /**
   * 渲染多個定義對（優化版）
   */
  renderMultiple(items) {
    const itemCount = items.length;
    
    // 根據數量計算行數
    let columns = 1;
    if (itemCount >= 4) columns = 2;
    if (itemCount >= 7) columns = 3;
    
    const rows = Math.ceil(itemCount / columns);
    const gapX = 0.25;
    const gapY = 0.2;
    
    // 計算可用區域
    const availableY = this.CONTENT_Y + 0.15;
    const availableH = this.SLIDE_H - availableY - this.FOOTER_H - 0.15;
    const availableW = this.CONTENT_W;
    
    // 計算卡片尺寸
    const cardW = (availableW - (columns - 1) * gapX) / columns;
    const totalRowsH = availableH - (rows - 1) * gapY;
    const cardH = Math.floor(totalRowsH / rows * 10) / 10; // 取一位小數
    
    items.forEach((item, i) => {
      const col = i % columns;
      const row = Math.floor(i / columns);
      const x = this.DEFAULT_MARGIN + col * (cardW + gapX);
      const y = availableY + row * (cardH + gapY);
      const numStr = String(i + 1).padStart(2, '0');

      // 安全檢查
      if (y + cardH > this.SLIDE_H - this.FOOTER_H - 0.1) return;

      // 左側數字
      this.slide.addShape(this.pres.shapes.RECTANGLE, {
        x, y, w: 0.5, h: cardH,
        fill: { color: this.color('accent') }
      });

      this.slide.addText(numStr, {
        x, y, w: 0.5, h: cardH,
        fontSize: 16,
        fontFace: this.getFontFace('title'),
        color: this.color('text'),
        align: 'center',
        valign: 'middle',
        margin: 0
      });

      // 術語
      const contentX = x + 0.6;
      const contentW = cardW - 0.7;
      
      this.slide.addText(item.term, {
        x: contentX,
        y: y + 0.15,
        w: contentW,
        h: 0.45,
        fontSize: 14,
        fontFace: this.getFontFace('title'),
        color: this.color('primary'),
        bold: true,
        valign: 'top',
        margin: 0
      });

      // 定義
      const descH = cardH - 0.7;
      if (descH > 0.2) {
        this.slide.addText(item.definition, {
          x: contentX,
          y: y + 0.6,
          w: contentW,
          h: Math.min(descH, 1.2),
          fontSize: 11,
          fontFace: this.getFontFace('body'),
          color: this.color('textMuted'),
          valign: 'top',
          margin: 0
        });
      }
    });
  }
}

module.exports = DefinitionLayout;
