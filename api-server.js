/**
 * AdaptivePPT HTTP API Server
 * 
 * 供自建系統呼叫的 REST API
 * 
 * 端點：
 *   POST /generate     - 生成 PPT
 *   GET  /themes      - 列出設計系統
 *   GET  /layouts     - 列出版面
 *   GET  /health      - 健康檢查
 */

const http = require('http');
const path = require('path');
const fs = require('fs');
const { analyzeContent } = require('./engines/content-analyzer');
const { generateFromDecision } = require('./engines/ppt-generator');
const { listDesignSystems } = require('./design-systems');
const { listLayouts } = require('./layouts');

// 預設設定
const PORT = process.env.PORT || 3847;
const OUTPUT_DIR = process.env.OUTPUT_DIR || path.join(__dirname, 'output');
const MAX_INPUT_SIZE = 10 * 1024 * 1024; // 10MB

// 確保輸出目錄存在
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

// MIME 類型
const MIME_TYPES = {
  '.json': 'application/json',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
};

/**
 * 解析請求體（支援 JSON 和 multipart/form-data）
 */
async function parseBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    
    req.on('data', chunk => {
      body += chunk;
      if (body.length > MAX_INPUT_SIZE) {
        reject(new Error('Request body too large'));
      }
    });
    
    req.on('end', () => {
      if (req.headers['content-type']?.includes('application/json')) {
        try {
          resolve(JSON.parse(body));
        } catch (e) {
          reject(new Error('Invalid JSON'));
        }
      } else if (req.headers['content-type']?.includes('multipart/form-data')) {
        // 簡化的 multipart 處理（只用於接收 JSON 欄位）
        try {
          const boundary = req.headers['content-type'].split('boundary=')[1];
          const parts = body.split('--' + boundary);
          const result = {};
          
          for (const part of parts) {
            if (part.includes('name="data"')) {
              const jsonMatch = part.match(/\{[\s\S]*\}/);
              if (jsonMatch) {
                Object.assign(result, JSON.parse(jsonMatch[0]));
              }
            }
          }
          resolve(result);
        } catch (e) {
          reject(new Error('Invalid multipart data'));
        }
      } else {
        reject(new Error('Unsupported content type'));
      }
    });
    
    req.on('error', reject);
  });
}

/**
 * 發送 JSON 回應
 */
function sendJSON(res, statusCode, data) {
  res.writeHead(statusCode, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data));
}

/**
 * 發送檔案下載
 */
function sendFile(res, filePath, filename) {
  const ext = path.extname(filePath).toLowerCase();
  const mimeType = MIME_TYPES[ext] || 'application/octet-stream';
  
  res.writeHead(200, {
    'Content-Type': mimeType,
    'Content-Disposition': `attachment; filename="${filename}"`,
    'Content-Length': fs.statSync(filePath).size
  });
  
  const stream = fs.createReadStream(filePath);
  stream.pipe(res);
}

/**
 * 路由處理
 */
async function handleRequest(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = url.pathname;
  const method = req.method;

  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  try {
    // GET /health
    if (pathname === '/health' && method === 'GET') {
      sendJSON(res, 200, {
        status: 'ok',
        timestamp: new Date().toISOString(),
        version: '1.0.0'
      });
      return;
    }

    // GET /themes
    if (pathname === '/themes' && method === 'GET') {
      const themes = listDesignSystems();
      sendJSON(res, 200, { themes });
      return;
    }

    // GET /layouts
    if (pathname === '/layouts' && method === 'GET') {
      const layouts = listLayouts();
      sendJSON(res, 200, { layouts });
      return;
    }

    // POST /generate
    if (pathname === '/generate' && method === 'POST') {
      const body = await parseBody(req);
      
      // 驗證輸入
      if (!body.data) {
        sendJSON(res, 400, { error: 'Missing "data" field in request body' });
        return;
      }

      const inputData = typeof body.data === 'string' ? JSON.parse(body.data) : body.data;
      const { theme, outputName, options = {} } = body;

      // 分析內容
      const decision = await analyzeContent(inputData, {
        useLLM: options.useLLM ?? true
      });

      // 如果有指定 theme
      if (theme) {
        decision.theme = theme;
      }

      // 生成輸出檔名
      const timestamp = Date.now();
      const safeName = (outputName || inputData.title || 'presentation')
        .replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_')
        .substring(0, 50);
      const outputFile = `${safeName}_${timestamp}.pptx`;
      const outputPath = path.join(OUTPUT_DIR, outputFile);

      // 生成 PPT
      const result = await generateFromDecision(
        decision,
        outputPath,
        { title: inputData.title || 'Generated Presentation' }
      );

      sendJSON(res, 200, {
        success: true,
        output: {
          filename: outputFile,
          path: result.outputPath,
          url: `/download/${outputFile}`
        },
        decision: {
          theme: result.theme,
          slideCount: result.slideCount,
          slides: decision.slides.map(s => ({
            layout: s.layout,
            title: s.content?.title || s.content?.label || ''
          }))
        }
      });
      return;
    }

    // GET /download/:filename
    if (pathname.startsWith('/download/') && method === 'GET') {
      const filename = pathname.substring('/download/'.length);
      const filePath = path.join(OUTPUT_DIR, filename);
      
      if (!fs.existsSync(filePath)) {
        sendJSON(res, 404, { error: 'File not found' });
        return;
      }

      sendFile(res, filePath, filename);
      return;
    }

    // GET /output/:filename (直接查看)
    if (pathname.startsWith('/output/') && method === 'GET') {
      const filename = pathname.substring('/output/'.length);
      const filePath = path.join(OUTPUT_DIR, filename);
      
      if (!fs.existsSync(filePath)) {
        sendJSON(res, 404, { error: 'File not found' });
        return;
      }

      sendFile(res, filePath, filename);
      return;
    }

    // 404
    sendJSON(res, 404, { error: 'Not found' });

  } catch (e) {
    console.error('[API Error]', e.message);
    sendJSON(res, 500, { error: e.message });
  }
}

/**
 * 啟動伺服器
 */
function startServer(port = PORT) {
  const server = http.createServer(handleRequest);
  
  server.listen(port, () => {
    console.log(`
╔══════════════════════════════════════════════════════╗
║          AdaptivePPT HTTP API Server                  ║
╠══════════════════════════════════════════════════════╣
║  URL: http://localhost:${String(port).padEnd(33)}║
║                                                      ║
║  Endpoints:                                         ║
║    POST /generate   - Generate PPT                  ║
║    GET  /themes    - List design systems           ║
║    GET  /layouts   - List layouts                  ║
║    GET  /health    - Health check                  ║
║    GET  /download/* - Download generated file       ║
╚══════════════════════════════════════════════════════╝
    `);
  });

  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use. Try a different port with: PORT=3848 node api-server.js`);
    } else {
      console.error('Server error:', e);
    }
    process.exit(1);
  });

  return server;
}

// 匯出模組
module.exports = { startServer };

// 如果直接執行
if (require.main === module) {
  startServer();
}
