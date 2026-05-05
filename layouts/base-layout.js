/**
 * BaseLayout - 所有版面的基礎類
 * 定義通用方法，供所有版面產生器繼承
 */
class BaseLayout {
  constructor(pres, slide, designSystem) {
    this.pres = pres;
    this.slide = slide;
    this.ds = designSystem;
    this.C = designSystem.colors;
    this.F = designSystem.fonts;
    this.S = designSystem.spacing;
    this.E = designSystem.effects;

    // 標準投影片尺寸（10" x 5.625"，16:9）
    this.SLIDE_W = 10;
    this.SLIDE_H = 5.625;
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
   * 建立陰影物件（每次都要 new，否則 pptxgenjs 會 mutation）
   */
  makeShadow() {
    return {
      type: 'outer',
      blur: this.E.shadowBlur,
      offset: this.E.shadowOffset,
      angle: 135,
      color: '000000',
      opacity: this.E.shadowOpacity
    };
  }

  /**
   * 將顏色代碼應用到實際顏色字串
   */
  color(key) {
    return this.C[key] || this.C.primary;
  }

  /**
   * 將尺寸代碼應用到實際 fontSize
   */
  fontSize(type, level = 'normal') {
    const sizes = this.F[type]?.sizes || this.F.body.sizes;
    return sizes[level] || sizes.normal;
  }

  /**
   * 建立一個卡片背景
   */
  makeCard(x, y, w, h, options = {}) {
    const {
      fillColor = 'surface',
      shadow = this.E.cardShadow,
      accentLeft = false,
      accentColor = 'accent',
      borderOnly = this.E.borderOnly
    } = options;

    const props = {
      x, y, w, h,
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
        x, y, w: 0.08, h,
        fill: { color: this.color(accentColor) }
      });
    }

    return { x, y, w, h };
  }

  /**
   * 加入 Header（深色標題列）
   */
  addHeader(title, options = {}) {
    const {
      bgColor = 'primary',
      textColor = 'text',
      height = this.ds.layouts.header.height,
      showLine = this.ds.layouts.header.showLine,
      lineColor = this.ds.layouts.header.lineColor
    } = options;

    if (height === 0) return; // 極簡風格不需要 header

    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x: 0, y: 0, w: 13.33, h: height,
      fill: { color: this.color(bgColor) }
    });

    if (showLine && lineColor) {
      this.slide.addShape(this.pres.shapes.RECTANGLE, {
        x: 0, y: height - 0.06, w: this.SLIDE_W, h: 0.06,
        fill: { color: this.color(lineColor) }
      });
    }

    const margin = this.S?.pageMargin || 0.5;
    this.slide.addText(title, {
      x: margin,
      y: 0.25,
      w: this.SLIDE_W - margin * 2,
      h: height - 0.3,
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
      height = this.ds?.layouts?.footer?.height || 0,
      showYear = this.ds?.layouts?.footer?.showYear ?? true
    } = options;

    if (height === 0) return;

    const margin = this.S?.pageMargin || 0.5;
    const footerY = this.SLIDE_H - height;

    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x: 0, y: footerY, w: this.SLIDE_W, h: height,
      fill: { color: this.color(bgColor) }
    });

    const footerText = showYear
      ? `${text} · ${new Date().getFullYear()}`
      : text;

    this.slide.addText(footerText, {
      x: margin,
      y: footerY + 0.05,
      w: this.SLIDE_W - margin * 2 - 1.2,
      h: height - 0.1,
      fontSize: 10,
      fontFace: this.getFontFace('body'),
      color: this.color(textColor),
      valign: 'middle',
      margin: 0
    });

    if (showYear) {
      this.slide.addText(String(new Date().getFullYear()), {
        x: this.SLIDE_W - 1.2,
        y: footerY + 0.05,
        w: 1,
        h: height - 0.1,
        fontSize: 10,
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
   * 繪製頁碼
   */
  addPageNumber(num, total, textColor = 'textMuted') {
    this.slide.addText(`${num} / ${total}`, {
      x: 12.0, y: 7.15, w: 1.0, h: 0.3,
      fontSize: 10,
      fontFace: this.F.body.family,
      color: this.color(textColor),
      align: 'right',
      margin: 0
    });
  }
}

module.exports = BaseLayout;
