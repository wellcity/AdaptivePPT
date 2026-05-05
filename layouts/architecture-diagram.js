/**
 * Architecture Diagram Layout - 架構分層圖版面
 * 
 * 適用場景：系統架構、分層結構、組織圖、技術棧說明
 * 特色：清晰的階層視覺、上下層次關係
 * 
 * 內容格式：
 * {
 *   title: string,           // 頁面標題
 *   subtitle?: string,       // 副標題
 *   layers: [
 *     {
 *       label: string,      // 層級名稱（如：應用層、服務層、資料層）
 *       sub?: string,        // 補充說明
 *       color?: string,      // 顏色（預設自動分配）
 *       items?: string[]    // 該層的項目列表
 *     }
 *   ],
 *   direction?: 'vertical' | 'horizontal'  // 佈局方向
 * }
 */

const BaseLayout = require('./base-layout');

class ArchitectureDiagramLayout extends BaseLayout {
  constructor(pres, slide, designSystem) {
    super(pres, slide, designSystem);
    this.layerColors = ['accent', 'secondary', 'primary', 'surfaceAlt', 'accentAlt'];
  }

  render(content, options = {}) {
    const {
      title = '',
      subtitle = '',
      layers = [],
      direction = 'vertical'
    } = content;

    const {
      showHeader = true,
      style = 'layered'   // 'layered' | 'block' | 'connected'
    } = options;

    // Header
    if (showHeader && title) {
      this.addHeader(title);
    }

    if (subtitle) {
      this.slide.addText(subtitle, {
        x: this.S.pageMargin, y: 1.2, w: 12.33, h: 0.35,
        fontSize: this.fontSize('body', 'normal'),
        fontFace: this.getFontFace('body'),
        color: this.color('textMuted'),
        margin: 0
      });
    }

    if (direction === 'horizontal') {
      this._renderHorizontal(layers, style);
    } else {
      this._renderVertical(layers, style);
    }

    return this.slide;
  }

  /**
   * 垂直分層（由上到下）
   */
  _renderVertical(layers, style) {
    const startY = 1.8;
    const startX = this.S.pageMargin;
    const totalW = this.SLIDE_W - this.S.pageMargin * 2;
    const layerH = Math.min(1.2, (7.0 - startY) / layers.length - 0.15);
    const gapY = 0.15;

    layers.forEach((layer, i) => {
      const y = startY + i * (layerH + gapY);
      const color = layer.color || this.layerColors[i % this.layerColors.length];

      if (style === 'block') {
        this._renderBlock(startX, y, totalW, layerH, layer, color, i);
      } else if (style === 'connected') {
        this._renderConnected(startX, y, totalW, layerH, layer, color, i, layers.length);
      } else {
        this._renderLayered(startX, y, totalW, layerH, layer, color, i);
      }

      // 層級連接線
      if (i < layers.length - 1) {
        this.slide.addShape(this.pres.shapes.RECTANGLE, {
          x: startX + totalW / 2 - 0.03,
          y: y + layerH,
          w: 0.06,
          h: gapY,
          fill: { color: this.color(color), transparency: 40 }
        });
      }
    });
  }

  /**
   * 水平分層（由左到右）
   */
  _renderHorizontal(layers, style) {
    const startX = this.S.pageMargin;
    const startY = 2.0;
    const totalH = 7.0 - startY - this.S.pageMargin;
    const layerW = Math.min(2.5, (this.SLIDE_W - startX * 2) / layers.length - 0.2);
    const gapX = 0.2;

    layers.forEach((layer, i) => {
      const x = startX + i * (layerW + gapX);
      const color = layer.color || this.layerColors[i % this.layerColors.length];

      this._renderLayered(x, startY, layerW, totalH, layer, color, i);

      // 連接線
      if (i < layers.length - 1) {
        this.slide.addShape(this.pres.shapes.RECTANGLE, {
          x: x + layerW,
          y: startY + totalH / 2 - 0.03,
          w: gapX,
          h: 0.06,
          fill: { color: this.color(color), transparency: 40 }
        });
      }
    });
  }

