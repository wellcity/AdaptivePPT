/**
 * Icon System - 將 react-icons 轉換為 PNG base64
 * 
 * 用於在 PPT 中顯示 icon
 */

const React = require('react');
const ReactDOMServer = require('react-dom/server');
const sharp = require('sharp');

// icon 名稱對應到 react-icons 的映射
const ICON_MAP = {
  // 通用圖示
  'check': 'FaCheck',
  'check-circle': 'FaCheckCircle',
  'times': 'FaTimes',
  'times-circle': 'FaTimesCircle',
  'arrow-right': 'FaArrowRight',
  'arrow-left': 'FaArrowLeft',
  'arrow-up': 'FaArrowUp',
  'arrow-down': 'FaArrowDown',
  'plus': 'FaPlus',
  'minus': 'FaMinus',
  'star': 'FaStar',
  'heart': 'FaHeart',
  'cog': 'FaCog',
  'cogs': 'FaCogs',
  'wrench': 'FaWrench',
  'shield': 'FaShieldAlt',
  'shield-alt': 'FaShieldAlt',
  'lock': 'FaLock',
  'unlock': 'FaUnlock',
  'key': 'FaKey',
  'globe': 'FaGlobe',
  'cloud': 'FaCloud',
  'cloud-upload': 'FaCloudUploadAlt',
  'cloud-download': 'FaCloudDownloadAlt',
  'server': 'FaServer',
  'database': 'FaDatabase',
  'hdd': 'FaHdd',
  'desktop': 'FaDesktop',
  'laptop': 'FaLaptop',
  'mobile': 'FaMobileAlt',
  'tablet': 'FaTabletAlt',
  'code': 'FaCode',
  'terminal': 'FaTerminal',
  'terminal-square': 'FaTerminal',
  'bug': 'FaBug',
  'code-branch': 'FaCodeBranch',
  'git': 'FaGitAlt',
  'github': 'FaGithub',
  'gitlab': 'FaGitlab',
  'docker': 'FaDocker',
  'aws': 'FaAws',
  
  // 商務圖示
  'briefcase': 'FaBriefcase',
  'chart-line': 'FaChartLine',
  'chart-bar': 'FaChartBar',
  'chart-pie': 'FaChartPie',
  'pie-chart': 'FaChartPie',
  'dollar': 'FaDollarSign',
  'usd': 'FaDollarSign',
  'euro': 'FaEuroSign',
  'yen': 'FaYenSign',
  'money': 'FaMoneyBill',
  'coins': 'FaCoins',
  'handshake': 'FaHandshake',
  'building': 'FaBuilding',
  'building-alt': 'FaBuilding',
  'city': 'FaCity',
  'store': 'FaStore',
  'shopping-cart': 'FaShoppingCart',
  'shopping-bag': 'FaShoppingBag',
  'tag': 'FaTag',
  'tags': 'FaTags',
  'clipboard': 'FaClipboard',
  'clipboard-check': 'FaClipboardCheck',
  'tasks': 'FaTasks',
  'list': 'FaList',
  'list-alt': 'FaListAlt',
  
  // 人物圖示
  'user': 'FaUser',
  'users': 'FaUsers',
  'user-circle': 'FaUserCircle',
  'user-plus': 'FaUserPlus',
  'user-check': 'FaUserCheck',
  'user-clock': 'FaUserClock',
  'user-cog': 'FaUserCog',
  'id-card': 'FaIdCard',
  'id-badge': 'FaIdBadge',
  'address-card': 'FaAddressCard',
  'portrait': 'FaPortrait',
  'male': 'FaMale',
  'female': 'FaFemale',
  'restroom': 'FaRestroom',
  
  // 通訊圖示
  'envelope': 'FaEnvelope',
  'envelope-open': 'FaEnvelopeOpen',
  'paper-plane': 'FaPaperPlane',
  'comment': 'FaComment',
  'comments': 'FaComments',
  'comment-dots': 'FaCommentDots',
  'phone': 'FaPhone',
  'phone-square': 'FaPhoneSquare',
  'fax': 'FaFax',
  
  // 技術圖示
  'brain': 'FaBrain',
  'network': 'FaNetwork',
  'wifi': 'FaWifi',
  'bluetooth': 'FaBluetooth',
  'bluetooth-b': 'FaBluetoothB',
  'rss': 'FaRss',
  'rss-square': 'FaRssSquare',
  'feed': 'FaRss',
  'signal': 'FaSignal',
  'plug': 'FaPlug',
  'socket': 'FaPlug',
  'microchip': 'FaMicrochip',
  'cpu': 'FaMicrochip',
  'memory': 'FaMemory',
  'rocket': 'FaRocket',
  'satellite': 'FaSatellite',
  'satellite-dish': 'FaSatelliteDish',
  'broadcast-tower': 'FaBroadcastTower',
  
  // AI / 機器學習圖示
  'robot': 'FaRobot',
  'bot': 'FaRobot',
  'automaton': 'FaRobot',
  'brain': 'FaBrain',
  'lightbulb': 'FaLightbulb',
  'magic': 'FaMagic',
  'wand': 'FaMagic',
  'spell': 'FaSpell',
  'search': 'FaSearch',
  'search-plus': 'FaSearchPlus',
  'search-minus': 'FaSearchMinus',
  ' binoculars': 'FaBinoculars',
  'eye': 'FaEye',
  'eye-slash': 'FaEyeSlash',
  
  // 媒體圖示
  'image': 'FaImage',
  'images': 'FaImages',
  'photo': 'FaImage',
  'picture': 'FaPicture',
  'camera': 'FaCamera',
  'video': 'FaVideo',
  'video-square': 'FaVideo',
  'film': 'FaFilm',
  'music': 'FaMusic',
  'headphones': 'FaHeadphones',
  'microphone': 'FaMicrophone',
  'volume': 'FaVolumeUp',
  'volume-up': 'FaVolumeUp',
  'play': 'FaPlay',
  'pause': 'FaPause',
  'stop': 'FaStop',
  'forward': 'FaForward',
  'backward': 'FaBackward',
  
  // 檔案圖示
  'file': 'FaFile',
  'file-alt': 'FaFileAlt',
  'file-code': 'FaFileCode',
  'file-pdf': 'FaFilePdf',
  'file-word': 'FaFileWord',
  'file-excel': 'FaFileExcel',
  'file-powerpoint': 'FaFilePowerpoint',
  'file-csv': 'FaFileCsv',
  'file-archive': 'FaFileArchive',
  'folder': 'FaFolder',
  'folder-open': 'FaFolderOpen',
  'folder-plus': 'FaFolderPlus',
  
  // 狀態圖示
  'check': 'FaCheck',
  'check-circle': 'FaCheckCircle',
  'check-square': 'FaCheckSquare',
  'exclamation': 'FaExclamation',
  'exclamation-circle': 'FaExclamationCircle',
  'exclamation-triangle': 'FaExclamationTriangle',
  'info': 'FaInfo',
  'info-circle': 'FaInfoCircle',
  'question': 'FaQuestion',
  'question-circle': 'FaQuestionCircle',
  'alert': 'FaExclamationCircle',
  'warning': 'FaExclamationTriangle',
  'error': 'FaTimesCircle',
  'success': 'FaCheckCircle',
  'off': 'FaPowerOff',
  'power': 'FaPowerOff',
  'sync': 'FaSync',
  'sync-alt': 'FaSync',
  'refresh': 'FaSync',
  'spinner': 'FaSpinner',
  'circle-notch': 'FaCircleNotch',
  
  // 時間圖示
  'clock': 'FaClock',
  'clock-regular': 'FaClock',
  'calendar': 'FaCalendar',
  'calendar-alt': 'FaCalendarAlt',
  'calendar-check': 'FaCalendarCheck',
  'calendar-plus': 'FaCalendarPlus',
  'calendar-minus': 'FaCalendarMinus',
  'stopwatch': 'FaStopwatch',
  'hourglass': 'FaHourglass',
  'hourglass-half': 'FaHourglassHalf',
  'history': 'FaHistory',
  
  // 地點圖示
  'map': 'FaMap',
  'map-marker': 'FaMapMarker',
  'map-pin': 'FaMapPin',
  'map-signs': 'FaMapSigns',
  'compass': 'FaCompass',
  'location': 'FaLocationArrow',
  'crosshairs': 'FaCrosshairs',
  
  // 其他
  'book': 'FaBook',
  'book-open': 'FaBookOpen',
  'bookmark': 'FaBookmark',
  'bookmark-alt': 'FaBookmarkAlt',
  'graduation-cap': 'FaGraduationCap',
  'school': 'FaGraduationCap',
  'university': 'FaUniversity',
  'certificate': 'FaCertificate',
  'award': 'FaAward',
  'trophy': 'FaTrophy',
  'medal': 'FaMedal',
  'star': 'FaStar',
  'fire': 'FaFire',
  'flame': 'FaFire',
  'bolt': 'FaBolt',
  'lightning': 'FaBolt',
  'umbrella': 'FaUmbrella',
  'sun': 'FaSun',
  'moon': 'FaMoon',
  'cloud-sun': 'FaCloudSun',
  'snowflake': 'FaSnowflake',
  'leaf': 'FaLeaf',
  'tree': 'FaTree',
  'paw': 'FaPaw',
  'dumbbell': 'FaDumbbell',
  'football': 'FaFootballBall',
  'basketball': 'FaBasketballBall',
  'bicycle': 'FaBicycle',
  'car': 'FaCar',
  'truck': 'FaTruck',
  'plane': 'FaPlane',
  'ship': 'FaShip',
  'paperclip': 'FaPaperclip',
  'link': 'FaLink',
  'external-link': 'FaExternalLinkAlt',
  'unlink': 'FaUnlink',
  'cut': 'FaCut',
  'copy': 'FaCopy',
  'paste': 'FaPaste',
  'save': 'FaSave',
  'download': 'FaDownload',
  'upload': 'FaUpload',
  'share': 'FaShare',
  'share-alt': 'FaShareAlt',
  'share-square': 'FaShareSquare',
  'print': 'FaPrint',
  'edit': 'FaEdit',
  'pen': 'FaPen',
  'pencil': 'FaPencilAlt',
  'eraser': 'FaEraser',
  'highlighter': 'FaHighlighter',
  'align-left': 'FaAlignLeft',
  'align-center': 'FaAlignCenter',
  'align-right': 'FaAlignRight',
  'align-justify': 'FaAlignJustify',
  'bold': 'FaBold',
  'italic': 'FaItalic',
  'underline': 'FaUnderline',
  'strikethrough': 'FaStrikethrough',
};

