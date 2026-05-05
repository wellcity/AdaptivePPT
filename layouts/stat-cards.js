/**
 * Stat Cards Layout - 統計數據卡片版面（優化版）
 * 
 * 改進：
 * 1. 動態計算卡片尺寸，填滿整個內容區
 * 2. 數字放大，增加視覺衝擊力
 * 3. 減少卡片間距，最大化利用空間
 */

const BaseLayoutOptimized = require('./base-layout-optimized');

class StatCardsLayout extends BaseLayoutOptimized {
  constructor(pres, slide, designSystem) {
    super(pres, slide, designSystem);
  }

  render(content, options = {}) {
    const {
      title = '',
      subtitle = '',
      stats = []  // [{ value, label, trend, color }]
    } = content;

    // Header
    if (title) {
      this.addHeader(title);
      if (subtitle) {
        this.slide.addText(subtitle, {
          x: this.DEFAULT_MARGIN,
          y: this.HEADER_H + 0.1,
          w: this.CONTENT_W,
          h: 0.3,
          fontSize: this.fontSize('body', 'small'),
          fontFace: this.getFontFace('body'),
          color: this.color('textMuted'),
          margin: 0
        });
      }
    }

    if (stats.length === 0) return this.slide;

    // 動態計算佈局
    const layout = this.calcLayout(stats.length);
    const { cardW, cardH, gapX, gapY, startY, startX } = layout;

    stats.forEach((stat, i) => {
      const col = i % layout.columns;
      const row = Math.floor(i / layout.columns);
      const x = startX + col * (cardW + gapX);
      const y = startY + row * (cardH + gapY);
      const color = stat.color || 'accent';

      // 安全檢查
      if (y + cardH > this.SLIDE_H - this.FOOTER_H - 0.1) return;

      // 卡片背景
      this.makeCard(x, y, cardW, cardH, {
        fillColor: 'surface',
        accentLeft: true,
        accentColor: color
      });

      // 頂部裝飾線
      this.slide.addShape(this.pres.shapes.RECTANGLE, {
        x, y, w: cardW, h: 0.08,
        fill: { color: this.color(color) }
      });

      // 數值（超大字體）
      const valueSize = Math.min(cardW * 0.22, cardH * 0.35);
      this.slide.addText(stat.value, {
        x: x + 0.2,
        y: y + 0.3,
        w: cardW - 0.4,
        h: valueSize,
        fontSize: Math.floor(valueSize * 10) / 10,
        fontFace: this.getFontFace('title'),
        color: this.color(color),
        bold: true,
        valign: 'middle',
        margin: 0
      });

      // 標籤
      this.slide.addText(stat.label, {
        x: x + 0.2,
        y: y + 0.3 + valueSize + 0.1,
        w: cardW - 0.4,
        h: 0.4,
        fontSize: 12,
        fontFace: this.getFontFace('body'),
        color: this.color('textMuted'),
        valign: 'top',
        margin: 0
      });

      // 趨勢箭頭（如果有的話）
      if (stat.trend) {
        const trendColor = stat.trend.startsWith('+') ? 'success' : (stat.trend.startsWith('-') ? 'error' : 'textMuted');
        this.slide.addText(stat.trend, {
          x: x + cardW - 1.0,
          y: y + cardH - 0.5,
          w: 0.8,
          h: 0.35,
          fontSize: 14,
          fontFace: this.getFontFace('title'),
          color: this.color(trendColor),
          align: 'right',
          valign: 'middle',
          margin: 0
        });
      }
    });

    return this.slide;
  }

  /**
   * 根據統計數量動態計算佈局
   */
  calcLayout(count) {
    const availableY = this.CONTENT_Y + 0.2;
    const availableH = this.SLIDE_H - availableY - this.FOOTER_H - 0.15;
    const availableW = this.CONTENT_W;
    const gapX = 0.2;
    const gapY = 0.2;

    let columns, rows;

    if (count <= 2) {
      columns = 2; rows = 1;
    } else if (count <= 4) {
      columns = 2; rows = 2;
    } else if (count <= 6) {
      columns = 3; rows = 2;
    } else if (count <= 9) {
      columns = 3; rows = 3;
    } else {
      columns = 4; rows = Math.ceil(count / 4);
    }

    const cardW = (availableW - (columns - 1) * gapX) / columns;
    const cardH = (availableH - (rows - 1) * gapY) / rows;
    const startX = this.DEFAULT_MARGIN;
    const startY = availableY;

    return { columns, rows, cardW, cardH, gapX, gapY, startX, startY };
  }
}

module.exports = StatCardsLayout;
