const db = require('../config/db');

exports.findAll = async () => (await db.query('SELECT * FROM backgrounds ORDER BY id'))[0];
exports.findById = async (id) => (await db.query('SELECT * FROM backgrounds WHERE id=?', [id]))[0][0];
exports.create = async (name, image) =>
  (await db.query('INSERT INTO backgrounds (name,image) VALUES (?,?)', [name, image]))[0].insertId;
exports.rename = (id, name) => db.query('UPDATE backgrounds SET name=? WHERE id=?', [name, id]);
exports.activate = (id) => db.query('UPDATE backgrounds SET is_active=(id=?)', [id]);
exports.deactivateAll = () => db.query('UPDATE backgrounds SET is_active=0');
exports.remove = (id) => db.query('DELETE FROM backgrounds WHERE id=?', [id]);
