/**
 * 豐富版面測試 - 驗證減少空白、填滿空間的效果
 */

const { PPTGenerator } = require('./engines/ppt-generator');
const path = require('path');

async function main() {
  console.log('正在生成豐富版面測試 PPT...\n');

  const generator = new PPTGenerator({ title: 'AdaptivePPT 豐富版面測試' });
  generator.init('technical-dark');

  // 測試 1: Hero 標題頁
  generator.addSlide('hero-title', {
    title: '人工智慧產品開發',
    subtitle: '從概念到實現的完整流程指南'
  });

  // 測試 2: 功能網格 - 6 個功能（動態填滿）
  generator.addSlide('features-grid', {
    title: '核心功能特色',
    subtitle: '全方位的 AI 產品開發工具',
    items: [
      { title: '智慧問答系統', desc: '基於自然語言處理的智能對話引擎' },
      { title: '文件自動生成', desc: '一鍵生成專業文件與報告' },
      { title: '數據分析儀表板', desc: '即時視覺化關鍵業務指標' },
      { title: '流程自動化', desc: '減少重複性工作，提升效率' },
      { title: '多平台整合', desc: '無縫對接現有系統與工具' },
      { title: '安全權限管理', desc: '企業級的安全與權限控制' }
    ]
  });

  // 測試 3: 統計卡片 - 4 個數據
  generator.addSlide('stat-cards', {
    title: '關鍵績效指標',
    stats: [
      { value: '98.5%', label: '系統可用率', trend: '+2.3%' },
      { value: '2.3M', label: '處理請求數', trend: '+15%' },
      { value: '<50ms', label: '平均響應時間', trend: '-30%' },
      { value: '99.9%', label: '數據準確率', trend: '+0.1%' }
    ]
  });

  // 測試 4: 時間軸 - 5 步驟
  generator.addSlide('timeline-steps', {
    title: '產品開發流程',
    steps: [
      { title: '需求分析', desc: '收集並分析業務需求' },
      { title: '系統設計', desc: '規劃系統架構與介面' },
      { title: '開發迭代', desc: '敏捷開發與持續整合' },
      { title: '測試部署', desc: '自動化測試與部署上線' },
      { title: '監控優化', desc: '效能監控與持續優化' }
    ]
  });

  // 測試 5: 定義解釋 - 6 個術語
  generator.addSlide('definition', {
    title: '名詞解釋',
    items: [
      { term: '人工智慧 (AI)', definition: '模擬人類智慧的技術，讓機器能夠學習、推理和決策' },
      { term: '機器學習 (ML)', definition: 'AI 的子領域，透過資料訓練模型進行預測或分類' },
      { term: '深度學習 (DL)', definition: '使用神經網路進行複雜模式識別的機器學習方法' },
      { term: '自然語言處理 (NLP)', definition: '讓電腦理解、詮釋和生成人類語言的技術' },
      { term: '電腦視覺 (CV)', definition: '讓機器能夠理解和分析影像內容的 AI 技術' },
      { term: '生成式 AI', definition: '能夠自動創造新內容的 AI 模型，如文字、圖像、音樂' }
    ]
  });

  // 測試 6: 高密度功能網格 - 12 個項目
  generator.addSlide('features-grid', {
    title: '完整功能列表',
    items: Array.from({ length: 12 }, (_, i) => ({
      title: `功能模組 ${i + 1}`,
      desc: `第 ${i + 1} 個功能模組的詳細說明描述`
    }))
  });

  // 儲存
  const outputPath = path.join(__dirname, 'test-rich-layouts.pptx');
  await generator.save(outputPath);

  console.log(`✅ PPT 生成完成！`);
  console.log(`📄 檔案: ${outputPath}`);
  console.log(`📊 共 ${generator.getSlideCount()} 頁`);
  console.log(`🎨 主題: technical-dark`);

  // 嘗試開啟
  try {
    const { exec } = require('child_process');
    if (process.platform === 'win32') {
      exec(`start "" "${outputPath}"`);
    } else if (process.platform === 'darwin') {
      exec(`open "${outputPath}"`);
    }
  } catch (e) {
    // 忽略
  }
}

main().catch(console.error);
