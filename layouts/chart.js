/**
 * Chart Layout - 圖表版面
 * 
 * 使用 pptxgenjs 原生圖表
 * 
 * 內容格式：
 * {
 *   title: string,
 *   subtitle?: string,
 *   chartType: 'bar' | 'pie' | 'line' | 'doughnut' | 'radar',
 *   data: {
 *     labels: string[],       // X軸標籤
 *     series: [
 *       {
 *         name: string,       // 系列名稱
 *         values: number[]   // 數值
 *       }
 *     ]
 *   },
 *   options?: {
 *     showLegend?: boolean,
 *     showValue?: boolean,
 *     chartColors?: string[]
 *   }
 * }
 */

const BaseLayout = require('./base-layout');

class ChartLayout extends BaseLayout {
  constructor(pres, slide, designSystem) {
    super(pres, slide, designSystem);
  }

  render(content, options = {}) {
    const {
      title = '',
      subtitle = '',
      chartType = 'bar',
      data = { labels: [], series: [] },
      options: chartOptions = {}
    } = content;

    const {
      showHeader = true,
      showLegend = true,
      showValue = false,
      chartColors = null
    } = chartOptions;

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

    // 圖表區域
    const chartX = this.S.pageMargin + 0.5;
    const chartY = subtitle ? 1.7 : 1.5;
    const chartW = 12.33 - this.S.pageMargin * 2;
    const chartH = 5.5;

    // 預設顏色
    const defaultColors = [
      this.C.accent,
      this.C.accentAlt,
      this.C.success,
      this.C.warning,
      this.C.danger,
      this.C.secondary
    ];

    const colors = chartColors || defaultColors;

    // 建立圖表
    if (chartType === 'bar') {
      this._renderBarChart(chartX, chartY, chartW, chartH, data, colors, showLegend);
    } else if (chartType === 'pie') {
      this._renderPieChart(chartX, chartY, chartW, chartH, data, colors, showLegend);
    } else if (chartType === 'doughnut') {
      this._renderDoughnutChart(chartX, chartY, chartW, chartH, data, colors, showLegend);
    } else if (chartType === 'line') {
      this._renderLineChart(chartX, chartY, chartW, chartH, data, colors, showLegend);
    } else {
      // 預設為柱狀圖
      this._renderBarChart(chartX, chartY, chartW, chartH, data, colors, showLegend, showValue);
    }

    return this.slide;
  }

  _renderBarChart(x, y, w, h, data, colors, showLegend, showValue) {
    const { labels = [], series = [] } = data;

    // 準備圖表資料
    const chartData = series.map((s, i) => ({
      name: s.name,
      labels: labels,
      values: s.values
    }));

    this.slide.addChart(this.pres.charts.BAR, chartData, {
      x, y, w, h,
      barDir: 'bar',  // 水平柱狀圖
      barGrouping: 'clustered',
      chartColors: colors,
      showLegend: showLegend,
      legendPos: 'r',
      catAxisLabelColor: this.C.textMuted,
      valAxisLabelColor: this.C.textMuted,
      valGridLine: { color: this.C.surfaceAlt, size: 0.5 },
      catGridLine: { style: 'none' },
      showValue: showValue,
      dataLabelPosition: 'outEnd',
      dataLabelColor: this.C.text,
      dataLabelFontSize: 10,
      valAxisTitle: '',
      catAxisTitle: ''
    });
  }

  _renderPieChart(x, y, w, h, data, colors, showLegend) {
    const { labels = [], series = [] } = data;

    // Pie chart 只支援單一系列
    const firstSeries = series[0] || { name: 'Data', values: [] };
    
    const chartData = [{
      name: firstSeries.name,
      labels: labels,
      values: firstSeries.values
    }];

    this.slide.addChart(this.pres.charts.PIE, chartData, {
      x, y, w, h,
      chartColors: colors,
      showLegend: showLegend,
      legendPos: 'r',
      showPercent: true,
      showValue: showValue,
      dataLabelColor: this.C.text,
      dataLabelFontSize: 11
    });
  }

  _renderDoughnutChart(x, y, w, h, data, colors, showLegend) {
    const { labels = [], series = [] } = data;

    const firstSeries = series[0] || { name: 'Data', values: [] };
    
    const chartData = [{
      name: firstSeries.name,
      labels: labels,
      values: firstSeries.values
    }];

    this.slide.addChart(this.pres.charts.DOUGHNUT, chartData, {
      x, y, w, h,
      chartColors: colors,
      showLegend: showLegend,
      legendPos: 'r',
      showPercent: true,
      showValue: showValue,
      holeSize: 50,
      dataLabelColor: this.C.text,
      dataLabelFontSize: 11
    });
  }

  _renderLineChart(x, y, w, h, data, colors, showLegend) {
    const { labels = [], series = [] } = data;

    const chartData = series.map((s, i) => ({
      name: s.name,
      labels: labels,
      values: s.values
    }));

    this.slide.addChart(this.pres.charts.LINE, chartData, {
      x, y, w, h,
      chartColors: colors,
      showLegend: showLegend,
      legendPos: 'r',
      lineSize: 2,
      lineSmooth: true,
      catAxisLabelColor: this.C.textMuted,
      valAxisLabelColor: this.C.textMuted,
      valGridLine: { color: this.C.surfaceAlt, size: 0.5 },
      catGridLine: { style: 'none' },
      showMarker: true,
      markerSize: 6
    });
  }
}

module.exports = ChartLayout;