/**
 * 將 icon 名稱轉換為 PNG base64
 * 
 * @param {string} iconName - icon 名稱（如 'rocket', 'FaRocket'）
 * @param {string} color - 顏色（如 '#0078D4' 或 '0078D4'）
 * @param {number} size - 圖示大小（像素）
 * @returns {string} PNG base64 字串
 */
async function iconToPng(iconName, color = '#FFFFFF', size = 256) {
  // 取得 react-icons 的元件
  const iconComponent = resolveIcon(iconName);
  
  if (!iconComponent) {
    console.warn(`[IconSystem] Unknown icon: ${iconName}, returning placeholder`);
    return createPlaceholderPng(color, size);
  }

  // 確保 color 格式正確
  const normalizedColor = color.startsWith('#') ? color : `#${color}`;

  try {
    const svg = ReactDOMServer.renderToStaticMarkup(
      React.createElement(iconComponent, { color: normalizedColor, size: String(size) })
    );

    const buf = await sharp(Buffer.from(svg)).png().toBuffer();
    return `image/png;base64,${buf.toString('base64')}`;
  } catch (e) {
    console.error(`[IconSystem] Failed to render icon ${iconName}:`, e.message);
    return createPlaceholderPng(color, size);
  }
}

/**
 * 載入所有 icons（從子目錄，解決 react-icons ESM 問題）
 */
