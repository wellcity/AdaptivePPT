/**
 * Comparison Table Layout - 對比表格版面
 * 
 * 適用場景：方案比較、功能對比、選項比較
 * 特色：清晰的行列佈局、視覺化對比
 * 
 * 內容格式：
 * {
 *   title: string,          // 頁面標題
 *   subtitle?: string,      // 副標題
 *   headers?: string[],    // 表頭（如：["方案", "功能A", "功能B"]）
 *   rows: [
 *     {
 *       label: string,      // 行標籤
 *       cells: string[],    // 該行的各列值
 *       highlight?: boolean // 是否高亮該行
 *     }
 *   ],
 *   compareType?: 'plan' | 'feature' | 'version'
 * }
 */

const BaseLayout = require('./base-layout');

class ComparisonTableLayout extends BaseLayout {
  constructor(pres, slide, designSystem) {
    super(pres, slide, designSystem);
  }

  render(content, options = {}) {
    const {
      title = '',
      subtitle = '',
      headers = [],
      rows = [],
      compareType = 'feature'
    } = content;

    const {
      showHeader = true,
      style = 'card'   // 'card' | 'table' | 'minimal'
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

    // 如果是 table style，用純表格
    // 如果是 card style，用卡片對比
    // 如果是 minimal style，用簡潔的並排佈局

    if (style === 'table') {
      this._renderTable(headers, rows);
    } else if (style === 'card') {
      this._renderCardCompare(headers, rows, compareType);
    } else {
      this._renderMinimalCompare(headers, rows);
    }

    return this.slide;
  }

  /**
   * 卡片式對比（每個方案一張卡片）
   */
  _renderCardCompare(headers, rows, compareType) {
    if (headers.length < 2) return;

    const cols = headers.length;
    const startX = this.S.pageMargin;
    const startY = 1.8;
    const cardW = (this.SLIDE_W - this.S.pageMargin * 2 - (cols - 1) * 0.2) / cols;
    const cardH = 5.0;

    // 繪製每個方案卡片
    headers.forEach((header, colIdx) => {
      const x = startX + colIdx * (cardW + 0.2);
      const isFirst = colIdx === 0;

      // 卡片背景
      this.slide.addShape(this.pres.shapes.RECTANGLE, {
        x, y: startY, w: cardW, h: cardH,
        fill: { color: this.color(isFirst ? 'primary' : 'surface') },
        shadow: this.makeShadow()
      });

      // 頂部色條
      const accentColor = colIdx === 0 ? 'accent' : colIdx === cols - 1 ? 'success' : 'secondary';
      this.slide.addShape(this.pres.shapes.RECTANGLE, {
        x, y: startY, w: cardW, h: 0.08,
        fill: { color: this.color(accentColor) }
      });

      // 方案名稱（表頭）
      this.slide.addText(header, {
        x, y: startY + 0.2, w: cardW, h: 0.5,
        fontSize: 16,
        fontFace: this.getFontFace('title'),
        color: this.color(isFirst ? 'text' : 'primary'),
        align: 'center',
        bold: true,
        margin: 0
      });

      // 分隔線
      this.slide.addShape(this.pres.shapes.RECTANGLE, {
        x: x + 0.2, y: startY + 0.8, w: cardW - 0.4, h: 0.02,
        fill: { color: this.color('textMuted'), transparency: 60 }
      });

      // 每一行的內容
      rows.forEach((row, rowIdx) => {
        const rowY = startY + 1.0 + rowIdx * 0.8;
        const cellValue = row.cells?.[colIdx] || '';
        const isHighlight = row.highlight && colIdx === 0;

        // 行標籤（只在第一列顯示）
        if (isFirst && row.label) {
          this.slide.addText(row.label, {
            x: x + 0.15, y: rowY, w: cardW - 0.3, h: 0.35,
            fontSize: 11,
            fontFace: this.getFontFace('body'),
            color: this.color('textMuted'),
            margin: 0
          });
        }

        // 內容
        const displayText = isFirst ? cellValue : (cellValue === '✓' || cellValue === '✗' || cellValue === '−')
          ? this._renderCheckMark(cellValue, x, rowY, cardW)
          : cellValue;

        if (!isFirst && (cellValue === '✓' || cellValue === '✗' || cellValue === '−')) {
          // 符號已經在 _renderCheckMark 處理了
        } else {
          this.slide.addText(displayText, {
            x: x + 0.15, y: rowY + 0.35, w: cardW - 0.3, h: 0.4,
            fontSize: isHighlight ? 13 : 12,
            fontFace: this.getFontFace('body'),
            color: this.color(isFirst ? 'text' : 'primary'),
            bold: isHighlight,
            align: isFirst ? 'left' : 'center',
            margin: 0
          });
        }
      });
    });
  }

  /**
   * 渲染勾選/叉叉符號
   */
  _renderCheckMark(symbol, x, y, w) {
    let color, text;
    if (symbol === '✓') {
      color = this.C.success;
      text = '✓';
    } else if (symbol === '✗') {
      color = this.C.danger;
      text = '✗';
    } else {
      color = this.C.textMuted;
      text = '−';
    }

    this.slide.addText(text, {
      x, y: y + 0.25, w, h: 0.4,
      fontSize: 18,
      fontFace: this.getFontFace('body'),
      color: this.color(color),
      align: 'center',
      margin: 0
    });
  }

  /**
   * 極簡並排對比
   */
  _renderMinimalCompare(headers, rows) {
    if (headers.length < 2) return;

    const cols = headers.length;
    const startX = this.S.pageMargin;
    const startY = 1.8;
    const colW = (this.SLIDE_W - this.S.pageMargin * 2) / cols;

    // 表頭
    headers.forEach((header, i) => {
      this.slide.addText(header, {
        x: startX + i * colW, y: startY, w: colW, h: 0.5,
        fontSize: 14,
        fontFace: this.getFontFace('title'),
        color: this.color(i === 0 ? 'accent' : 'primary'),
        align: 'center',
        bold: true,
        margin: 0
      });
    });

    // 分隔線
    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x: startX, y: startY + 0.55, w: this.SLIDE_W - this.S.pageMargin * 2, h: 0.02,
      fill: { color: this.color('textMuted'), transparency: 70 }
    });

