// Express 应用入口
const path = require('path');
const express = require('express');
const { DATA_DIR } = require('./db');

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 17395;

app.use(express.json({ limit: '25mb' }));

// 静态资源：前端页面 + 上传/生成图片（全部本地化，无外部 CDN 依赖）
app.use(express.static(path.join(__dirname, '..', 'public')));
// D2：/uploads 强制按扩展名白名单输出 Content-Type + nosniff；
// 白名单外（历史遗留文件）一律 octet-stream + attachment，不作为可执行页面提供
const UPLOAD_TYPES = { '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.gif': 'image/gif', '.webp': 'image/webp' };
app.use('/uploads', express.static(path.join(DATA_DIR, 'uploads'), {
  setHeaders(res, filePath) {
    const type = UPLOAD_TYPES[path.extname(filePath).toLowerCase()];
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (type) {
      res.setHeader('Content-Type', type);
    } else {
      res.setHeader('Content-Type', 'application/octet-stream');
      res.setHeader('Content-Disposition', 'attachment');
    }
  }
}));
app.use('/generated', express.static(path.join(DATA_DIR, 'generated')));

app.use('/api/sources', require('./routes/sources'));
app.use('/api/config', require('./routes/config'));
app.use('/api/items', require('./routes/items'));
app.use('/api', require('./routes/actions')); // /api/fetch /api/create /api/render /api/upload

app.get('/api/health', (req, res) => res.json({ ok: true, ts: Date.now() }));

// API 404 与错误兜底
app.use('/api', (req, res) => res.status(404).json({ error: '接口不存在' }));
app.use((err, req, res, next) => {
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || '服务器内部错误' });
});

app.listen(PORT, () => {
  console.log(`AI 资讯聚合应用已启动: http://localhost:${PORT}`);
});
