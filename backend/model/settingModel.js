const db = require('../config/db');

exports.findAll = async () => (await db.query('SELECT * FROM settings'))[0];
exports.upsert = (k, v) =>
  db.query('INSERT INTO settings (k,v) VALUES (?,?) ON DUPLICATE KEY UPDATE v=VALUES(v)', [k, v || null]);
exports.get = async (k) => ((await db.query('SELECT v FROM settings WHERE k=?', [k]))[0][0] || {}).v || null;
