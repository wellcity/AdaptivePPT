/**
 * Smart Analyzer - 智能內容分析引擎
 * 
 * 職責：
 * 1. 接收原始內容（純文字、文章、報告）
 * 2. 使用 LLM 分析內容結構並生成完整設計決策
 * 3. 自動選擇設計系統、版面配置、內容分配
 * 
 * 與 content-analyzer.js 的差異：
 * - content-analyzer: 需要預先結構化的 sections（type, title, content...）
 * - smart-analyzer: 接受任意原始內容，自動推斷結構
 */

const https = require('https');
const path = require('path');

/**
 * 設計系統選擇指南
 */
const DESIGN_SYSTEMS = [
  { id: 'technical-dark', name: 'Technical Dark', tags: ['AI', '軟體', '技術', '架構', '程式'], desc: 'AI、軟體、技術架構、程式開發' },
  { id: 'midnight-executive', name: 'Midnight Executive', tags: ['企業', '商務', '報告', '管理'], desc: '企業商務、高階管理、年度報告、會議簡報' },
  { id: 'warm-corporate', name: 'Warm Corporate', tags: ['教育', '訓練', '課程', '人文'], desc: '教育訓練、課程教學、人文分享、內部分享' },
  { id: 'minimal-light', name: 'Minimal Light', tags: ['創意', '設計', '極簡'], desc: '創意提案、設計展示、極簡報告、藝術展示' },
  { id: 'creative-gradient', name: 'Creative Gradient', tags: ['行銷', '品牌', '產品'], desc: '產品發表、行銷素材、品牌簡報、新品上市' },
  { id: 'gis-corporate', name: 'GIS Corporate', tags: ['企業', '內部', '報告'], desc: 'GIS 企業內部報告、商務簡報' }
];

/**
 * 版面類型選擇指南
 */
const LAYOUT_TYPES = [
  { 
    id: 'hero-title', 
    name: 'Hero Title',
    when: '標題頁、章節封面、價值主張開場。當投影片只需要一個大標題和副標題時使用。',
    content: { title: 'string', subtitle: 'string (optional)' }
  },
  { 
    id: 'definition', 
    name: 'Definition',
    when: '概念定義、核心價值說明、單一重點闡述。當需要解釋一個重要的概念或價值時使用。',
    content: { title: 'string', body: 'string' }
  },
  { 
    id: 'features-grid', 
    name: 'Features Grid',
    when: '功能特色列表（3-12項）。當有多個並列的特點、功能或優點需要展示時使用。會根據項目數量自動調整為2/3/4欄。',
    content: { title: 'string', subtitle: 'string (optional)', items: [{ title: 'string', desc: 'string' }] }
  },
  { 
    id: 'timeline-steps', 
    name: 'Timeline Steps',
    when: '步驟流程、操作指南、教學流程（3-10步驟）。當內容有明確的先後順序或階段時使用。',
    content: { title: 'string', subtitle: 'string (optional)', steps: [{ title: 'string', desc: 'string' }] }
  },
  { 
    id: 'stat-cards', 
    name: 'Stat Cards',
    when: '統計數據、效能指標、數字對比展示（4-12個）。當有具體數字或指標需要突出顯示時使用。',
    content: { title: 'string', subtitle: 'string (optional)', stats: [{ label: 'string', value: 'string', desc: 'string (optional)' }] }
  },
  { 
    id: 'left-right-split', 
    name: 'Left Right Split',
    when: '左文右圖、左圖右文、圖文說明。當內容有明顯的兩部分需要並列展示時使用。',
    content: { title: 'string', left: { title: 'string', body: 'string' }, right: { title: 'string', body: 'string' } }
  },
  { 
    id: 'comparison-table', 
    name: 'Comparison Table',
    when: '選項對比、方案比較、功能比較表。當需要比較2-4個選項的異同時使用。',
    content: { title: 'string', subtitle: 'string (optional)', headers: ['string'], rows: [['string']] }
  },
  { 
    id: 'architecture-diagram', 
    name: 'Architecture Diagram',
    when: '系統架構、分層結構、組織圖。當需要展示層次結構或系統組成時使用。',
    content: { title: 'string', layers: [{ name: 'string', items: ['string'] }] }
  },
  { 
    id: 'summary-close', 
    name: 'Summary Close',
    when: '章節總結、行動呼籲、結束頁。當需要總結要點或呼籲行動時使用。',
    content: { title: 'string', subtitle: 'string (optional)', bullets: ['string'] }
  },
  { 
    id: 'chart', 
    name: 'Chart',
    when: '數據視覺化。當有結構化數據需要以圖表呈現時使用（柱狀、圓餅、折線）。',
    content: { title: 'string', subtitle: 'string (optional)', chartType: 'bar|pie|line', data: { labels: ['string'], series: [{ name: 'string', values: [0] }] } }
  }
];

