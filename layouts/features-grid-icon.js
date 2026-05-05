/**
 * Features Grid with Icons Layout - 帶圖示的特色網格版面
 * 
 * 這是 features-grid 的增強版，支援 react-icons
 * 
 * 內容格式：
 * {
 *   title: string,
 *   subtitle?: string,
 *   items: [
 *     {
 *       icon?: string,      // icon 名稱（會呼叫 icon-system）
 *       title: string,
 *       desc: string,
 *       color?: string
 *     }
 *   ]
 * }
 */

const BaseLayout = require('./base-layout');
const { iconToPng } = require('../utils/icon-system');

class FeaturesGridIconLayout extends BaseLayout {
  constructor(pres, slide, designSystem) {
    super(pres, slide, designSystem);
    this.iconCache = {};
  }

  async renderAsync(content, options = {}) {
    const {
      title = '',
      subtitle = '',
      items = []
    } = content;

    const {
      columns = this._autoColumns(items.length),
      showHeader = true,
      iconSize = 48,
      showNumbers = false
    } = options;

    // Header
    if (showHeader && title) {
      this.addHeader(title);
      
      if (subtitle) {
        this.slide.addText(subtitle, {
          x: this.S.pageMargin, y: 1.2, w: 12.33, h: 0.4,
          fontSize: this.fontSize('body', 'normal'),
          fontFace: this.getFontFace('body'),
          color: this.color('textMuted'),
          margin: 0
        });
      }
    }

    // 預先載入所有 icons
    const icons = {};
    for (const item of items) {
      if (item.icon) {
        if (!this.iconCache[item.icon]) {
          icons[item.icon] = await iconToPng(item.icon, `#${this.C.accent}`, iconSize);
          this.iconCache[item.icon] = icons[item.icon];
        }
      }
    }

    // 計算佈局
    const rows = Math.ceil(items.length / columns);
    const cardW = (this.SLIDE_W - this.S.pageMargin * 2 - (columns - 1) * 0.3) / columns;
    const cardH = 2.6;
    const startY = showHeader && title ? 1.8 : 0.8;
    const gapY = 0.3;

    // 繪製每個卡片
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      const col = i % columns;
      const row = Math.floor(i / columns);
      const x = this.S.pageMargin + col * (cardW + 0.3);
      const y = startY + row * (cardH + gapY);
      const itemColor = item.color || 'accent';

      // 卡片背景
      this.makeCard(x, y, cardW, cardH, {
        fillColor: 'surface',
        accentLeft: true,
        accentColor: itemColor
      });

      // Icon 區域
      if (item.icon && icons[item.icon]) {
        // 頂部色塊背景
        this.slide.addShape(this.pres.shapes.RECTANGLE, {
          x, y, w: cardW, h: 1.0,
          fill: { color: this.color(itemColor), transparency: 90 }
        });

        // Icon
        this.slide.addImage({
          data: icons[item.icon],
          x: x + cardW / 2 - iconSize / 100,  // 圖示稍微小一點
          y: y + 0.15,
          w: iconSize / 50,
          h: iconSize / 50
        });
      } else if (showNumbers) {
        // 數字替代
        const numStr = String(i + 1).padStart(2, '0');
        this.slide.addShape(this.pres.shapes.RECTANGLE, {
          x: x + 0.2, y: y + 0.25, w: 0.6, h: 0.6,
          fill: { color: this.color(itemColor) }
        });
        this.slide.addText(numStr, {
          x: x + 0.2, y: y + 0.25, w: 0.6, h: 0.6,
          fontSize: 16,
          fontFace: this.getFontFace('title'),
          color: this.color('text'),
          align: 'center',
          valign: 'middle',
          margin: 0
        });
      }

      // 標題
      this.slide.addText(item.title, {
        x: x + 0.2, y: y + (item.icon ? 1.1 : 0.25), w: cardW - 0.4, h: 0.45,
        fontSize: 13,
        fontFace: this.getFontFace('title'),
        color: this.color('primary'),
        bold: true,
        margin: 0
      });

      // 說明
      this.slide.addText(item.desc, {
        x: x + 0.2, y: y + (item.icon ? 1.55 : 0.75), w: cardW - 0.4, h: 0.9,
        fontSize: 10,
        fontFace: this.getFontFace('body'),
        color: this.color('textMuted'),
        margin: 0
      });
    }

    return this.slide;
  }

  // 同步版本（不使用 icon）
  render(content, options = {}) {
    // 如果需要 icons，要用 renderAsync
    const items = content.items || [];
    const hasIcons = items.some(item => item.icon);
    
    if (hasIcons) {
      console.warn('[FeaturesGridIcon] Use renderAsync() for icon support');
    }
    
    return this.slide;
  }

  _autoColumns(count) {
    if (count <= 2) return 2;
    if (count <= 4) return 2;
    if (count <= 6) return 3;
    return 3;
  }
}

module.exports = FeaturesGridIconLayout;
