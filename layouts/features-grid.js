/**
 * Features Grid Layout - 特色網格版面（優化版）
 * 
 * 改進：
 * 1. 動態計算卡片尺寸，填滿整個內容區域
 * 2. 減少空白，增加視覺密度
 * 3. 根據項目數量自動調整列數和行數
 * 4. 更好的邊界處理
 */

const BaseLayoutOptimized = require('./base-layout-optimized');

class FeaturesGridLayout extends BaseLayoutOptimized {
  constructor(pres, slide, designSystem) {
    super(pres, slide, designSystem);
  }

  render(content, options = {}) {
    const {
      title = '',
      subtitle = '',
      items = []
    } = content;

    const {
      showHeader = true,
      cardStyle = 'icon-top',
      minCardHeight = 2.0  // 最小卡片高度
    } = options;

    // 計算佈局
    const itemCount = items.length;
    const { columns, rows } = this.calcGrid(itemCount);
    
    // 計算卡片尺寸
    const { cardW, cardH, gapX, gapY, startY } = this.calcCardDimensions(
      columns, rows, minCardHeight, showHeader && title
    );

    // Header
    if (showHeader && title) {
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

    // 繪製每個卡片
    items.forEach((item, i) => {
      const col = i % columns;
      const row = Math.floor(i / columns);
      const x = this.DEFAULT_MARGIN + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);
      const itemColor = item.color || 'accent';
      const numStr = String(i + 1).padStart(2, '0');

      if (cardStyle === 'icon-top') {
        this.renderIconTop(x, y, cardW, cardH, item, numStr, itemColor);
      } else {
        this.renderIconLeft(x, y, cardW, cardH, item, numStr, itemColor);
      }
    });

    return this.slide;
  }

  /**
   * 計算網格結構
   */
  calcGrid(itemCount) {
    if (itemCount <= 2) return { columns: 2, rows: 1 };
    if (itemCount <= 4) return { columns: 2, rows: 2 };
    if (itemCount <= 6) return { columns: 3, rows: 2 };
    if (itemCount <= 8) return { columns: 4, rows: 2 };
    return { columns: 3, rows: Math.ceil(itemCount / 3) };
  }

  /**
   * 計算卡片尺寸
   */
  calcCardDimensions(columns, rows, minCardHeight, hasHeader) {
    const availableY = hasHeader ? this.CONTENT_Y + 0.6 : this.CONTENT_Y + 0.2;
    const availableH = this.SLIDE_H - availableY - this.FOOTER_H - 0.15;
    
    // 間距
    const gapX = 0.2;
    const gapY = 0.2;
    
    // 可用寬度
    const availableW = this.SLIDE_W - this.DEFAULT_MARGIN * 2;
    
    // 計算卡片寬度
    const totalGapsW = (columns - 1) * gapX;
    const cardW = (availableW - totalGapsW) / columns;
    
    // 計算卡片高度（確保不低於最小高度）
    const totalGapsH = (rows - 1) * gapY;
    let cardH = (availableH - totalGapsH) / rows;
    cardH = Math.max(cardH, minCardHeight);
    
    // 重新計算實際行數（如果卡片太高）
    const actualRows = Math.ceil((availableH + gapY) / (cardH + gapY));
    const startY = availableY;
    
    return {
      cardW,
      cardH: Math.min(cardH, 2.8), // 最大高度限制
      gapX,
      gapY,
      startY
    };
  }

  /**
   * Icon 在上方的卡片樣式
   */
  renderIconTop(x, y, w, h, item, num, color) {
    // 確保邊界安全
    const safeW = Math.min(w, this.SLIDE_W - x - this.DEFAULT_MARGIN);
    const safeH = Math.min(h, this.SLIDE_H - y - this.FOOTER_H - 0.1);

    // 卡片背景
    this.makeCard(x, y, safeW, safeH, {
      fillColor: 'surface',
      accentLeft: true,
      accentColor: color
    });

    // 頂部色塊（高度佔卡片 30%）
    const topH = Math.min(safeH * 0.35, 0.9);
    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x, y, w: safeW, h: topH,
      fill: { color: this.color(color) }
    });

    // 數字（右上角）
    this.slide.addText(num, {
      x: x + safeW - 0.7,
      y: y + 0.1,
      w: 0.6,
      h: 0.5,
      fontSize: 22,
      fontFace: this.getFontFace('title'),
      color: this.color('text'),
      align: 'right',
      margin: 0
    });

    // 標題
    const titleY = y + topH + 0.15;
    const titleH = Math.min(0.5, safeH * 0.2);
    this.slide.addText(item.title, {
      x: x + 0.2,
      y: titleY,
      w: safeW - 0.4,
      h: titleH,
      fontSize: Math.min(14, safeW * 0.12),
      fontFace: this.getFontFace('title'),
      color: this.color('primary'),
      bold: true,
      valign: 'top',
      margin: 0
    });

    // 說明
    const descY = titleY + titleH + 0.1;
    const descH = safeH - (descY - y) - 0.15;
    if (descH > 0.3) {
      this.slide.addText(item.desc, {
        x: x + 0.2,
        y: descY,
        w: safeW - 0.4,
        h: Math.max(descH, 0.8),
        fontSize: Math.min(11, safeW * 0.09),
        fontFace: this.getFontFace('body'),
        color: this.color('textMuted'),
        valign: 'top',
        margin: 0
      });
    }
  }

  /**
   * Icon 在左側的卡片樣式
   */
  renderIconLeft(x, y, w, h, item, num, color) {
    const safeW = Math.min(w, this.SLIDE_W - x - this.DEFAULT_MARGIN);
    const safeH = Math.min(h, this.SLIDE_H - y - this.FOOTER_H - 0.1);

    // 卡片背景
    this.makeCard(x, y, safeW, safeH, {
      fillColor: 'surface',
      accentLeft: true,
      accentColor: color
    });

    // 左側數字/Icon 區
    const iconSize = Math.min(0.55, safeH * 0.4);
    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x: x + 0.15,
      y: y + (safeH - iconSize) / 2,
      w: iconSize,
      h: iconSize,
      fill: { color: this.color(color) }
    });

    this.slide.addText(num, {
      x: x + 0.15,
      y: y + (safeH - iconSize) / 2,
      w: iconSize,
      h: iconSize,
      fontSize: 16,
      fontFace: this.getFontFace('title'),
      color: this.color('text'),
      align: 'center',
      valign: 'middle',
      margin: 0
    });

    // 標題
    const contentX = x + 0.15 + iconSize + 0.2;
    const contentW = safeW - (contentX - x) - 0.15;
    
    this.slide.addText(item.title, {
      x: contentX,
      y: y + 0.2,
      w: contentW,
      h: 0.4,
      fontSize: Math.min(13, contentW * 0.12),
      fontFace: this.getFontFace('title'),
      color: this.color('primary'),
      bold: true,
      valign: 'top',
      margin: 0
    });

    // 說明
    const descH = safeH - 0.7;
    if (descH > 0.3) {
      this.slide.addText(item.desc, {
        x: contentX,
        y: y + 0.65,
        w: contentW,
        h: Math.min(descH, 1.0),
        fontSize: Math.min(11, contentW * 0.09),
        fontFace: this.getFontFace('body'),
        color: this.color('textMuted'),
        valign: 'top',
        margin: 0
      });
    }
  }
}

module.exports = FeaturesGridLayout;
