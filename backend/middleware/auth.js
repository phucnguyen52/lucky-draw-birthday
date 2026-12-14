const jwt = require('jsonwebtoken');
const config = require('../config');
const { t, langOf } = require('../config/messages');

const auth = (req, res, next) => {
  try {
    req.user = jwt.verify((req.headers.authorization || '').replace('Bearer ', ''), config.jwtSecret);
    next();
  } catch {
    res.status(401).json({ error: t(langOf(req), 'notLoggedIn') });
  }
};
const adminOnly = (req, res, next) =>
  req.user.role === 'admin' ? next() : res.status(403).json({ error: t(langOf(req), 'forbidden') });

module.exports = { auth, adminOnly, guard: [auth, adminOnly] };