/**
 * 測試 API 連接並取得模型名稱
 * 
 * @param {string} baseUrl - API 基礎 URL
 * @param {string} type - 'lmstudio' | 'ollama' | 'openai'
 */
function testConnection(baseUrl, type = 'openai') {
  return new Promise((resolve) => {
    try {
      const http = baseUrl.startsWith('https') ? require('https') : require('http');
      const urlObj = new URL(baseUrl);
      
      let path, modelPath;
      if (type === 'lmstudio' || type === 'openai') {
        path = '/v1/models';
      } else if (type === 'ollama') {
        path = '/api/tags';
      }

      const options = {
        hostname: urlObj.hostname,
        port: urlObj.port || (baseUrl.startsWith('https') ? 443 : 80),
        path,
        method: 'GET',
        timeout: 3000
      };

      const req = http.request(options, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => {
          if (res.statusCode === 200) {
            try {
              const json = JSON.parse(data);
              let model = '';
              
              if (type === 'ollama') {
                // Ollama: {"models": [{"name": "qwen2.5:14b", ...}]}
                model = json.models?.[0]?.name || '';
              } else {
                // LM Studio / OpenAI: {"data": [{"id": "model-name", ...}]}
                // 優先選擇 qwen 模型
                const models = json.data || json.models || [];
                const qwenModel = models.find(m => 
                  (m.id || m.name || '').toLowerCase().includes('qwen')
                );
                model = (qwenModel?.id || qwenModel?.name || models[0]?.id || models[0]?.name || '').replace(/.*\//, '');
              }
              
              resolve({ ok: true, model });
            } catch (e) {
              resolve({ ok: true, model: '' });
            }
          } else {
            resolve({ ok: false });
          }
        });
      });

      req.on('error', () => resolve({ ok: false }));
      req.on('timeout', () => {
        req.destroy();
        resolve({ ok: false });
      });

      req.end();
    } catch (e) {
      resolve({ ok: false });
    }
  });
}

/**
 * 主要分析函式
 * 
 * @param {string|object} rawContent - 原始內容（純文字字串或帶 title 的物件）
 * @param {object} options - 選項
 *   {
 *     apiKey: string,           // LLM API key
 *     baseUrl: string,           // API endpoint
 *     model: string,             // 模型名稱
 *     theme: string,             // 強制指定主題（可選）
 *     maxSlides: number,         // 最大投影片數量（預設 15）
 *     language: 'zh' | 'en'     // 輸出語言
 *   }
 * @returns {Promise<object>} 設計決策物件
 */
