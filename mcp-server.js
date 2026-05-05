/**
 * AdaptivePPT MCP Server
 * 
 * 這是一個 MCP (Model Context Protocol) 伺服器
 * 讓 OpenClaw/McpServerIIS 可以呼叫 AdaptivePPT
 * 
 * 啟動方式：
 *   node mcp-server.js
 *   PORT=3848 node mcp-server.js
 */

const http = require('http');
const path = require('path');
const fs = require('fs');
const { analyzeContent } = require('./engines/content-analyzer');
const { generateFromDecision } = require('./engines/ppt-generator');
const { listDesignSystems } = require('./design-systems');
const { listLayouts } = require('./layouts');

// 設定
const PORT = process.env.PORT || 3848;
const OUTPUT_DIR = process.env.OUTPUT_DIR || path.join(__dirname, 'output');

// 確保輸出目錄存在
if (!fs.existsSync(OUTPUT_DIR)) {
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
}

/**
 * MCP JSON-RPC 請求處理
 */
async function handleMCPRequest(request) {
  const { method, params, id } = request;

  try {
    let result;

    switch (method) {
      case 'initialize':
        result = {
          protocolVersion: '2024-11-05',
          capabilities: {
            tools: {},
            resources: {}
          },
          serverInfo: {
            name: 'adaptive-ppt',
            version: '1.0.0'
          }
        };
        break;

      case 'tools/list':
        result = {
          tools: [
            {
              name: 'generate_ppt',
              description: 'Generate a PowerPoint presentation with AI-adaptive design',
              inputSchema: {
                type: 'object',
                properties: {
                  input: {
                    type: 'object',
                    description: 'Structured presentation content',
                    properties: {
                      title: { type: 'string' },
                      subtitle: { type: 'string' },
                      sections: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            type: {
                              type: 'string',
                              enum: ['章節封面', '概念', '特色', '步驟', '統計', '圖表', '架構圖', '對比', '總結']
                            },
                            title: { type: 'string' },
                            subtitle: { type: 'string' },
                            content: { type: 'string' },
                            items: { type: 'array' },
                            steps: { type: 'array' },
                            stats: { type: 'array' },
                            chartType: { type: 'string' },
                            data: { type: 'object' },
                            layers: { type: 'array' },
                            headers: { type: 'array' },
                            rows: { type: 'array' },
                            bullets: { type: 'array' },
                            cta: { type: 'string' }
                          },
                          required: ['type']
                        }
                      }
                    },
                    required: ['sections']
                  },
                  theme: {
                    type: 'string',
                    enum: ['technical-dark', 'midnight-executive', 'warm-corporate', 'minimal-light', 'creative-gradient']
                  },
                  output_path: { type: 'string' },
                  dry_run: { type: 'boolean' }
                },
                required: ['input']
              }
            },
            {
              name: 'list_themes',
              description: 'List available design systems',
              inputSchema: {
                type: 'object',
                properties: {}
              }
            },
            {
              name: 'list_layouts',
              description: 'List available layout types',
              inputSchema: {
                type: 'object',
                properties: {}
              }
            }
          ]
        };
        break;

      case 'tools/call':
        const { name, arguments: toolArgs } = params;
        
        if (name === 'generate_ppt') {
          const { input, theme, output_path, dry_run } = toolArgs;
          
          // 分析內容
          const decision = await analyzeContent(input, { useLLM: false });
          
          // 指定 theme
          if (theme) {
            decision.theme = theme;
          }

          // Dry run
          if (dry_run) {
            result = {
              content: [{
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  dry_run: true,
                  theme: decision.theme,
                  slide_count: decision.slides.length,
                  slides: decision.slides.map((s, i) => ({
                    index: i + 1,
                    layout: s.layout,
                    title: s.content?.title || ''
                  }))
                }, null, 2)
              }]
            };
          } else {
            // 生成輸出路徑
            let outPath = output_path;
            if (!outPath) {
              const safeName = (input.title || 'presentation')
                .replace(/[^a-zA-Z0-9\u4e00-\u9fa5]/g, '_')
                .substring(0, 30);
              outPath = path.join(OUTPUT_DIR, `${safeName}_${Date.now()}.pptx`);
            }

            // 生成 PPT
            const genResult = await generateFromDecision(decision, outPath, {
              title: input.title
            });

            result = {
              content: [{
                type: 'text',
                text: JSON.stringify({
                  success: true,
                  output: {
                    path: genResult.outputPath,
                    slide_count: genResult.slideCount,
                    theme: genResult.theme
                  },
                  decision: {
                    theme: decision.theme,
                    slide_count: decision.slides.length
                  }
                }, null, 2)
              }]
            };
          }
        } else if (name === 'list_themes') {
          const themes = listDesignSystems();
          result = {
            content: [{
              type: 'text',
              text: JSON.stringify(themes, null, 2)
            }]
          };
        } else if (name === 'list_layouts') {
          const layouts = listLayouts();
          result = {
            content: [{
              type: 'text',
              text: JSON.stringify(layouts, null, 2)
            }]
          };
        } else {
          throw new Error(`Unknown tool: ${name}`);
        }
        break;

      default:
        throw new Error(`Unknown method: ${method}`);
    }

    // 回應
    return { jsonrpc: '2.0', id, result };

  } catch (e) {
    return {
      jsonrpc: '2.0',
      id,
      error: {
        code: -32603,
        message: e.message
      }
    };
  }
}

/**
 * HTTP 請求處理（stdio 或 HTTP 模式）
 */
function handleRequest(req, res) {
  // CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok' }));
    return;
  }

  if (req.method === 'GET' && req.url === '/mcp') {
    // 返回 MCP 伺服器資訊
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({
      name: 'adaptive-ppt',
      version: '1.0.0',
      description: 'AI-Adaptive PPT Generation Server'
    }));
    return;
  }

  if (req.method !== 'POST') {
    res.writeHead(405);
    res.end('Method not allowed');
    return;
  }

  let body = '';
  req.on('data', chunk => body += chunk);
  req.on('end', async () => {
    try {
      const request = JSON.parse(body);
      const response = await handleMCPRequest(request);
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(response));
    } catch (e) {
      res.writeHead(400, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        jsonrpc: '2.0',
        error: { code: -32700, message: 'Parse error' }
      }));
    }
  });
}

/**
 * 啟動 MCP 伺服器
 */
function startServer(port = PORT) {
  const server = http.createServer(handleRequest);
  
  server.listen(port, () => {
    console.log(`
╔═══════════════════════════════════════════════════════════╗
║            AdaptivePPT MCP Server                         ║
╠═══════════════════════════════════════════════════════════╣
║  Port: ${String(port).padEnd(43)}║
║  Mode: HTTP + JSON-RPC                                 ║
║                                                           ║
║  MCP Endpoint: POST /                                     ║
║  Health: GET /health                                     ║
║                                                           ║
║  Available Tools:                                        ║
║    - generate_ppt     生成 PPT                          ║
║    - list_themes      列出設計系統                     ║
║    - list_layouts     列出版面                        ║
╚═══════════════════════════════════════════════════════════╝
    `);
  });

  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') {
      console.error(`Port ${port} is already in use`);
    } else {
      console.error('Server error:', e);
    }
    process.exit(1);
  });

  return server;
}

// 匯出
module.exports = { startServer };

// 直接執行
if (require.main === module) {
  startServer();
}
