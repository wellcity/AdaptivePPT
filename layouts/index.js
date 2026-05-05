/**
 * Layouts Index - 版面產生器清單
 */

const HeroTitleLayout = require('./hero-title');
const DefinitionLayout = require('./definition');
const FeaturesGridLayout = require('./features-grid');
const FeaturesGridIconLayout = require('./features-grid-icon');
const TimelineStepsLayout = require('./timeline-steps');
const StatCardsLayout = require('./stat-cards');
const SummaryCloseLayout = require('./summary-close');
const LeftRightSplitLayout = require('./left-right-split');
const ComparisonTableLayout = require('./comparison-table');
const ArchitectureDiagramLayout = require('./architecture-diagram');
const ChartLayout = require('./chart');

/**
 * 所有可用的版面
 */
const LAYOUTS = {
  'hero-title': HeroTitleLayout,
  'definition': DefinitionLayout,
  'features-grid': FeaturesGridLayout,
  'features-grid-icon': FeaturesGridIconLayout,
  'timeline-steps': TimelineStepsLayout,
  'stat-cards': StatCardsLayout,
  'summary-close': SummaryCloseLayout,
  'left-right-split': LeftRightSplitLayout,
  'comparison-table': ComparisonTableLayout,
  'architecture-diagram': ArchitectureDiagramLayout,
  'chart': ChartLayout
};

/**
 * 取得版面說明
 */
function listLayouts() {
  return [
    { id: 'hero-title', name: 'Hero Title', description: '英雄標題，適合封面/章節頁' },
    { id: 'definition', name: 'Definition', description: '定義說明，適合概念/價值主張' },
    { id: 'features-grid', name: 'Features Grid', description: '特色網格，適合功能介紹' },
    { id: 'features-grid-icon', name: 'Features Grid (Icon)', description: '帶圖示的特色網格，適合有明確圖示的功能' },
    { id: 'timeline-steps', name: 'Timeline Steps', description: '步驟流程，適合操作指南' },
    { id: 'stat-cards', name: 'Stat Cards', description: '統計卡片，適合數據展示' },
    { id: 'chart', name: 'Chart', description: '圖表，適合數據視覺化（柱狀/圓餅/折線）' },
    { id: 'comparison-table', name: 'Comparison Table', description: '對比表格，適合方案/功能比較' },
    { id: 'architecture-diagram', name: 'Architecture Diagram', description: '架構分層圖，適合系統架構說明' },
    { id: 'left-right-split', name: 'Left Right Split', description: '左右分欄，適合圖文並茂' },
    { id: 'summary-close', name: 'Summary Close', description: '總結結尾，適合行動呼籲' }
  ];
}

/**
 * 取得版面類別
 */
function getLayout(id) {
  if (!LAYOUTS[id]) {
    throw new Error(`Layout '${id}' not found. Available: ${Object.keys(LAYOUTS).join(', ')}`);
  }
  return LAYOUTS[id];
}

module.exports = {
  LAYOUTS,
  listLayouts,
  getLayout
};
