/**
 * Design Decider - AI 設計決策引擎
 * 
 * 職責：根據內容語義，輸出完整的設計決策
 * 
 * 兩種模式：
 * 1. keyword（快速推斷）- 無 LLM API 時的 fallback
 * 2. llm（語義分析）- 需要 LLM API key
 */

const fs = require('fs');
const path = require('path');

const PROMPTS_DIR = path.join(__dirname, '..', 'prompts');

// 載入 prompt 模板
function loadPrompt(name) {
  const filePath = path.join(PROMPTS_DIR, `${name}.md`);
  if (fs.existsSync(filePath)) {
    return fs.readFileSync(filePath, 'utf8');
  }
  return '';
}

/**
 * 取得設計系統選擇指南（給 LLM 看的參考）
 */
function getDesignSystemGuide() {
  return `
設計系統選擇：
- technical-dark：AI、軟體、技術架構、程式教學、程式開發
- midnight-executive：企業商務、高階管理、商務提案、年度報告、會議簡報
- warm-corporate：教育訓練、課程教學、人文分享、內部分享、培訓
- minimal-light：創意提案、設計展示、極簡報告、藝術展示
- creative-gradient：產品發表、行銷素材、品牌簡報、新品上市
`.trim();
}

/**
 * 取得版面類型選擇指南（給 LLM 看的參考）
 */
function getLayoutTypeGuide() {
  return `
版面類型選擇：
- hero-title：標題頁、章節封面、價值主張開場（只有大標題+副標）
- definition：概念定義、核心價值說明、單一重點闡述
- features-grid：功能特色列表（3-12項），每項有標題+說明，會根據項目數量自動調整為2/3/4欄
- timeline-steps：步驟流程、操作指南、教學流程（3-10步驟）
- stat-cards：統計數據、效能指標、數字對比展示（4-12個數據），會根據數量自動調整佈局
- comparison-table：選項對比、方案比較、功能比較表
- architecture-diagram：系統架構、分層結構、組織圖
- left-right-split：左文右圖、左圖右文、圖文說明
- summary-close：章節總結、行動呼籲、結束頁
`.trim();
}

/**
 * 取得版面參數建議（給 LLM 參考）
 */
function getLayoutOptionsGuide() {
  return `
版面參數建議：

features-grid:
- cardStyle: "icon-top"（icon在上方）| "icon-left"（icon在左側）| "minimal"（純文字）
- columns: 自動根據項目數量（2-3欄）

timeline-steps:
- direction: "vertical"（垂直時間線）| "horizontal"（水平時間線）
- cardStyle: "accent-left"（左側色條）| "filled"（填滿）| "border-only"（邊框）

stat-cards:
- highlightStyle: "value-colored"（數字帶顏色）| "card-accent"（卡片側邊色）| "minimal"（極簡）

definition:
- align: "left" | "center"
- decorStyle: "circle" | "line" | "gradient"

hero-title:
- align: "left" | "center"
- decorPosition: "right" | "left"
`.trim();
}

/**
 * 使用 LLM 做設計決策
 * 
 * @param {object} input - 輸入內容
 * @param {object} options - 選項
 *   {
 *     apiKey: string,
 *     baseUrl: string,      // API endpoint
 *     model: string         // 模型名稱
 *   }
 */
async function decideWithLLM(input, options = {}) {
  const {
    apiKey = process.env.MINIMAX_API_KEY || process.env.OPENAI_API_KEY,
    baseUrl = process.env.LLM_API_URL || 'https://api.minimax.chat/v1',
    model = process.env.LLM_MODEL || 'MiniMax-Text-01'
  } = options;

  if (!apiKey) {
    console.warn('[DesignDecider] No API key found, falling back to keyword inference');
    return null;
  }

  const designGuide = getDesignSystemGuide();
  const layoutGuide = getLayoutOptionsGuide();
  const optionsGuide = getLayoutOptionsGuide();

  const systemPrompt = `你是一個專業的簡報設計顧問。根據輸入的內容，判斷最適合的設計系統和版面配置。

${designGuide}

${optionsGuide}

輸出格式要求：
- theme 只能選擇上述5種設計系統之一
- 每個 slide 的 layout 只能選擇上述8種版面之一
- 為每個版面選擇最適合的 options 參數
- 確保版面多樣性，不要連續使用相同的版面類型`;

  const userPrompt = `請分析以下簡報內容，輸出設計決策：

標題：${input.title || '無'}
副標題：${input.subtitle || '無'}

章節：
${JSON.stringify(input.sections || [], null, 2)}

請以 JSON 格式輸出：
{
  "theme": "設計系統ID",
  "reason": "選擇理由",
  "slides": [
    {
      "layout": "版面類型",
      "content": { /* 傳遞給版面的內容 */ },
      "options": { /* 版面參數 */ }
    }
  ]
}`;

  try {
    const response = await callLLMAPI({
      baseUrl,
      model,
      apiKey,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userPrompt }
      ],
      temperature: 0.3
    });

    const text = response.choices?.[0]?.message?.content || '';
    
    // 解析 JSON
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (jsonMatch) {
      const decision = JSON.parse(jsonMatch[0]);
      return decision;
    }

    console.warn('[DesignDecider] Could not parse LLM response as JSON');
    return null;
  } catch (e) {
    console.error('[DesignDecider] LLM call failed:', e.message);
    return null;
  }
}

