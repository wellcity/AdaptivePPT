#!/usr/bin/env node

/**
 * Hermes CLI Bridge for AdaptivePPT
 * 
 * 這個程式作為 Hermes Agent 和 AdaptivePPT 之間的橋接
 * 接收 JSON 輸入，生成 PPT，回傳結果
 * 
 * 使用方式：
 *   node hermes-cli.js --input '{"title":"測試","sections":[...]}'
 *   node hermes-cli.js --input-file /path/to/input.json
 */

const fs = require('fs');
const path = require('path');

// 根據環境變數或預設路徑
const ADAPTIVEPPT_DIR = process.env.ADAPTIVEPPT_DIR || path.join(__dirname, '..');

async function main() {
  const args = process.argv.slice(2);
  
  let inputData = null;
  let outputPath = null;
  let dryRun = false;
  let useLLM = true;

  // 解析引數
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--input' && args[i + 1]) {
      try {
        inputData = JSON.parse(args[++i]);
      } catch (e) {
        console.error('Error: Invalid JSON in --input');
        process.exit(1);
      }
    } else if (args[i] === '--input-file' && args[i + 1]) {
      try {
        const content = fs.readFileSync(args[++i], 'utf8');
        inputData = JSON.parse(content);
      } catch (e) {
        console.error(`Error: Cannot read input file: ${e.message}`);
        process.exit(1);
      }
    } else if (args[i] === '--output' && args[i + 1]) {
      outputPath = args[++i];
    } else if (args[i] === '--dry-run') {
      dryRun = true;
    } else if (args[i] === '--no-llm') {
      useLLM = false;
    } else if (args[i] === '--help' || args[i] === '-h') {
      console.log(`
AdaptivePPT Hermes CLI Bridge
============================

Usage:
  node hermes-cli.js --input '{"title":"...","sections":[...]}'
  node hermes-cli.js --input-file /path/to/input.json --output /path/to/output.pptx

Options:
  --input <json>     Input JSON data
  --input-file <path> Input JSON file path
  --output <path>    Output PPTX file path
  --dry-run          Only analyze, do not generate
  --no-llm           Use keyword inference instead of LLM
  --help             Show this help
`);
      process.exit(0);
    }
  }

  if (!inputData) {
    console.error('Error: No input data provided. Use --input or --input-file');
    process.exit(1);
  }

  // 動態載入 AdaptivePPT modules
  const { analyzeContent } = require(path.join(ADAPTIVEPPT_DIR, 'engines', 'content-analyzer'));
  const { generateFromDecision } = require(path.join(ADAPTIVEPPT_DIR, 'engines', 'ppt-generator'));

  try {
    // 分析內容
    const decision = await analyzeContent(inputData, { useLLM });

    // Dry run 模式
    if (dryRun) {
      const result = {
        success: true,
        dry_run: true,
        theme: decision.theme,
        slide_count: decision.slides.length,
        slides: decision.slides.map((s, i) => ({
          index: i + 1,
          layout: s.layout,
          title: s.content?.title || s.content?.label || ''
        }))
      };
      console.log(JSON.stringify(result));
      return;
    }

    // 決定輸出路徑
    if (!outputPath) {
      const safeName = (inputData.title || 'presentation')
        .replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_')
        .substring(0, 30);
      outputPath = path.join('/tmp', `${safeName}_${Date.now()}.pptx`);
    }

    // 生成 PPT
    const result = await generateFromDecision(
      decision,
      outputPath,
      { title: inputData.title }
    );

    // 輸出結果（JSON 格式，供 Hermes 解析）
    console.log(JSON.stringify({
      success: true,
      output: {
        path: result.outputPath,
        slide_count: result.slideCount,
        theme: result.theme
      },
      theme: decision.theme,
      slide_count: decision.slides.length
    }));

  } catch (e) {
    console.error(JSON.stringify({
      success: false,
      error: e.message,
      stack: e.stack
    }));
    process.exit(1);
  }
}

main();
