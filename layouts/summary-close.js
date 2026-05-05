/**
 * Summary Close Layout - 總結結尾版面
 * 
 * 適用場景：章節總結、行動呼籲、結束頁
 * 特色：深色背景、重點列表、CTA 按鈕樣式
 * 
 * 內容格式：
 * {
 *   title: string,           // 標題
 *   subtitle?: string,      // 副標題（可選）
 *   bullets?: string[],    // 重點列表
 *   cta?: string,          // 行動呼籲文字（按鈕樣式）
 *   background?: string    // 'primary' | 'secondary' | 'dark'
 * }
 */

const BaseLayout = require('./base-layout');

class SummaryCloseLayout extends BaseLayout {
  constructor(pres, slide, designSystem) {
    super(pres, slide, designSystem);
  }

  render(content, options = {}) {
    const {
      title = '',
      subtitle = '',
      bullets = [],
      cta = '',
      background = 'primary'
    } = content;

    const {
      showDecor = true,
      bulletStyle = 'check'  // 'check' | 'arrow' | 'number' | 'dot'
    } = options;

    // 深色背景
    this.slide.background = { color: this.color(background) };

    // 裝飾元素
    if (showDecor) {
      // 右上角裝飾圓
      this.addDecorCircle(10, -1.5, 5, {
        fillColor: 'secondary',
        fillTransparency: 70,
        lineColor: this.C.accent,
        lineWidth: 2
      });

      // 左下角裝飾圓
      this.addDecorCircle(-2, 5.5, 4, {
        fillColor: 'accent',
        fillTransparency: 80,
        lineColor: this.C.accentAlt,
        lineWidth: 1.5
      });
    }

    // 標題
    this.slide.addText(title, {
      x: this.S.pageMargin, y: 1.2, w: 12.33, h: 1.0,
      fontSize: this.fontSize('title', 'h1'),
      fontFace: this.getFontFace('title'),
      color: this.color('text'),
      bold: true,
      margin: 0
    });

    // 副標題
    if (subtitle) {
      this.slide.addText(subtitle, {
        x: this.S.pageMargin, y: 2.1, w: 12.33, h: 0.6,
        fontSize: this.fontSize('body', 'large'),
        fontFace: this.getFontFace('body'),
        color: this.color('textMuted'),
        margin: 0
      });
    }

    // 重點列表
    if (bullets.length > 0) {
      const bulletY = subtitle ? 2.8 : 2.3;
      const bulletSpacing = 0.55;

      bullets.forEach((item, i) => {
        const y = bulletY + i * bulletSpacing;

        if (bulletStyle === 'check') {
          // 勾選符號
          this.slide.addShape(this.pres.shapes.RECTANGLE, {
            x: this.S.pageMargin, y: y + 0.08, w: 0.25, h: 0.25,
            fill: { color: this.C.success }
          });
          this.slide.addText('✓', {
            x: this.S.pageMargin, y: y + 0.02, w: 0.25, h: 0.35,
            fontSize: 14,
            fontFace: this.getFontFace('body'),
            color: this.color('text'),
            align: 'center',
            valign: 'middle',
            margin: 0
          });
        } else if (bulletStyle === 'arrow') {
          // 箭頭
          this.slide.addText('▸', {
            x: this.S.pageMargin, y: y, w: 0.3, h: 0.4,
            fontSize: 14,
            fontFace: this.getFontFace('body'),
            color: this.color('accent'),
            margin: 0
          });
        } else if (bulletStyle === 'number') {
          // 數字
          this.slide.addText(String(i + 1).padStart(2, '0'), {
            x: this.S.pageMargin, y: y, w: 0.4, h: 0.4,
            fontSize: 12,
            fontFace: this.getFontFace('title'),
            color: this.color('accent'),
            margin: 0
          });
        } else {
          // 圓點
          this.slide.addShape(this.pres.shapes.OVAL, {
            x: this.S.pageMargin + 0.05, y: y + 0.12, w: 0.15, h: 0.15,
            fill: { color: this.color('accent') }
          });
        }

        // 文字
        this.slide.addText(item, {
          x: this.S.pageMargin + 0.45, y: y, w: 11.5, h: 0.4,
          fontSize: this.fontSize('body', 'normal'),
          fontFace: this.getFontFace('body'),
          color: this.color('text'),
          valign: 'middle',
          margin: 0
        });
      });
    }

    // CTA 按鈕
    if (cta) {
      const ctaY = bullets.length > 0
        ? 2.8 + bullets.length * bulletSpacing + 0.4
        : 4.5;

      // 按鈕背景
      this.slide.addShape(this.pres.shapes.RECTANGLE, {
        x: this.S.pageMargin, y: ctaY, w: 3.5, h: 0.7,
        fill: { color: this.color('accent') }
      });

      this.slide.addText(cta, {
        x: this.S.pageMargin, y: ctaY, w: 3.5, h: 0.7,
        fontSize: 16,
        fontFace: this.getFontFace('title'),
        color: this.color('text'),
        align: 'center',
        valign: 'middle',
        margin: 0
      });
    }

    return this.slide;
  }
}

module.exports = SummaryCloseLayout;
