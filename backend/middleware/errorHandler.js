const { t, langOf } = require('../config/messages');

// key: khóa trong config/messages.js, params: giá trị chèn vào thông báo
class HttpError extends Error {
  constructor(status, key, params) { super(key); this.status = status; this.key = key; this.params = params; }
}

const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const lang = langOf(req);
  if (err.status) return res.status(err.status).json({ error: t(lang, err.key, err.params) });
  console.error(err);
  res.status(500).json({ error: t(lang, 'sysError', { message: err.message }) });
};

module.exports = { HttpError, asyncHandler, errorHandler };
