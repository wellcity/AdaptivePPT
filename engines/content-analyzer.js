/**
 * Content Analyzer - AI 內容分析引擎
 * 
 * 職責：
 * 1. 分析輸入內容的結構和類型
 * 2. 輸出結構化的設計決策
 */

const { decideWithLLM, inferThemeKeyword, chooseLayoutOptions } = require('./design-decider');

/**
 * 分析內容結構
 * 
 * @param {object} input - 輸入內容
 * @param {object} options - 選項
 *   {
 *     useLLM: boolean,        // 是否使用 LLM 分析
 *     apiKey: string,
 *     fallbackToKeyword: boolean  // LLM 失敗時是否 fallback 到關鍵字
 *   }
 */
async function analyzeContent(input, options = {}) {
  const {
    useLLM = true,
    apiKey = process.env.MINIMAX_API_KEY || process.env.OPENAI_API_KEY,
    fallbackToKeyword = true
  } = options;

  let decision = null;

  // 嘗試 LLM 分析
  if (useLLM && apiKey) {
    try {
      decision = await decideWithLLM(input, { apiKey });
      if (decision) {
        console.log('[ContentAnalyzer] LLM design decision succeeded');
        return enrichDecision(decision);
      }
    } catch (e) {
      console.warn('[ContentAnalyzer] LLM failed, falling back to keyword:', e.message);
    }
  }

  // Fallback 到關鍵字推斷
  if (!decision && fallbackToKeyword) {
    decision = analyzeWithKeywords(input);
  }

  // 最後的 fallback
  if (!decision) {
    decision = analyzeWithKeywords(input);
  }

  return enrichDecision(decision);
}

/**
 * 使用關鍵字推斷（純本地分析，無需 API）
 */
function analyzeWithKeywords(input) {
  const { title = '', sections = [] } = input;

  // 推斷設計系統
  const theme = inferThemeKeyword(input);

  // 建立投影片決策
  const slides = [];

  for (const section of sections) {
    const { type, title: secTitle, content, steps, items, stats, subtitle, bullets, left, right } = section;

    switch (type) {
      case '章節封面':
      case '封面':
        slides.push({
          layout: 'hero-title',
          content: { title: secTitle, subtitle: subtitle || '' },
          options: { showDecorCircle: true, decorPosition: 'right' }
        });
        break;

      case '概念':
      case '定義':
        slides.push({
          layout: 'definition',
          content: { title: secTitle, body: content || '' },
          options: { align: 'left' }
        });
        break;

      case '圖表':
      case 'chart':
        slides.push({
          layout: 'chart',
          content: {
            title: secTitle,
            subtitle: subtitle || '',
            chartType: section.chartType || 'bar',
            data: section.data || { labels: [], series: [] },
            options: section.options || {}
          },
          options: {}
        });
        break;

      case '特色':
      case '功能':
      case '產品特色':
        // 檢查是否有 icon
        const hasIcons = (items || []).some(item => item.icon);
        slides.push({
          layout: hasIcons ? 'features-grid-icon' : 'features-grid',
          content: {
            title: secTitle,
            subtitle: subtitle || '',
            items: items || []
          },
          options: { cardStyle: 'icon-top' }
        });
        break;

      case '步驟':
      case '流程':
      case '操作':
        slides.push({
          layout: 'timeline-steps',
          content: {
            title: secTitle,
            subtitle: subtitle || '',
            steps: steps || []
          },
          options: { direction: 'vertical', cardStyle: 'accent-left' }
        });
        break;

      case '統計':
      case '數據':
      case '指標':
        slides.push({
          layout: 'stat-cards',
          content: {
            title: secTitle,
            subtitle: subtitle || '',
            stats: stats || []
          },
          options: { highlightStyle: 'value-colored' }
        });
        break;

      case '總結':
      case '結尾':
        slides.push({
          layout: 'summary-close',
          content: {
            title: secTitle,
            subtitle: subtitle || '',
            bullets: bullets || []
          },
          options: {}
        });
        break;

      case '圖文':
        slides.push({
          layout: 'left-right-split',
          content: {
            title: secTitle,
            left: left || {},
            right: right || {}
          },
          options: { ratio: '50-50' }
        });
        break;

      case '架構':
      case '架構圖':
        slides.push({
          layout: 'architecture-diagram',
          content: {
            title: secTitle,
            layers: section.layers || []
          },
          options: {}
        });
        break;

      case '對比':
      case '比較':
        slides.push({
          layout: 'comparison-table',
          content: {
            title: secTitle,
            subtitle: subtitle || '',
            rows: section.rows || [],
            headers: section.headers || []
          },
          options: {}
        });
        break;

      default:
        // 未知類型
        if (secTitle && content) {
          slides.push({
            layout: 'definition',
            content: { title: secTitle, body: content },
            options: {}
          });
        }
    }
  }

  return {
    theme,
    slides
  };
}

/**
 * 豐富決策結果
 * - 確保每個 slide 有 options
 * - 注入版面多樣性參數
 * - 驗證 theme 是否有效
 */
function enrichDecision(decision) {
  if (!decision) return null;

  const validThemes = ['technical-dark', 'midnight-executive', 'warm-corporate', 'minimal-light', 'creative-gradient', 'gis-corporate'];
  
  if (!validThemes.includes(decision.theme)) {
    decision.theme = 'midnight-executive';
  }

  if (!decision.slides || !Array.isArray(decision.slides)) {
    decision.slides = [];
  }

  const totalSlides = decision.slides.length;

  decision.slides = decision.slides.map((slide, i) => {
    // 確保必要欄位
    if (!slide.layout) slide.layout = 'definition';
    if (!slide.content) slide.content = {};
    if (!slide.options) slide.options = {};

    // 加入版面多樣性參數（只有 LLM 決策時才需要，關鍵字推斷時已在 analyzeWithKeywords 處理）
    // 這裡可以做額外的微調

    return slide;
  });

  return decision;
}

/**
 * 驗證決策物件的完整性
 */
function validateDecision(decision) {
  const errors = [];

  if (!decision) {
    errors.push('Decision is null');
    return errors;
  }

  if (!decision.theme) {
    errors.push('Missing theme');
  }

  if (!Array.isArray(decision.slides)) {
    errors.push('slides is not an array');
  } else {
    decision.slides.forEach((slide, i) => {
      if (!slide.layout) {
        errors.push(`Slide ${i}: missing layout`);
      }
      if (!slide.content) {
        errors.push(`Slide ${i}: missing content`);
      }
    });
  }

  return errors;
}

module.exports = {
  analyzeContent,
  analyzeWithKeywords,
  enrichDecision,
  validateDecision
};
