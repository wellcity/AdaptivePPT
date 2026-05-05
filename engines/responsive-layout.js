/**
 * Responsive Layout Engine - 響應式版面引擎
 * 
 * 核心功能：
 * 1. 分析內容量（文字長度、項目數量）
 * 2. 評估內容密度和複雜度
 * 3. 自動選擇最佳版面策略
 * 4. 動態調整版面參數
 */

class ResponsiveLayoutEngine {
  constructor() {
    // 版面策略閾值
    this.THRESHOLDS = {
      SHORT_TEXT: 50,      // 短文字
      MEDIUM_TEXT: 150,    // 中文字
      LONG_TEXT: 300,      // 長文字
      FEW_ITEMS: 3,        // 少量項目
      MANY_ITEMS: 6,        // 大量項目
      VERY_MANY_ITEMS: 10   // 非常多項目
    };
  }

  /**
   * 分析內容
   */
  analyzeContent(content, type) {
    const analysis = {
      type,
      items: content.items || content.steps || content.stats || content.features || [],
      textLength: 0,
      hasTitle: !!content.title,
      hasSubtitle: !!content.subtitle,
      itemCount: 0,
      density: 'medium',  // low, medium, high
      complexity: 'simple' // simple, moderate, complex
    };

    // 計算文字量
    if (content.title) analysis.textLength += content.title.length;
    if (content.subtitle) analysis.textLength += content.subtitle.length;
    if (content.desc) analysis.textLength += content.desc.length;
    if (content.definition) analysis.textLength += content.definition.length;
    if (content.term) analysis.textLength += content.term.length;

    // 計算項目數量
    analysis.itemCount = analysis.items.length;

    // 評估密度
    if (analysis.itemCount >= this.THRESHOLDS.VERY_MANY_ITEMS || analysis.textLength > this.THRESHOLDS.LONG_TEXT * 3) {
      analysis.density = 'high';
      analysis.complexity = 'complex';
    } else if (analysis.itemCount >= this.THRESHOLDS.MANY_ITEMS || analysis.textLength > this.THRESHOLDS.LONG_TEXT) {
      analysis.density = 'medium';
      analysis.complexity = 'moderate';
    } else {
      analysis.density = 'low';
    }

    // 特殊檢測
    analysis.isNumberHeavy = analysis.type === 'stat-cards' || 
      (analysis.items.length > 0 && analysis.items.every(i => i.value && /\d/.test(String(i.value))));
    analysis.isTimeSeries = analysis.type === 'timeline-steps';
    analysis.isComparison = analysis.type === 'comparison-table';
    analysis.isDefinition = analysis.type === 'definition' || (analysis.items.length > 0 && analysis.items[0].term && analysis.items[0].definition);

    return analysis;
  }

  /**
   * 選擇最佳版面策略
   */
  selectStrategy(content, type, availableWidth, availableHeight) {
    const analysis = this.analyzeContent(content, type);
    
    const strategies = {
      // 適合少項目的策略
      'few-items-hero': {
        layout: 'hero-title',
        minItems: 0,
        maxItems: 1,
        conditions: (a) => a.itemCount <= 1 && a.textLength < this.THRESHOLDS.SHORT_TEXT
      },
      'few-items-split': {
        layout: 'left-right-split',
        minItems: 1,
        maxItems: 3,
        conditions: (a) => a.itemCount >= 1 && a.itemCount <= 3 && a.textLength < this.THRESHOLDS.MEDIUM_TEXT
      },
      
      // 適合中等項目的策略
      'medium-grid': {
        layout: 'features-grid',
        minItems: 3,
        maxItems: 8,
        conditions: (a) => a.itemCount >= 3 && a.itemCount <= 8
      },
      'medium-definition': {
        layout: 'definition',
        minItems: 1,
        maxItems: 10,
        conditions: (a) => a.isDefinition && a.itemCount >= 1
      },
      'medium-timeline': {
        layout: 'timeline-steps',
        minItems: 2,
        maxItems: 7,
        conditions: (a) => a.isTimeSeries && a.itemCount >= 2
      },
      
      // 適合多項目的策略
      'many-items-compact': {
        layout: 'features-grid',
        minItems: 8,
        maxItems: 20,
        conditions: (a) => a.itemCount > 8 && a.density !== 'high'
      },
      'many-stats': {
        layout: 'stat-cards',
        minItems: 3,
        maxItems: 12,
        conditions: (a) => a.isNumberHeavy
      },
      
      // 適合高密度的策略
      'high-density-2col': {
        layout: 'features-grid',
        minItems: 10,
        maxItems: 30,
        conditions: (a) => a.itemCount > 10 && a.density === 'high'
      },
      
      // 默認策略
      'default': {
        layout: type || 'features-grid',
        minItems: 0,
        maxItems: 999,
        conditions: () => true
      }
    };

    // 根據條件評分
    let bestStrategy = null;
    let bestScore = -1;

    Object.entries(strategies).forEach(([key, strategy]) => {
      let score = 0;

      // 完全匹配檢測
      if (strategy.conditions(analysis)) {
        score = 100;
        
        // 項目數量接近度加分
        const idealCount = (strategy.minItems + strategy.maxItems) / 2;
        const countDiff = Math.abs(analysis.itemCount - idealCount);
        score -= countDiff * 2;
        
        // 優先選擇明確匹配的策略
        if (key !== 'default' && score > bestScore) {
          bestScore = score;
          bestStrategy = { ...strategy, key };
        }
      }
    });

    // 如果沒有找到合適策略，使用預設
    if (!bestStrategy) {
      bestStrategy = { ...strategies.default, key: 'default' };
    }

    return {
      strategy: bestStrategy.layout,
      analysis,
      confidence: bestScore / 100,
      adjustments: this.calculateAdjustments(analysis, availableWidth, availableHeight)
    };
  }

