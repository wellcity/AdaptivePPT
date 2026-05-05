/**
 * Hero Title Layout - 英雄標題版面
 * 
 * 適用場景：標題頁、章節封面、價值主張頁
 * 特色：大字標題、視覺焦點集中、裝飾性元素
 * 
 * 內容格式：
 * {
 *   title: string,          // 主標題
 *   subtitle?: string,      // 副標題
 *   tags?: string[],       // 標籤（可選）
 *   background?: string    // 'primary' | 'secondary' | 'dark'
 * }
 */

const BaseLayout = require('./base-layout');

class HeroTitleLayout extends BaseLayout {
  constructor(pres, slide, designSystem) {
    super(pres, slide, designSystem);
  }

  render(content, options = {}) {
    const {
      title,
      subtitle = '',
      tags = [],
      background = 'primary',
      showDecor = true,
      align = 'left'  // 'left' | 'center'
    } = content;

    const {
      showDecorCircle = true,
      decorPosition = 'right'  // 'right' | 'left'
    } = options;

    // 背景
    this.slide.background = { color: this.color(background) };

    // 裝飾性元素
    if (showDecor && showDecorCircle) {
      if (decorPosition === 'right') {
        // 右上角大圓
        this.addDecorCircle(9, -2, 7, {
          fillColor: 'secondary',
          fillTransparency: 70,
          lineColor: this.C.accent,
          lineWidth: 2
        });
        // 右下角小圓
        this.addDecorCircle(11, 5, 4, {
          fillColor: 'accent',
          fillTransparency: 80,
          lineColor: this.C.accentAlt,
          lineWidth: 1.5
        });
      } else {
        // 左下角大圓
        this.addDecorCircle(-3, 4, 6, {
          fillColor: 'secondary',
          fillTransparency: 70,
          lineColor: this.C.accent,
          lineWidth: 2
        });
      }
    }

    // 左側豎線裝飾
    const lineX = align === 'left' ? 0.5 : 4.0;
    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x: lineX, y: 1.5, w: 0.1, h: 4.0,
      fill: { color: this.C.accent }
    });

    // 主標題
    const titleX = align === 'left' ? 0.85 : 4.35;
    const titleW = align === 'left' ? 8 : 5;

    this.slide.addText(title, {
      x: titleX, y: 1.6, w: titleW, h: 1.2,
      fontSize: this.fontSize('title', 'hero'),
      fontFace: this.getFontFace('title'),
      color: this.color('text'),
      bold: true,
      margin: 0
    });

    // 副標題
    if (subtitle) {
      this.slide.addText(subtitle, {
        x: titleX, y: 2.8, w: titleW + 2, h: 1.0,
        fontSize: this.fontSize('title', 'h2'),
        fontFace: this.getFontFace('title'),
        color: this.color('accent'),
        margin: 0
      });
    }

    // 標籤
    if (tags.length > 0) {
      const tagY = 5.0;
      tags.forEach((tag, i) => {
        const tagW = tag.length * 0.22 + 0.4;
        let tagX;
        
        if (align === 'left') {
          tagX = 0.85 + i * 2.1;
        } else {
          // 居中排列
          const totalW = tags.reduce((sum, t) => sum + t.length * 0.22 + 0.4, 0) + (tags.length - 1) * 0.2;
          let startX = 6.67 - totalW / 2;
          tagX = startX + i * (tag.length * 0.22 + 0.4 + 0.2);
        }

        this.slide.addShape(this.pres.shapes.RECTANGLE, {
          x: tagX, y: tagY, w: tagW, h: 0.4,
          fill: { color: this.color('accent'), transparency: 75 }
        });

        this.slide.addText(tag, {
          x: tagX, y: tagY, w: tagW, h: 0.4,
          fontSize: 11,
          fontFace: this.getFontFace('body'),
          color: this.color('text'),
          align: 'center',
          valign: 'middle',
          margin: 0
        });
      });
    }

    return this.slide;
  }
}

module.exports = HeroTitleLayout;
