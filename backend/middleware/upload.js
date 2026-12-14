const multer = require('multer');
const path = require('path');
const fs = require('fs');
const crypto = require('crypto');
const config = require('../config');

['images', 'sounds'].forEach((d) => fs.mkdirSync(path.join(config.uploadDir, d), { recursive: true }));

const storage = (folder) =>
  multer.diskStorage({
    destination: path.join(config.uploadDir, folder),
    filename: (req, file, cb) =>
      cb(null, Date.now() + '-' + crypto.randomBytes(3).toString('hex') + path.extname(file.originalname).toLowerCase()),
  });

exports.uploadImage = multer({ storage: storage('images'), limits: { fileSize: 20 * 1024 * 1024 } });
exports.uploadSound = multer({ storage: storage('sounds'), limits: { fileSize: 30 * 1024 * 1024 } });
exports.uploadMem = multer({ storage: multer.memoryStorage() });

// Xóa file đã upload (bỏ qua nếu không tồn tại)
exports.removeFile = (folder, file) => file && fs.unlink(path.join(config.uploadDir, folder, file), () => {});