const path = require('path');

let _iconsCache = null;
function loadAllIcons() {
  if (_iconsCache) return _iconsCache;
  
  try {
    const baseDir = path.join(__dirname, '..', 'node_modules', 'react-icons');
    const faIcons = require(path.join(baseDir, 'fa', 'index.js'));
    const fiIcons = require(path.join(baseDir, 'fi', 'index.js'));
    const giIcons = require(path.join(baseDir, 'gi', 'index.js'));
    const icons = { ...faIcons, ...fiIcons, ...giIcons };
    _iconsCache = icons;
    return icons;
  } catch (e) {
    console.error('[IconSystem] Failed to load icons:', e.message);
    return {};
  }
}

/**
 * 解析 icon 名稱為 react-icons 元件
 */
function resolveIcon(iconName) {
  try {
    const icons = loadAllIcons();
    
    // 已經是完整名稱（Fa*, Fi*, Gi* 等）
    if (iconName.startsWith('Fa') || iconName.startsWith('Fi') || iconName.startsWith('Gi')) {
      return icons[iconName] || null;
    }

    // 查表
    const mappedName = ICON_MAP[iconName.toLowerCase()];
    if (mappedName && icons[mappedName]) {
      return icons[mappedName];
    }

    // 嘗試自動加上 Fa 前綴
    const withPrefix = 'Fa' + iconName.charAt(0).toUpperCase() + iconName.slice(1);
    if (icons[withPrefix]) {
      return icons[withPrefix];
    }

    return null;
  } catch (e) {
    return null;
  }
}

/**
 * 建立一個簡單的佔位圖
 */
async function createPlaceholderPng(color = '#CCCCCC', size = 256) {
  const normalizedColor = color.startsWith('#') ? color : `#${color}`;
  
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <rect width="${size}" height="${size}" fill="${normalizedColor}" opacity="0.3"/>
    <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="${normalizedColor}" font-size="${size / 3}">?</text>
  </svg>`;

  const buf = await sharp(Buffer.from(svg)).png().toBuffer();
  return `image/png;base64,${buf.toString('base64')}`;
}

/**
 * 批次轉換多個 icon
 */
async function iconsToPngBatch(icons, color = '#FFFFFF', size = 256) {
  const results = {};
  
  for (const [key, name] of Object.entries(icons)) {
    results[key] = await iconToPng(name, color, size);
  }
  
  return results;
}

/**
 * 取得可用 icon 的清單（用於查詢）
 */
function listAvailableIcons() {
  const icons = loadAllIcons();
  const faIcons = Object.keys(icons).filter(k => k.startsWith('Fa'));
  return {
    total: faIcons.length,
    sample: faIcons.slice(0, 20),
    note: '使用 ICON_MAP 中的名稱或直接使用 Fa* 名稱'
  };
}

module.exports = {
  iconToPng,
  iconsToPngBatch,
  createPlaceholderPng,
  resolveIcon,
  listAvailableIcons,
  ICON_MAP
};
