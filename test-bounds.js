/**
 * 邊界測試腳本 - 驗證所有版面不會超出投影片邊界
 */

const PptxGenJS = require('pptxgenjs');
const { loadDesignSystem } = require('./design-systems');
const { getLayout } = require('./layouts');

// 標準投影片尺寸
const SLIDE_W = 13.33;
const SLIDE_H = 7.5;
const MARGIN = 0.4;

// 測試案例
const testCases = [
  {
    name: 'Hero Title - 短標題',
    layout: 'hero-title',
    content: { title: '測試標題', subtitle: '副標題' }
  },
  {
    name: 'Hero Title - 長標題',
    layout: 'hero-title',
    content: { title: '這是一個非常非常非常非常非常長的測試標題', subtitle: '這也是一個很長的副標題用來測試文字是否會超出邊界' }
  },
  {
    name: 'Features Grid - 3 項目',
    layout: 'features-grid',
    content: {
      title: '功能特色',
      items: [
        { title: '功能一', desc: '這是功能一的描述' },
        { title: '功能二', desc: '這是功能二的描述' },
        { title: '功能三', desc: '這是功能三的描述' }
      ]
    }
  },
  {
    name: 'Features Grid - 6 項目',
    layout: 'features-grid',
    content: {
      title: '功能特色',
      items: [
        { title: '功能一', desc: '這是功能一的描述' },
        { title: '功能二', desc: '這是功能二的描述' },
        { title: '功能三', desc: '這是功能三的描述' },
        { title: '功能四', desc: '這是功能四的描述' },
        { title: '功能五', desc: '這是功能五的描述' },
        { title: '功能六', desc: '這是功能六的描述' }
      ]
    }
  },
  {
    name: 'Features Grid - 12 項目（高密度）',
    layout: 'features-grid',
    content: {
      title: '功能特色',
      items: Array.from({ length: 12 }, (_, i) => ({
        title: `功能項目 ${i + 1}`,
        desc: `這是第 ${i + 1} 個功能的描述內容，用來測試高密度佈局`
      }))
    }
  },
  {
    name: 'Timeline Steps - 5 步驟',
    layout: 'timeline-steps',
    content: {
      title: '工作流程',
      steps: [
        { title: '步驟一', desc: '描述文字' },
        { title: '步驟二', desc: '描述文字' },
        { title: '步驟三', desc: '描述文字' },
        { title: '步驟四', desc: '描述文字' },
        { title: '步驟五', desc: '描述文字' }
      ]
    }
  },
  {
    name: 'Stat Cards - 4 統計',
    layout: 'stat-cards',
    content: {
      title: '數據統計',
      stats: [
        { value: '1,234', label: '用戶總數' },
        { value: '567', label: '活躍用戶' },
        { value: '89%', label: '增長率' },
        { value: '42', label: '新功能數' }
      ]
    }
  },
  {
    name: 'Stat Cards - 9 統計（高密度）',
    layout: 'stat-cards',
    content: {
      title: '數據統計',
      stats: Array.from({ length: 9 }, (_, i) => ({
        value: String(Math.floor(Math.random() * 1000)),
        label: `指標 ${i + 1}`
      }))
    }
  },
  {
    name: 'Definition - 6 定義',
    layout: 'definition',
    content: {
      title: '名詞解釋',
      items: [
        { term: '術語一', definition: '這是術語一的定義說明' },
        { term: '術語二', definition: '這是術語二的定義說明' },
        { term: '術語三', definition: '這是術語三的定義說明' },
        { term: '術語四', definition: '這是術語四的定義說明' },
        { term: '術語五', definition: '這是術語五的定義說明' },
        { term: '術語六', definition: '這是術語六的定義說明' }
      ]
    }
  }
];

/**
 * 檢查元素是否超出邊界
 */
function checkBounds(element, index) {
  const issues = [];
  
  if (element.x < 0) {
    issues.push(`[${index}] X=${element.x} < 0 (超出左邊界)`);
  }
  if (element.y < 0) {
    issues.push(`[${index}] Y=${element.y} < 0 (超出上邊界)`);
  }
  if (element.x + element.w > SLIDE_W + 0.1) {
    issues.push(`[${index}] X+W=${element.x + element.w} > ${SLIDE_W} (超出右邊界)`);
  }
  if (element.y + element.h > SLIDE_H + 0.1) {
    issues.push(`[${index}] Y+H=${element.y + element.h} > ${SLIDE_H} (超出下邊界)`);
  }
  
  return issues;
}

/**
 * 執行單一測試
 */
function runTest(testCase) {
  const pres = new PptxGenJS();
  const slide = pres.addSlide();
  const designSystem = loadDesignSystem('midnight-executive');
  const LayoutClass = getLayout(testCase.layout);
  const layout = new LayoutClass(pres, slide, designSystem);

  layout.render(testCase.content);

  // 收集所有元素
  const elements = [];
  
  // 檢查 slide 上的形狀
  if (slide._pres) {
    // 從 slide 實例取得元素（pptxgenjs 的內部結構）
    const slideData = slide._slide;
    if (slideData && slideData.shapes) {
      slideData.shapes.forEach((shape, i) => {
        if (shape.x !== undefined && shape.y !== undefined) {
          elements.push({
            type: 'shape',
            x: shape.x,
            y: shape.y,
            w: shape.w || 0,
            h: shape.h || 0
          });
        }
      });
    }
  }

  // 檢查所有問題
  const allIssues = [];
  elements.forEach((el, i) => {
    const issues = checkBounds(el, i);
    allIssues.push(...issues);
  });

  return {
    name: testCase.name,
    layout: testCase.layout,
    elementCount: elements.length,
    issues: allIssues,
    passed: allIssues.length === 0
  };
}

/**
 * 主程式
 */
async function main() {
  console.log('╔══════════════════════════════════════════════════════════╗');
  console.log('║     AdaptivePPT 邊界測試 - 驗證版面不出界                 ║');
  console.log('╚══════════════════════════════════════════════════════════╝\n');

  const results = [];
  
  for (const testCase of testCases) {
    const result = runTest(testCase);
    results.push(result);
    
    const status = result.passed ? '✅ PASS' : '❌ FAIL';
    console.log(`${status} | ${testCase.name}`);
    if (!result.passed) {
      result.issues.forEach(issue => console.log(`       └─ ${issue}`));
    }
  }

  console.log('\n══════════════════════════════════════════════════════════');
  
  const passedCount = results.filter(r => r.passed).length;
  console.log(`\n測試結果: ${passedCount}/${results.length} 通過`);
  
  if (passedCount < results.length) {
    console.log('\n⚠️  以下測試未通過，需修正版面：');
    results.filter(r => !r.passed).forEach(r => {
      console.log(`  - ${r.name}`);
    });
    process.exit(1);
  } else {
    console.log('\n✅ 所有版面邊界測試通過！');
    process.exit(0);
  }
}

main().catch(console.error);
