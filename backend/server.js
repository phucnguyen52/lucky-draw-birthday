const express = require('express');
const http = require('http');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const config = require('./config');
const socket = require('./socket');
const routes = require('./router');
const { errorHandler } = require('./middleware/errorHandler');
const authService = require('./service/authService');
const scheduler = require('./service/schedulerService');

const app = express();
const server = http.createServer(app);
socket.init(server);

app.use(cors({ origin: config.origins }));
app.use(express.json({ limit: '50mb' }));
app.use('/uploads', express.static(config.uploadDir));
app.use('/api', routes);

// Production: phục vụ luôn frontend đã build
if (fs.existsSync(config.distDir)) {
  app.use(express.static(config.distDir));
  app.get(/^\/(?!api|uploads|socket\.io).*/, (req, res) => res.sendFile(path.join(config.distDir, 'index.html')));
}
app.use(errorHandler);

(async () => {
  await authService.ensureAdmin();
  scheduler.start();
  server.listen(config.port, () => console.log(`Backend chạy tại http://localhost:${config.port}`));
})().catch((e) => {
  console.error('Không khởi động được (kiểm tra MySQL / file .env):', e.message);
  process.exit(1);
});