async function smartAnalyze(rawContent, options = {}) {
  let {
    apiKey = '',
    baseUrl = '',
    model = '',
    theme: forcedTheme = null,
    maxSlides = 15,
    language = 'zh'
  } = options;

  // ============================================
  // 自動偵測可用的 API
  // 優先順序：LM Studio > Ollama > 外部 API
  // ============================================
  
  // 1. 嘗試 LM Studio (192.168.0.27:1234, OpenAI-compatible)
  const lmStudioUrl = 'http://192.168.0.27:1234/v1';
  let useLMStudio = false;
  
  try {
    const testResult = await testConnection(lmStudioUrl, 'lmstudio');
    if (testResult.ok) {
      useLMStudio = true;
      baseUrl = lmStudioUrl;
      model = testResult.model || 'qwen3.5-9b';
      apiKey = 'lm-studio';  // LM Studio 不需要 key
      console.log('[SmartAnalyzer] 使用 LM Studio:', model, '@', baseUrl);
    }
  } catch (e) {
    // LM Studio 不可用，繼續嘗試其他
  }

  // 2. 嘗試 Ollama (localhost:11434) - 備用
  if (!useLMStudio) {
    const ollamaUrl = 'http://localhost:11434';
    try {
      const testResult = await testConnection(ollamaUrl, 'ollama');
      if (testResult.ok) {
        baseUrl = ollamaUrl + '/v1';
        model = 'qwen2.5:14b';
        apiKey = 'ollama';
        console.log('[SmartAnalyzer] 使用 Ollama:', model, '@', baseUrl);
      }
    } catch (e) {
      // Ollama 也不可用
    }
  }

  // 3. 如果都沒有本地模型，使用外部 API
  if (!baseUrl) {
    apiKey = process.env.MINIMAX_API_KEY || process.env.OPENAI_API_KEY || '';
    baseUrl = process.env.LLM_API_URL || 'https://api.minimax.chat/v1';
    model = process.env.LLM_MODEL || 'MiniMax-Text-01';
    
    if (apiKey) {
      console.log('[SmartAnalyzer] 使用外部 API:', model, '@', baseUrl);
    } else {
      throw new Error('沒有可用的 LLM API。請確認 LM Studio 或 Ollama 已啟動，或設定 MINIMAX_API_KEY。');
    }
  }

  // 解析輸入
  let title = '未命名簡報';
  let content = '';

  if (typeof rawContent === 'string') {
    content = rawContent.trim();
  } else if (typeof rawContent === 'object') {
    title = rawContent.title || title;
    content = (rawContent.content || rawContent.text || rawContent.body || '').trim();
    // 如果有 sections，串接成純文字
    if (rawContent.sections) {
      content = rawContent.sections
        .map(s => {
          let text = s.title ? `## ${s.title}\n` : '';
          text += s.content || s.text || s.body || '';
          if (s.items) text += '\n' + s.items.map(i => `- ${i.title || i}`).join('\n');
          if (s.steps) text += '\n' + s.steps.map((st, i) => `${i + 1}. ${st.title || st}`).join('\n');
          if (s.stats) text += '\n' + s.stats.map(st => `- ${st.label}: ${st.value}`).join('\n');
          if (s.bullets) text += '\n' + s.bullets.map(b => `- ${b}`).join('\n');
          return text;
        })
        .join('\n\n');
    }
  }

  if (!content) {
    throw new Error('內容不能為空');
  }

  // 建構 prompt
  const systemPrompt = buildSystemPrompt(language, forcedTheme);
  const userPrompt = buildUserPrompt(title, content, maxSlides, language);

  try {
    console.log('[SmartAnalyzer] Calling LLM...');
    console.log('[SmartAnalyzer] baseUrl:', baseUrl, 'model:', model);
    
    const response = await callLLM({
      baseUrl,
      model,
      apiKey,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.1,
      maxTokens: 2000
    });

    const text = response.content || '';
    console.log('[SmartAnalyzer] LLM response length:', text.length);
    console.log('[SmartAnalyzer] LLM response preview:', text.slice(0, 150));

    if (!text || text.trim().length === 0) {
      throw new Error('LLM 回應為空');
    }

    // 解析 JSON
    const decision = parseLLMResponse(text);

    // 驗證並修正
    return validateAndEnrich(decision, forcedTheme);
  } catch (e) {
    console.warn('[SmartAnalyzer] LLM 分析失敗，使用關鍵字分析 fallback:', e.message);
    // 使用關鍵字分析器作為 fallback
    const { analyzeWithKeywords } = require('./content-analyzer');
    const keywordResult = analyzeWithKeywords({
      title: typeof rawContent === 'string' ? '' : (rawContent.title || ''),
      sections: typeof rawContent === 'string' ? [] : (rawContent.sections || [])
    });
    return validateAndEnrich(keywordResult, forcedTheme);
  }
}

/**
 * 建構系統提示
 */
