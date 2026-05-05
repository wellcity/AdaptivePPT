#!/usr/bin/env node

/**
 * AdaptivePPT - AI 自適應 PPT 生成系統
 * 
 * CLI 入口
 */

const path = require('path');
const fs = require('fs');
const { generateFromDecision } = require('./engines/ppt-generator');
const { analyzeContent } = require('./engines/content-analyzer');
const { smartAnalyze } = require('./engines/smart-analyzer');
const { listDesignSystems } = require('./design-systems');
const { listLayouts } = require('./layouts');

// 環境變數
const MINIMAX_API_KEY = process.env.MINIMAX_API_KEY || '';

// 命令列引數解析
const args = process.argv.slice(2);

// 顯示說明
function showHelp() {
  console.log(`
AdaptivePPT - AI 自適應 PPT 生成系統
=====================================

使用方法：
  node main.js --input <檔案> --output <檔案> [選項]
  node main.js --smart "你的原始內容" --output <檔案> [選項]

選項：
  --smart <文字>       智慧模式：直接分析原始文字內容，自動生成簡報結構
  --input <檔案>       輸入 JSON 檔案（結構化內容）
  --output <檔案>      輸出 PPTX 檔案（預設：output.pptx）
  --theme <id>         指定設計系統（預設：自動判斷）
  --no-llm             停用 LLM 分析，使用關鍵字推斷（快速模式）
  --dry-run            只顯示設計決策，不生成 PPT
  --analyze-only       只分析內容，不生成 PPT
  --list-themes        列出可用設計系統
  --list-layouts       列出可用版面
  --help               顯示說明

智慧模式（--smart）：
  直接輸入任意原始內容（文章、報告、筆記），系統會自動：
  1. 分析內容結構
  2. 規劃投影片
  3. 選擇設計系統和版面配置
  4. 生成專業簡報

範例：
  node main.js --smart "今天要報告公司第三季財報，營收成長20%..."
  node main.js --smart "產品發表會：新品AI助理的功能介紹..."
  node main.js --input examples/sample-course.json --output output.pptx

輸入檔案格式：
{
  "title": "簡報標題",
  "subtitle": "副標題",
  "sections": [
    { "type": "章節封面", "title": "...", "subtitle": "..." },
    { "type": "概念", "title": "...", "content": "..." },
    { "type": "特色", "title": "...", "items": [...] },
    { "type": "步驟", "title": "...", "steps": [...] },
    { "type": "統計", "title": "...", "stats": [...] },
    { "type": "總結", "title": "...", "bullets": [...] },
    { "type": "架構圖", "title": "...", "layers": [...] },
    { "type": "對比", "title": "...", "headers": [...], "rows": [...] }
  ]
}

環境變數：
  MINIMAX_API_KEY     MiniMax API Key（啟用 LLM 設計決策）
  LLM_API_URL         LLM API 端點（預設：https://api.minimax.chat/v1）
  LLM_MODEL           LLM 模型（預設：MiniMax-Text-01）

範例：
  node main.js --input examples/sample-course.json --output output.pptx
  node main.js --input examples/sample-course.json --theme creative-gradient --dry-run
  MINIMAX_API_KEY=xxx node main.js --input examples/sample-course.json --output output.pptx
`);
}

// 列出設計系統
function showThemes() {
  const systems = listDesignSystems();
  console.log('\n可用設計系統：\n');
  systems.forEach(s => {
    console.log(`  ${s.id.padEnd(25)} ${s.name}`);
    console.log(`  ${''.padStart(25)} ${s.description}`);
    console.log(`  ${''.padStart(25)} 標籤: ${s.tags.join(', ')}\n`);
  });
}

// 列出版面
function showLayouts() {
  const layouts = listLayouts();
  console.log('\n可用版面：\n');
  layouts.forEach(l => {
    console.log(`  ${l.id.padEnd(30)} ${l.name}`);
    console.log(`  ${''.padStart(30)} ${l.description}\n`);
  });
}

