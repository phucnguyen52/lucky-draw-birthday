const db = require('../config/db');

exports.findByUsername = async (username) => {
  const [[row]] = await db.query('SELECT * FROM admins WHERE username=?', [username]);
  return row;
};
exports.count = async () => (await db.query('SELECT COUNT(*) c FROM admins'))[0][0].c;
exports.create = (username, hash, role = 'admin') =>
  db.query('INSERT INTO admins (username,password_hash,role) VALUES (?,?,?)', [username, hash, role]);