function buildSystemPrompt(lang, forcedTheme) {
  const forcedThemeText = forcedTheme ? `主題固定為：${forcedTheme}` : '';
  
  return `你是簡報設計顧問。

設計系統：technical-dark, midnight-executive, warm-corporate, minimal-light, creative-gradient, gis-corporate
版面：hero-title, definition, features-grid, timeline-steps, stat-cards, summary-close, left-right-split, comparison-table, chart
${forcedThemeText}

輸出嚴格的JSON格式（無markdown、無思考過程）：
{"theme":"設計系統ID","reason":"理由","slides":[{"layout":"版面","content":{"title":"標題","subtitle":"副標題","body":"內容","items":[{"title":"項目","desc":"描述"}],"stats":[{"label":"標籤","value":"數值"}],"steps":[{"title":"步驟","desc":"描述"}]}}]}`;
}

/**
 * 建構使用者提示
 */
function buildUserPrompt(title, content, maxSlides, lang) {
  return `標題：${title}
內容：${content}
輸出JSON（無任何其他文字）。`;
}

/**
 * 呼叫 LLM API
 */
function callLLM({ baseUrl, model, apiKey, messages, temperature = 0.4, maxTokens = 4096 }) {
  return new Promise((resolve, reject) => {
    // 根據 URL 自動判斷 API 格式
    // LM Studio 和 OpenAI 都使用 /v1/chat/completions
    const isOpenAICompatible = baseUrl.includes('openai') || 
                               baseUrl.includes('api.openai') ||
                               baseUrl.includes('lmstudio') ||
                               baseUrl.includes('192.168') ||     // LM Studio IP
                               baseUrl.includes('localhost');     // 本地部署
    const isOllama = baseUrl.includes('ollama') || baseUrl.includes('11434');
    
    let endpoint;
    if (isOllama) {
      endpoint = '/v1/chat/completions';  // Ollama 也使用 /v1/chat/completions
    } else {
      endpoint = '/chat/completions';  // LM Studio / OpenAI: baseUrl 已經包含 /v1
    }
    
    const url = `${baseUrl}${endpoint}`;

    const payload = {
      model,
      messages,
      temperature,
      max_tokens: maxTokens
    };

    if (!isOpenAICompatible && !isOllama) {
      payload.stream = false;
    }

    const body = JSON.stringify(payload);
    const urlObj = new URL(url);
    const isHttps = urlObj.protocol === 'https:';
    const http = isHttps ? require('https') : require('http');

    const options = {
      hostname: urlObj.hostname,
      port: urlObj.port || (isHttps ? 443 : 80),
      path: urlObj.pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': isOllama ? '' : `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(body)
      }
    };

    // Ollama 不需要 Authorization header
    if (isOllama) {
      delete options.headers['Authorization'];
    }

    const req = http.request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.error) {
            console.error('[callLLM] API error response:', JSON.stringify(json.error));
            reject(new Error(json.error.message || json.error.error || 'API error'));
          } else {
            // 支援不同 API 格式
            let text = '';
            const reasoning = json.choices?.[0]?.message?.reasoning_content || '';
            
            if (json.choices?.[0]?.message?.content) {
              text = json.choices[0].message.content;
            } else if (reasoning) {
              // Qwen3 思考模型：JSON 可能藏在 reasoning_content 中
              // 嘗試從 reasoning 中提取 JSON
              const jsonMatch = reasoning.match(/\{[\s\S]*\"\}[\s\S]*\}/);
              if (jsonMatch) {
                text = jsonMatch[0];
              } else {
                text = reasoning;  // 完整 reasoning 內容
              }
            } else if (json.choices?.[0]?.text) {
              text = json.choices[0].text;
            }
            resolve({ content: text, raw: json, reasoning });
          }
        } catch (e) {
          console.error('[callLLM] Parse error. Raw response:', data.slice(0, 500));
          reject(new Error(`Failed to parse response: ${e.message}`));
        }
      });
    });

    req.on('error', (e) => {
      console.error('[callLLM] Request error:', e.message);
      reject(new Error(`LLM API 連接失敗：${e.message}`));
    });
    req.write(body);
    req.end();
  });
}

/**
 * 解析 LLM 回應
 */