/**
 * 呼叫 LLM API（支援 MiniMax / OpenAI 格式）
 */
async function callLLMAPI({ baseUrl, model, apiKey, messages, temperature = 0.3 }) {
  return new Promise((resolve, reject) => {
    const url = `${baseUrl}/text/chatcompletion_v2`;
    
    const payload = {
      model,
      messages,
      temperature,
      max_tokens: 4096
    };

    const body = JSON.stringify(payload);

    const options = {
      hostname: new URL(url).hostname,
      port: 443,
      path: new URL(url).pathname,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
        'Content-Length': Buffer.byteLength(body)
      }
    };

    const req = require('https').request(options, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const json = JSON.parse(data);
          if (json.error) {
            reject(new Error(json.error.message || 'API error'));
          } else {
            resolve(json);
          }
        } catch (e) {
          reject(new Error(`Failed to parse response: ${data.slice(0, 200)}`));
        }
      });
    });

    req.on('error', reject);
    req.write(body);
    req.end();
  });
}

/**
 * 使用關鍵字推斷設計系統（fallback）
 */
function inferThemeKeyword(input) {
  const { title = '', sections = [] } = input;
  const text = (title + ' ' + sections.map(s => s.title + ' ' + (s.content || ''))).toLowerCase();

  const techKeywords = ['ai', 'agent', '程式', '軟體', '技術', '架構', '系統', 'api', 'code', '开发', '教學', '课程'];
  const bizKeywords = ['企業', '商務', '提案', '報告', '管理', '會議', '方案', '年度', '營運'];
  const creativeKeywords = ['創意', '設計', '提案', '品牌', '產品發表', '行銷', '新品'];
  const eduKeywords = ['課程', '教學', '訓練', '教育', '學習', '培訓', '人文'];

  const isTech = techKeywords.some(k => text.includes(k));
  const isBiz = bizKeywords.some(k => text.includes(k));
  const isCreative = creativeKeywords.some(k => text.includes(k));
  const isEdu = eduKeywords.some(k => text.includes(k));

  if (isTech) return 'technical-dark';
  if (isCreative) return 'creative-gradient';
  if (isEdu) return 'warm-corporate';
  if (isBiz) return 'midnight-executive';
  return 'midnight-executive';
}

/**
 * 選擇版面時加入一些隨機性或多樣性考量
 */
function chooseLayoutOptions(layout, content, slideIndex, totalSlides) {
  const options = {};

  switch (layout) {
    case 'features-grid':
      // 根據項目數量和位置選擇卡片樣式
      const itemCount = content.items?.length || 0;
      if (itemCount <= 4) {
        options.cardStyle = 'icon-top';
        options.columns = 2;
      } else {
        options.cardStyle = slideIndex % 2 === 0 ? 'icon-top' : 'icon-left';
        options.columns = 3;
      }
      break;

    case 'timeline-steps':
      options.direction = 'vertical';
      options.cardStyle = 'accent-left';
      break;

    case 'stat-cards':
      options.highlightStyle = slideIndex % 2 === 0 ? 'value-colored' : 'card-accent';
      break;

    case 'definition':
      options.align = slideIndex % 2 === 0 ? 'left' : 'center';
      options.decorStyle = 'circle';
      break;

    case 'hero-title':
      options.align = 'left';
      options.decorPosition = 'right';
      options.showDecorCircle = true;
      break;

    default:
      break;
  }

  return options;
}

module.exports = {
  decideWithLLM,
  inferThemeKeyword,
  chooseLayoutOptions,
  getDesignSystemGuide,
  getLayoutTypeGuide,
  getLayoutOptionsGuide
};
