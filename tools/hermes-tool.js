/**
 * Hermes Native Tool - AdaptivePPT Generator
 * 
 * 這是一個可以被 Hermes Agent 直接叫用的 Tool
 * 
 * 使用方式（Hermes Tool Call）：
 * {
 *   name: "adaptive_ppt",
 *   arguments: {
 *     input: { /* 簡報結構化內容 */ },
 *     theme?: "technical-dark",
 *     output_path?: "/path/to/output.pptx"
 *   }
 * }
 */

const path = require('path');
const fs = require('fs');
const { analyzeContent } = require('./engines/content-analyzer');
const { generateFromDecision } = require('./engines/ppt-generator');

/**
 * 驗證輸入資料
 */
function validateInput(input) {
  const errors = [];

  if (!input) {
    errors.push('Input is required');
    return errors;
  }

  if (!input.title && !input.sections) {
    errors.push('Either "title" or "sections" is required');
  }

  if (input.sections) {
    if (!Array.isArray(input.sections)) {
      errors.push('"sections" must be an array');
    } else {
      input.sections.forEach((section, i) => {
        if (!section.type) {
          errors.push(`Section ${i + 1}: missing "type"`);
        }
        if (!section.title && !section.content && !section.items && !section.steps && !section.stats && !section.layers) {
          errors.push(`Section ${i + 1}: missing content (title/content/items/steps/stats/layers)`);
        }
      });
    }
  }

  return errors;
}

/**
 * 主要的 Tool 函式
 * 
 * @param {object} args - Tool 參數
 *   {
 *     input: object,        // 簡報結構化內容
 *     theme?: string,       // 設計系統（可選）
 *     output_path?: string, // 輸出路徑（可選）
 *     dry_run?: boolean,    // 只分析不生成
 *     use_llm?: boolean     // 使用 LLM 分析
 *   }
 * @returns {object} - 結果
 */
async function adaptivePptTool(args) {
  const {
    input,
    theme = null,
    output_path = null,
    dry_run = false,
    use_llm = true
  } = args;

  // 驗證輸入
  const errors = validateInput(input);
  if (errors.length > 0) {
    return {
      success: false,
      error: 'Validation failed',
      details: errors
    };
  }

  try {
    // 分析內容
    const decision = await analyzeContent(input, {
      useLLM: use_llm
    });

    // 如果有指定 theme
    if (theme) {
      decision.theme = theme;
    }

    // 如果是 dry run
    if (dry_run) {
      return {
        success: true,
        dry_run: true,
        decision: {
          theme: decision.theme,
          slide_count: decision.slides.length,
          slides: decision.slides.map((s, i) => ({
            index: i + 1,
            layout: s.layout,
            title: s.content?.title || s.content?.label || '',
            options: s.options
          }))
        }
      };
    }

    // 決定輸出路徑
    let outputPath = output_path;
    if (!outputPath) {
      const safeName = (input.title || 'presentation')
        .replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_')
        .substring(0, 30);
      const timestamp = Date.now();
      outputPath = path.join(
        process.env.HOME || '/tmp',
        `${safeName}_${timestamp}.pptx`
      );
    }

    // 生成 PPT
    const result = await generateFromDecision(
      decision,
      outputPath,
      { title: input.title }
    );

    return {
      success: true,
      output: {
        path: result.outputPath,
        slide_count: result.slideCount,
        theme: result.theme
      },
      decision: {
        theme: decision.theme,
        slide_count: decision.slides.length,
        slides: decision.slides.map((s, i) => ({
          index: i + 1,
          layout: s.layout,
          title: s.content?.title || s.content?.label || ''
        }))
      }
    };

  } catch (e) {
    return {
      success: false,
      error: e.message,
      stack: e.stack
    };
  }
}

/**
 * Hermes Tool 規格（用於向 Hermes 註冊）
 */
const TOOL_SPEC = {
  name: 'adaptive_ppt',
  description: 'Generate professional PowerPoint presentations using AI-adaptive design. Analyzes content and automatically selects appropriate design systems and layouts.',
  input_schema: {
    type: 'object',
    properties: {
      input: {
        type: 'object',
        description: 'Structured presentation content',
        properties: {
          title: { type: 'string', description: 'Presentation title' },
          subtitle: { type: 'string', description: 'Subtitle' },
          sections: {
            type: 'array',
            description: 'Presentation sections',
            items: {
              type: 'object',
              properties: {
                type: {
                  type: 'string',
                  enum: ['章節封面', '概念', '特色', '步驟', '統計', '圖表', '架構圖', '對比', '總結', '圖文'],
                  description: 'Section type'
                },
                title: { type: 'string', description: 'Section title' },
                subtitle: { type: 'string', description: 'Section subtitle' },
                content: { type: 'string', description: 'Text content' },
                items: {
                  type: 'array',
                  description: 'Feature/Item list',
                  items: {
                    type: 'object',
                    properties: {
                      title: { type: 'string' },
                      desc: { type: 'string' },
                      icon: { type: 'string', description: 'Icon name (react-icons)' },
                      color: { type: 'string', description: 'Accent color' }
                    }
                  }
                },
                steps: {
                  type: 'array',
                  description: 'Step items',
                  items: {
                    type: 'object',
                    properties: {
                      num: { type: 'string' },
                      title: { type: 'string' },
                      desc: { type: 'string' }
                    }
                  }
                },
                stats: {
                  type: 'array',
                  description: 'Statistics',
                  items: {
                    type: 'object',
                    properties: {
                      value: { type: 'string' },
                      label: { type: 'string' },
                      desc: { type: 'string' },
                      color: { type: 'string' }
                    }
                  }
                },
                chartType: { type: 'string', enum: ['bar', 'pie', 'doughnut', 'line'] },
                data: {
                  type: 'object',
                  properties: {
                    labels: { type: 'array', items: { type: 'string' } },
                    series: {
                      type: 'array',
                      items: {
                        type: 'object',
                        properties: {
                          name: { type: 'string' },
                          values: { type: 'array', items: { type: 'number' } }
                        }
                      }
                    }
                  }
                },
                layers: {
                  type: 'array',
                  description: 'Architecture layers',
                  items: {
                    type: 'object',
                    properties: {
                      label: { type: 'string' },
                      sub: { type: 'string' },
                      items: { type: 'array', items: { type: 'string' } }
                    }
                  }
                },
                headers: { type: 'array', items: { type: 'string' } },
                rows: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      label: { type: 'string' },
                      cells: { type: 'array', items: { type: 'string' } }
                    }
                  }
                },
                bullets: { type: 'array', items: { type: 'string' } },
                cta: { type: 'string', description: 'Call to action button text' }
              }
            }
          }
        },
        required: ['sections']
      },
      theme: {
        type: 'string',
        enum: ['technical-dark', 'midnight-executive', 'warm-corporate', 'minimal-light', 'creative-gradient'],
        description: 'Design system (auto-detected if not specified)'
      },
      output_path: {
        type: 'string',
        description: 'Output file path'
      },
      dry_run: {
        type: 'boolean',
        description: 'Only analyze content, do not generate PPT'
      },
      use_llm: {
        type: 'boolean',
        description: 'Use LLM for design decisions (requires MINIMAX_API_KEY)'
      }
    },
    required: ['input']
  }
};

/**
 * 直接執行的快速函式
 */
async function quickGenerate(input, options = {}) {
  return adaptivePptTool({ input, ...options });
}

module.exports = {
  adaptivePptTool,
  quickGenerate,
  TOOL_SPEC,
  validateInput
};