// 智慧模式主程式
async function runSmartMode(opts) {
  console.log(`\n🧠 AdaptivePPT - AI 智慧簡報生成`);
  console.log(`   模式：Smart Analyze（直接分析原始內容）`);
  console.log(`   主題：${opts.theme || '自動選擇'}`);

  try {
    // 使用 Smart Analyzer 分析
    console.log('\n🔍 分析內容結構...');
    const decision = await smartAnalyze(
      opts.smartContent,
      {
        apiKey: MINIMAX_API_KEY,
        theme: opts.theme,
        maxSlides: 15
      }
    );

    console.log(`   設計系統：${decision.theme}`);
    console.log(`   投影片數量：${decision.slides.length}`);
    console.log(`   決策理由：${decision.reason || '無'}`);

    // 顯示版面配置
    console.log('\n📑 版面配置：');
    decision.slides.forEach((slide, i) => {
      const title = slide.content?.title || slide.content?.label || slide.content?.mainText || '';
      const shortTitle = title.length > 40 ? title.slice(0, 40) + '...' : title;
      console.log(`   ${i + 1}. [${slide.layout}] ${shortTitle}`);
    });

    // 如果是 dry-run 或 analyze-only
    if (opts.dryRun || opts.analyzeOnly) {
      console.log('\n✅ 分析完成（dry-run 模式，不生成 PPT）');
      if (opts.dryRun) {
        console.log('\n完整決策：');
        console.log(JSON.stringify(decision, null, 2));
      }
      process.exit(0);
    }

    // 生成 PPT
    console.log('\n🎨 生成 PPT...');
    const outputPath = path.resolve(opts.outputFile);
    const result = await generateFromDecision(
      decision,
      outputPath,
      { 
        title: decision.title || 'AI 生成簡報',
        author: 'AdaptivePPT Smart'
      }
    );

    console.log(`\n✅ PPT 生成完成！`);
    console.log(`   輸出：${result.outputPath}`);
    console.log(`   投影片：${result.slideCount} 頁`);
    console.log(`   主題：${result.theme}`);

    // 自動開啟 PPT（WSL/Windows）
    try {
      const openCmd = process.platform === 'win32' ? 'start' : 'open';
      require('child_process').execFileSync(openCmd, [result.outputPath], { stdio: 'ignore' });
      console.log(`   已自動開啟預覽`);
    } catch (e) {
      // 忽略開啟失敗
    }
  } catch (e) {
    console.error(`\n❌ 生成失敗：${e.message}`);
    console.error(e.stack);
    process.exit(1);
  }
}

// 解析引數
function parseArgs(args) {
  const result = {
    smartContent: null,
    inputFile: null,
    outputFile: 'output.pptx',
    theme: null,
    dryRun: false,
    analyzeOnly: false,
    useLLM: true
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--smart' && args[i + 1]) {
      result.smartContent = args[++i];
    } else if (arg === '--input' && args[i + 1]) {
      result.inputFile = args[++i];
    } else if (arg === '--output' && args[i + 1]) {
      result.outputFile = args[++i];
    } else if (arg === '--theme' && args[i + 1]) {
      result.theme = args[++i];
    } else if (arg === '--dry-run') {
      result.dryRun = true;
    } else if (arg === '--analyze-only') {
      result.analyzeOnly = true;
    } else if (arg === '--no-llm') {
      result.useLLM = false;
    } else if (arg === '--list-themes') {
      showThemes();
      process.exit(0);
    } else if (arg === '--list-layouts') {
      showLayouts();
      process.exit(0);
    } else if (arg === '--help' || arg === '-h') {
      showHelp();
      process.exit(0);
    }
  }

  return result;
}

