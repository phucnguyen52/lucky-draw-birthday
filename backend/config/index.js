require('dotenv').config();
const path = require('path');

module.exports = {
  port: process.env.PORT || 4000,
  jwtSecret: process.env.JWT_SECRET || 'change-me',
  origins: process.env.CLIENT_ORIGIN ? process.env.CLIENT_ORIGIN.split(',') : '*',
  uploadDir: path.join(__dirname, '..', 'uploads'),
  distDir: path.join(__dirname, '..', '..', 'frontend', 'dist'),
  admin: { user: process.env.ADMIN_USER || 'admin', password: process.env.ADMIN_PASSWORD || 'admin123' },
};