  /**
   * 分層樣式（經典的上下堆疊）
   */
  _renderLayered(x, y, w, h, layer, color, index) {
    // 主卡片
    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x, y, w, h,
      fill: { color: this.color('surface') },
      shadow: this.makeShadow()
    });

    // 左側色條
    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x, y, w: 0.12, h,
      fill: { color: this.color(color) }
    });

    // 層級名稱
    this.slide.addText(layer.label, {
      x: x + 0.25, y: y + 0.15, w: w - 0.4, h: 0.45,
      fontSize: 16,
      fontFace: this.getFontFace('title'),
      color: this.color('primary'),
      bold: true,
      margin: 0
    });

    // 補充說明
    if (layer.sub) {
      this.slide.addText(layer.sub, {
        x: x + 0.25, y: y + 0.6, w: w - 0.4, h: 0.35,
        fontSize: 11,
        fontFace: this.getFontFace('body'),
        color: this.color('textMuted'),
        margin: 0
      });
    }

    // 項目列表
    if (layer.items && layer.items.length > 0) {
      const itemsY = layer.sub ? y + 1.0 : y + 0.65;
      const itemH = (h - (itemsY - y) - 0.15) / Math.min(layer.items.length, 4);

      layer.items.slice(0, 4).forEach((item, i) => {
        // bullet
        this.slide.addShape(this.pres.shapes.OVAL, {
          x: x + 0.3, y: itemsY + i * itemH + 0.12, w: 0.1, h: 0.1,
          fill: { color: this.color(color) }
        });

        this.slide.addText(item, {
          x: x + 0.5, y: itemsY + i * itemH, w: w - 0.7, h: itemH,
          fontSize: 10,
          fontFace: this.getFontFace('body'),
          color: this.color('text'),
          valign: 'middle',
          margin: 0
        });
      });
    }
  }

  /**
   * 區塊樣式（帶頂部色塊）
   */
  _renderBlock(x, y, w, h, layer, color, index) {
    // 頂部色塊
    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x, y, w, h: h * 0.35,
      fill: { color: this.color(color) }
    });

    // 層級名稱（在上方色塊）
    this.slide.addText(layer.label, {
      x, y: y + 0.1, w, h: h * 0.35 - 0.1,
      fontSize: 14,
      fontFace: this.getFontFace('title'),
      color: this.color('text'),
      align: 'center',
      valign: 'middle',
      bold: true,
      margin: 0
    });

    // 白色內容區
    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x, y: y + h * 0.35, w, h: h * 0.65,
      fill: { color: this.color('surface') }
    });

    // 補充說明
    if (layer.sub) {
      this.slide.addText(layer.sub, {
        x: x + 0.2, y: y + h * 0.4, w: w - 0.4, h: h * 0.25,
        fontSize: 11,
        fontFace: this.getFontFace('body'),
        color: this.color('textMuted'),
        margin: 0
      });
    }

    // 項目列表
    if (layer.items && layer.items.length > 0) {
      const itemsY = y + h * 0.7;
      const itemH = (h * 0.3 - 0.1) / Math.min(layer.items.length, 3);

      layer.items.slice(0, 3).forEach((item, i) => {
        this.slide.addText('• ' + item, {
          x: x + 0.2, y: itemsY + i * itemH, w: w - 0.4, h: itemH,
          fontSize: 10,
          fontFace: this.getFontFace('body'),
          color: this.color('text'),
          valign: 'middle',
          margin: 0
        });
      });
    }
  }

  /**
   * 連接樣式（帶箭頭指示流向）
   */
  _renderConnected(x, y, w, h, layer, color, index, total) {
    // 卡片背景
    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x, y, w, h,
      fill: { color: this.color('surface') },
      shadow: this.makeShadow()
    });

    // 上方小箭頭（表示來自上層）
    if (index > 0) {
      this.slide.addText('▲', {
        x: x + w - 0.4, y: y - 0.05, w: 0.3, h: 0.2,
        fontSize: 10,
        color: this.color('textMuted'),
        align: 'center',
        margin: 0
      });
    }

    // 層級名稱
    this.slide.addText(layer.label, {
      x: x + 0.2, y: y + 0.2, w: w - 0.4, h: 0.5,
      fontSize: 18,
      fontFace: this.getFontFace('title'),
      color: this.color(color),
      bold: true,
      margin: 0
    });

    // 分隔線
    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x: x + 0.2, y: y + 0.8, w: w - 0.4, h: 0.03,
      fill: { color: this.color(color), transparency: 50 }
    });

    // 補充說明
    if (layer.sub) {
      this.slide.addText(layer.sub, {
        x: x + 0.2, y: y + 0.9, w: w - 0.4, h: 0.35,
        fontSize: 11,
        fontFace: this.getFontFace('body'),
        color: this.color('textMuted'),
        margin: 0
      });
    }

    // 下方大箭頭（表示流向下方）
    if (index < total - 1) {
      this.slide.addText('▼', {
        x: x + w - 0.4, y: y + h - 0.2, w: 0.3, h: 0.2,
        fontSize: 12,
        color: this.color(color),
        align: 'center',
        margin: 0
      });
    }
  }
}

module.exports = ArchitectureDiagramLayout;