// 主程式
async function main() {
  const opts = parseArgs(args);

  // 檢查 API key（smart 模式使用 Ollama 不需要 key）
  if (opts.smartContent && !MINIMAX_API_KEY) {
    console.log('\n[提示] 未設定 MINIMAX_API_KEY，將使用 Ollama 本地模型（qwen2.5:14b）');
  }

  if (!opts.smartContent && !opts.inputFile) {
    showHelp();
    process.exit(opts.inputFile === undefined ? 0 : 1);
  }

  // 如果有 smartContent，使用智慧模式
  if (opts.smartContent) {
    await runSmartMode(opts);
    return;
  }

  // 一般的 inputFile 模式...
  if (!MINIMAX_API_KEY) {
    console.log('\n[提示] 未設定 MINIMAX_API_KEY，使用關鍵字推斷模式（快速但較粗略）');
    console.log('[提示] 如要啟用 LLM 分析，請設定環境變數：export MINIMAX_API_KEY=***\n');
    opts.useLLM = false;
  }

  // 檢查輸入檔案
  const inputPath = path.resolve(opts.inputFile);
  if (!fs.existsSync(inputPath)) {
    console.error(`錯誤：輸入檔案不存在：${inputPath}`);
    process.exit(1);
  }

  // 讀取輸入檔案
  let input;
  try {
    const content = fs.readFileSync(inputPath, 'utf8');
    input = JSON.parse(content);
  } catch (e) {
    console.error(`錯誤：無法讀取輸入檔案：${e.message}`);
    process.exit(1);
  }

  console.log(`\n📊 AdaptivePPT - AI 自適應 PPT 生成系統`);
  console.log(`   輸入：${inputPath}`);
  console.log(`   標題：${input.title || '無標題'}`);
  console.log(`   分析模式：${opts.useLLM ? 'LLM 語義分析' : '關鍵字推斷'}`);

  // 分析內容
  console.log('\n🔍 分析內容結構...');
  const decision = await analyzeContent(input, { useLLM: opts.useLLM });
  
  console.log(`   設計系統：${decision.theme}`);
  console.log(`   投影片數量：${decision.slides.length}`);

  // 顯示版面配置
  console.log('\n📑 版面配置：');
  decision.slides.forEach((slide, i) => {
    const title = slide.content.title || slide.content.label || slide.content.mainText || '';
    console.log(`   ${i + 1}. [${slide.layout}] ${title}`);
  });

  // 如果有理由，顯示
  if (decision.reason) {
    console.log(`\n💡 設計決策理由：${decision.reason}`);
  }

  // 如果是 dry-run 或 analyze-only
  if (opts.dryRun || opts.analyzeOnly) {
    console.log('\n✅ 分析完成（dry-run 模式，不生成 PPT）');
    if (opts.dryRun) {
      console.log('\n完整決策：');
      console.log(JSON.stringify(decision, null, 2));
    }
    process.exit(0);
  }

  // 如果有指定 theme，覆寫
  if (opts.theme) {
    decision.theme = opts.theme;
  }

  // 生成 PPT
  console.log('\n🎨 生成 PPT...');

  try {
    const outputPath = path.resolve(opts.outputFile);
    const result = await generateFromDecision(
      decision,
      outputPath,
      { title: input.title, author: 'AdaptivePPT' }
    );

    console.log(`\n✅ PPT 生成完成！`);
    console.log(`   輸出：${result.outputPath}`);
    console.log(`   投影片：${result.slideCount} 頁`);
    console.log(`   主題：${result.theme}`);

    // 自動開啟 PPT（WSL/Windows）
    try {
      const openCmd = process.platform === 'win32' ? 'start' : 'open';
      require('child_process').execFileSync(openCmd, [result.outputPath], { stdio: 'ignore' });
      console.log(`   已自動開啟預覽`);
    } catch (e) {
      // 忽略開啟失敗
    }
  } catch (e) {
    console.error(`\n❌ 生成失敗：${e.message}`);
    console.error(e.stack);
    process.exit(1);
  }
}

main().catch(e => {
  console.error('未預期錯誤：', e);
  process.exit(1);
});
