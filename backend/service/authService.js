const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const config = require('../config');
const adminModel = require('../model/adminModel');
const { HttpError } = require('../middleware/errorHandler');

exports.login = async (username, password) => {
  const u = await adminModel.findByUsername(username);
  if (!u || !(await bcrypt.compare(password || '', u.password_hash))) throw new HttpError(401, 'wrongLogin');
  const token = jwt.sign({ id: u.id, username: u.username, role: u.role }, config.jwtSecret, { expiresIn: '12h' });
  return { token, user: { username: u.username, role: u.role } };
};

exports.ensureAdmin = async () => {
  if (await adminModel.count()) return;
  await adminModel.create(config.admin.user, await bcrypt.hash(config.admin.password, 10));
  console.log('Đã tạo tài khoản admin mặc định');
};