    // 內容行
    rows.forEach((row, rowIdx) => {
      const rowY = startY + 0.7 + rowIdx * 0.6;

      headers.forEach((_, colIdx) => {
        const cellValue = row.cells?.[colIdx] || '';
        const x = startX + colIdx * colW;

        // 行標籤（只在第一列）
        if (colIdx === 0 && row.label) {
          this.slide.addText(row.label, {
            x, y: rowY, w: colW, h: 0.5,
            fontSize: 12,
            fontFace: this.getFontFace('body'),
            color: this.color('textMuted'),
            align: 'center',
            margin: 0
          });
        }

        // 內容
        this.slide.addText(cellValue, {
          x, y: rowY + 0.2, w: colW, h: 0.35,
          fontSize: 12,
          fontFace: this.getFontFace('body'),
          color: this.color('text'),
          align: 'center',
          margin: 0
        });
      });
    });
  }

  /**
   * 傳統表格樣式
   */
  _renderTable(headers, rows) {
    const startX = this.S.pageMargin;
    const startY = 1.8;
    const colW = (this.SLIDE_W - this.S.pageMargin * 2) / (headers.length || 1);
    const rowH = 0.55;

    // 表頭背景
    this.slide.addShape(this.pres.shapes.RECTANGLE, {
      x: startX, y: startY, w: colW * headers.length, h: rowH,
      fill: { color: this.color('primary') }
    });

    // 表頭文字
    headers.forEach((header, i) => {
      this.slide.addText(header, {
        x: startX + i * colW, y: startY, w: colW, h: rowH,
        fontSize: 13,
        fontFace: this.getFontFace('title'),
        color: this.color('text'),
        align: 'center',
        valign: 'middle',
        bold: true,
        margin: 0
      });
    });

    // 內容行
    rows.forEach((row, rowIdx) => {
      const rowY = startY + rowH + rowIdx * rowH;
      const bgColor = rowIdx % 2 === 0 ? 'surface' : 'surfaceAlt';

      // 行背景
      this.slide.addShape(this.pres.shapes.RECTANGLE, {
        x: startX, y: rowY, w: colW * headers.length, h: rowH,
        fill: { color: this.color(bgColor) }
      });

      // 行標籤
      if (row.label) {
        this.slide.addText(row.label, {
          x: startX, y: rowY, w: colW, h: rowH,
          fontSize: 12,
          fontFace: this.getFontFace('body'),
          color: this.color('primary'),
          align: 'center',
          valign: 'middle',
          bold: true,
          margin: 0
        });
      }

      // 內容
      row.cells?.forEach((cell, colIdx) => {
        this.slide.addText(cell, {
          x: startX + (row.label ? 1 : 0) * colW + colIdx * colW, 
          y: rowY, 
          w: colW, 
          h: rowH,
          fontSize: 12,
          fontFace: this.getFontFace('body'),
          color: this.color('text'),
          align: 'center',
          valign: 'middle',
          margin: 0
        });
      });
    });
  }
}

module.exports = ComparisonTableLayout;