  /**
   * 計算版面調整參數
   */
  calculateAdjustments(analysis, width, height) {
    const adjustments = {
      fontSizeMultiplier: 1.0,
      spacingMultiplier: 1.0,
      cardMinHeight: 1.8,
      useCompactMode: false,
      maxColumns: 4,
      minFontSize: 9
    };

    // 高密度時使用緊湊模式
    if (analysis.density === 'high') {
      adjustments.useCompactMode = true;
      adjustments.spacingMultiplier = 0.7;
      adjustments.fontSizeMultiplier = 0.85;
      adjustments.cardMinHeight = 1.4;
    }

    // 根據可用空間調整
    if (width < 10) {
      adjustments.fontSizeMultiplier *= 0.9;
      adjustments.maxColumns = Math.min(adjustments.maxColumns, 3);
    }

    if (height < 6) {
      adjustments.spacingMultiplier *= 0.8;
    }

    // 根據項目數量調整
    if (analysis.itemCount > 10) {
      adjustments.maxColumns = 4;
      adjustments.cardMinHeight = 1.3;
    }

    return adjustments;
  }

  /**
   * 決定設計系統參數
   */
  selectDesignParams(content, analysis) {
    const params = {
      colorScheme: 'default',
      cardStyle: 'icon-top',
      showIcons: true,
      accentStyle: 'left-border'
    };

    // 數據-heavy 內容使用統計卡片樣式
    if (analysis.isNumberHeavy) {
      params.cardStyle = 'stat-card';
      params.showIcons = false;
    }

    // 定義類內容使用左側色條
    if (analysis.isDefinition) {
      params.accentStyle = 'top-bar';
    }

    // 高複雜度使用更緊湊的呈現
    if (analysis.complexity === 'complex') {
      params.showIcons = false;
      params.spacingMultiplier = 0.75;
    }

    return params;
  }

  /**
   * 預測版面是否會超出範圍
   */
  predictOverflow(layoutType, itemCount, availableWidth, availableHeight) {
    const minCardW = 2.0;
    const minCardH = 1.5;
    
    let columns, rows;

    switch (layoutType) {
      case 'features-grid':
        columns = Math.min(4, Math.ceil(Math.sqrt(itemCount * 1.5)));
        rows = Math.ceil(itemCount / columns);
        break;
      case 'stat-cards':
        columns = itemCount <= 2 ? itemCount : (itemCount <= 4 ? 2 : 3);
        rows = Math.ceil(itemCount / columns);
        break;
      default:
        columns = 1;
        rows = itemCount;
    }

    const totalW = columns * minCardW + (columns - 1) * 0.2;
    const totalH = rows * minCardH + (rows - 1) * 0.2;

    return {
      willOverflow: totalW > availableWidth || totalH > availableHeight,
      estimatedW: totalW,
      estimatedH: totalH,
      suggestedColumns: columns,
      suggestedRows: rows
    };
  }
}

module.exports = ResponsiveLayoutEngine;
