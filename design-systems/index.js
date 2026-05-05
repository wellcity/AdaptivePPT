// 設計系統清單
// 所有設計系統都放在同一目錄下，命名格式：{id}.json

const fs = require('fs');
const path = require('path');

const DESIGN_SYSTEMS_DIR = path.join(__dirname, '..', 'design-systems');

function listDesignSystems() {
  const files = fs.readdirSync(DESIGN_SYSTEMS_DIR).filter(f => f.endsWith('.json'));
  return files.map(f => {
    const data = JSON.parse(fs.readFileSync(path.join(DESIGN_SYSTEMS_DIR, f), 'utf8'));
    return {
      id: data.id,
      name: data.name,
      description: data.description,
      tags: data.tags
    };
  });
}

function loadDesignSystem(id) {
  const filePath = path.join(DESIGN_SYSTEMS_DIR, `${id}.json`);
  if (!fs.existsSync(filePath)) {
    throw new Error(`Design system '${id}' not found. Available: ${getDesignSystemIds().join(', ')}`);
  }
  const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
  return {
    ...data,
    _dir: path.dirname(filePath)  // 附加目錄路徑，供背景圖等相對路徑解析使用
  };
}

function getDesignSystemIds() {
  const files = fs.readdirSync(DESIGN_SYSTEMS_DIR).filter(f => f.endsWith('.json'));
  return files.map(f => f.replace('.json', ''));
}

module.exports = {
  listDesignSystems,
  loadDesignSystem,
  getDesignSystemIds
};
