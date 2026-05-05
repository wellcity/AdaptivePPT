/**
 * Left Right Split Layout - 左右分欄版面
 * 
 * 適用場景：左文右圖、左圖右文、功能說明
 * 特色：雙欄佈局、靈活比例
 * 
 * 內容格式：
 * {
 *   title?: string,          // 頁面標題（可選）
 *   left: {
 *     title?: string,        // 左側標題
 *     content: string,      // 文字內容
 *     bullets?: string[]    // 列表（可選）
 *   },
 *   right: {
 *     type: 'image' | 'diagram' | 'list',
 *     content: any           // 根據 type 不同
 *   },
 *   ratio?: '50-50' | '60-40' | '40-60'
 * }
 */

const BaseLayout = require('./base-layout');

class LeftRightSplitLayout extends BaseLayout {
  constructor(pres, slide, designSystem) {
    super(pres, slide, designSystem);
  }

  render(content, options = {}) {
    const {
      title = '',
      left = {},
      right = {},
      ratio = '50-50'
    } = content;

    const {
      showHeader = true,
      leftFirst = true  // true: 左文右圖, false: 左圖右文
    } = options;

    // Header
    if (showHeader && title) {
      this.addHeader(title);
    }

    // 計算比例
    const [leftRatio, rightRatio] = ratio.split('-').map(Number);
    const gap = 0.4;
    const totalW = this.SLIDE_W - this.S.pageMargin * 2;
    const leftW = (totalW - gap) * leftRatio / 100;
    const rightW = (totalW - gap) * rightRatio / 100;
    const startX = this.S.pageMargin;
    const startY = showHeader && title ? 1.6 : 0.8;
    const contentH = this.SLIDE_H - startY - this.S.pageMargin - (this.ds.layouts.footer?.height || 0);

    if (leftFirst) {
      this._renderLeft(startX, startY, leftW, contentH, left);
      this._renderRight(startX + leftW + gap, startY, rightW, contentH, right);
    } else {
      this._renderRight(startX, startY, rightW, contentH, right);
      this._renderLeft(startX + rightW + gap, startY, leftW, contentH, left);
    }

    return this.slide;
  }

  _renderLeft(x, y, w, h, left) {
    if (!left.content && !left.bullets) return;

    // 左側背景卡片
    this.makeCard(x, y, w, h, {
      fillColor: 'surface'
    });

    // 標題
    if (left.title) {
      this.slide.addText(left.title, {
        x: x + 0.3, y: y + 0.3, w: w - 0.6, h: 0.6,
        fontSize: this.fontSize('title', 'h2'),
        fontFace: this.getFontFace('title'),
        color: this.color('primary'),
        bold: true,
        margin: 0
      });
    }

    // 內容
    const contentY = left.title ? y + 1.0 : y + 0.3;
    const contentH = left.title ? h - 1.3 : h - 0.6;

    if (left.bullets && left.bullets.length > 0) {
      // 列表
      left.bullets.forEach((item, i) => {
        const itemY = contentY + i * 0.65;

        // bullet 符號
        this.slide.addShape(this.pres.shapes.OVAL, {
          x: x + 0.3, y: itemY + 0.12, w: 0.12, h: 0.12,
          fill: { color: this.C.accent }
        });

        this.slide.addText(item, {
          x: x + 0.55, y: itemY, w: w - 0.85, h: 0.6,
          fontSize: this.fontSize('body', 'normal'),
          fontFace: this.getFontFace('body'),
          color: this.color('text'),
          valign: 'top',
          margin: 0
        });
      });
    } else if (left.content) {
      this.slide.addText(left.content, {
        x: x + 0.3, y: contentY, w: w - 0.6, h: contentH,
        fontSize: this.fontSize('body', 'large'),
        fontFace: this.getFontFace('body'),
        color: this.color('text'),
        valign: 'top',
        margin: 0
      });
    }
  }

  _renderRight(x, y, w, h, right) {
    if (!right.content) return;

    if (right.type === 'image' && right.content.imageUrl) {
      // 圖片
      this.slide.addImage({
        x, y, w, h,
        src: right.content.imageUrl
      });
    } else if (right.type === 'diagram' && right.content.layers) {
      // 分層圖
      this._renderLayers(x, y, w, h, right.content.layers);
    } else if (right.type === 'list' && right.content.items) {
      // 項目列表
      this._renderList(x, y, w, h, right.content);
    }
  }

  _renderLayers(x, y, w, h, layers) {
    const layerH = h / layers.length;

    layers.forEach((layer, i) => {
      const layerY = y + i * layerH;
      const color = layer.color || (i === 0 ? 'primary' : i === layers.length - 1 ? 'accent' : 'secondary');

      this.slide.addShape(this.pres.shapes.RECTANGLE, {
        x, y: layerY, w, h: layerH - 2,
        fill: { color: this.color(color) }
      });

      this.slide.addText(layer.label, {
        x: x + 0.2, y: layerY, w: w - 0.4, h: layerH - 2,
        fontSize: 13,
        fontFace: this.getFontFace('title'),
        color: this.color('text'),
        align: 'center',
        valign: 'middle',
        margin: 0
      });

      if (layer.sub) {
        this.slide.addText(layer.sub, {
          x: x + 0.2, y: layerY + layerH / 2, w: w - 0.4, h: layerH / 2 - 5,
          fontSize: 10,
          fontFace: this.getFontFace('body'),
          color: this.color('textMuted'),
          align: 'center',
          valign: 'top',
          margin: 0
        });
      }
    });
  }

  _renderList(x, y, w, h, data) {
    const items = data.items || [];
    const itemH = h / items.length;

    items.forEach((item, i) => {
      const itemY = y + i * itemH;

      this.slide.addShape(this.pres.shapes.RECTANGLE, {
        x, y: itemY, w, h: itemH - 2,
        fill: { color: this.color('surface') }
      });

      this.slide.addText(item.title || item, {
        x: x + 0.2, y: itemY, w: w - 0.4, h: itemH - 2,
        fontSize: 12,
        fontFace: this.getFontFace('body'),
        color: this.color('text'),
        valign: 'middle',
        margin: 0
      });
    });
  }
}

module.exports = LeftRightSplitLayout;