function parseLLMResponse(text) {
  // 如果 content 有多行，只取第一行（思考模型有時在 content 也輸出思考過程）
  const firstLine = text.split('\n')[0].trim();
  
  let jsonStr = firstLine;
  
  // 如果 content 第一行不是 JSON，嘗試在完整 text 中找
  if (!firstLine.startsWith('{')) {
    // 找第一個 { 和最後一個 }
    const start = text.indexOf('{');
    const end = text.lastIndexOf('}');
    if (start !== -1 && end !== -1 && end > start) {
      jsonStr = text.slice(start, end + 1);
    }
  }
  
  // 如果還是找不到，嘗試常見的 JSON 位置
  if (!jsonStr.startsWith('{')) {
    const jsonMatch = text.match(/(\{[\s\S]*\})/);
    if (jsonMatch) {
      jsonStr = jsonMatch[1];
    }
  }

  // 嘗試解析，失敗時返回null讓調用方可以fallback
  try {
    return JSON.parse(jsonStr);
  } catch (e) {
    // 如果有常見的截斷或模板問題，嘗試修復
    const fixed = fixBrokenJSON(jsonStr);
    if (fixed) {
      try {
        return JSON.parse(fixed);
      } catch (e2) {
        // 修復也失敗
      }
    }
    throw new Error(`無法解析 LLM 回應為 JSON：${e.message}\n\n原始回應：${text.slice(0, 300)}`);
  }
}

/**
 * 嘗試修復常見的損壞JSON
 */
function fixBrokenJSON(jsonStr) {
  // 移除常見的模板placeholder
  let fixed = jsonStr
    .replace(/\[\.\.\.\]/g, '[]')
    .replace(/\[\.\.\."/g, '["')
    .replace(/"\.\.\.\]/g, '"]')
    .replace(/\.\.\./g, '');
  
  // 如果替換後更完整，試用替換版本
  if (fixed !== jsonStr && fixed.length > jsonStr.length * 0.5) {
    return fixed;
  }
  return null;
}

/**
 * 驗證並豐富決策結果
 */
function validateAndEnrich(decision, forcedTheme) {
  if (!decision) {
    throw new Error('LLM 回應為空');
  }

  const validThemes = DESIGN_SYSTEMS.map(ds => ds.id);

  // 處理 theme
  if (forcedTheme) {
    decision.theme = forcedTheme;
  } else if (!validThemes.includes(decision.theme)) {
    console.warn(`[SmartAnalyzer] 無效的主題 '${decision.theme}'，使用預設值`);
    decision.theme = 'midnight-executive';
  }

  // 處理 slides
  if (!Array.isArray(decision.slides) || decision.slides.length === 0) {
    throw new Error('LLM 未生成有效的投影片結構');
  }

  // 驗證每個 slide
  decision.slides = decision.slides.map((slide, index) => {
    // 確保必要欄位
    if (!slide.layout) {
      slide.layout = 'definition'; // 預設版面
    }
    if (!slide.content) {
      slide.content = { title: '未命名' };
    }
    if (!slide.options) {
      slide.options = {};
    }

    // 確保 content 有 title（版面渲染需要）
    if (!slide.content.title && slide.content.label) {
      slide.content.title = slide.content.label;
    }

    return slide;
  });

  // 確保有標題頁
  const hasHeroTitle = decision.slides[0]?.layout === 'hero-title';
  if (!hasHeroTitle) {
    const firstSlide = decision.slides[0];
    decision.slides.unshift({
      layout: 'hero-title',
      content: { title: decision.title || '簡報', subtitle: '' },
      options: { align: 'left', decorPosition: 'right' }
    });
  }

  // 確保有結尾頁
  const lastSlide = decision.slides[decision.slides.length - 1];
  if (lastSlide.layout !== 'summary-close' && lastSlide.layout !== 'hero-title') {
    decision.slides.push({
      layout: 'summary-close',
      content: { 
        title: '謝謝聆聽', 
        subtitle: '',
        bullets: [] 
      },
      options: {}
    });
  }

  return decision;
}

module.exports = {
  smartAnalyze,
  DESIGN_SYSTEMS,
  LAYOUT_TYPES
};
