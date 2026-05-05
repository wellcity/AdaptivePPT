/**
 * Timeline Steps Layout - 時間軸步驟版面（優化版）
 * 
 * 改進：
 * 1. 時間軸線條置中，佔滿整個內容區寬度
 * 2. 減少上下空白，讓標題更靠近頂部
 * 3. 動態調整步驟間距，填滿可用空間
 */

const BaseLayoutOptimized = require('./base-layout-optimized');

class TimelineStepsLayout extends BaseLayoutOptimized {
  constructor(pres, slide, designSystem) {
    super(pres, slide, designSystem);
  }

  render(content, options = {}) {
    const {
      title = '',
      subtitle = '',
      steps = []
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

    // 時間軸
    const stepCount = steps.length;
    if (stepCount === 0) return this.slide;

    // 計算佈局
    const contentY = this.CONTENT_Y + 0.4;
    const availableH = this.SLIDE_H - contentY - this.FOOTER_H - 0.2;
    const lineY = contentY + availableH * 0.25; // 水平線 Y 位置
    
    // 水平線 - 佔滿整個投影片寬度（留一點邊距）
    const lineStartX = this.DEFAULT_MARGIN + 0.3;
    const lineEndX = this.SLIDE_W - this.DEFAULT_MARGIN - 0.3;
    
    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x: lineStartX,
      y: lineY,
      w: lineEndX - lineStartX,
      h: 0.06,
      fill: { color: this.color('secondary') }
    });

    // 計算每個步驟的位置
    const availableWidth = lineEndX - lineStartX;
    const stepSpacing = availableWidth / stepCount;
    const circleSize = 0.5;

    steps.forEach((step, i) => {
      const stepX = lineStartX + i * stepSpacing + stepSpacing / 2;
      const color = step.color || 'accent';
      
      // 節點圓圈
      this.slide.addShape(this.pres.shapes.OVAL, {
        x: stepX - circleSize / 2,
        y: lineY - circleSize / 2 + 0.03,
        w: circleSize,
        h: circleSize,
        fill: { color: this.color(color) },
        shadow: this.makeShadow()
      });

      // 步驟數字
      this.slide.addText(String(i + 1), {
        x: stepX - circleSize / 2,
        y: lineY - circleSize / 2 + 0.03,
        w: circleSize,
        h: circleSize,
        fontSize: 16,
        fontFace: this.getFontFace('title'),
        color: this.color('text'),
        align: 'center',
        valign: 'middle',
        margin: 0
      });

      // 標題（在線上）
      const titleH = 0.4;
      const titleY = lineY - titleH - 0.15;
      this.slide.addText(step.title, {
        x: stepX - stepSpacing * 0.35,
        y: titleY,
        w: stepSpacing * 0.7,
        h: titleH,
        fontSize: 12,
        fontFace: this.getFontFace('title'),
        color: this.color('primary'),
        bold: true,
        align: 'center',
        valign: 'bottom',
        margin: 0
      });

      // 說明（在線下）
      const descY = lineY + circleSize / 2 + 0.15;
      const descH = availableH - (descY - contentY) - 0.2;
      if (descH > 0.3) {
        this.slide.addText(step.desc, {
          x: stepX - stepSpacing * 0.35,
          y: descY,
          w: stepSpacing * 0.7,
          h: Math.min(descH, 1.5),
          fontSize: 10,
          fontFace: this.getFontFace('body'),
          color: this.color('textMuted'),
          align: 'center',
          valign: 'top',
          margin: 0
        });
      }

      // 連接箭頭（最後一個不要）
      if (i < stepCount - 1) {
        const arrowX = stepX + stepSpacing / 2 - 0.15;
        this.slide.addText('›', {
          x: arrowX,
          y: lineY - 0.2,
          w: 0.3,
          h: 0.4,
          fontSize: 20,
          fontFace: this.getFontFace('title'),
          color: this.color('accent'),
          align: 'center',
          valign: 'middle',
          margin: 0
        });
      }
    });

    return this.slide;
  }
}

module.exports = TimelineStepsLayout;
