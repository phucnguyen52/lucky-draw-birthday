const db = require('../config/db');

exports.findAll = async () => (await db.query('SELECT * FROM sounds ORDER BY id'))[0];
exports.findById = async (id) => (await db.query('SELECT * FROM sounds WHERE id=?', [id]))[0][0];
exports.create = async (name, file, original) =>
  (await db.query('INSERT INTO sounds (name,file,original_name) VALUES (?,?,?)', [name, file, original]))[0].insertId;
exports.rename = (id, name) => db.query('UPDATE sounds SET name=? WHERE id=?', [name, id]);
exports.setFile = (id, file, original) => db.query('UPDATE sounds SET file=?, original_name=? WHERE id=?', [file, original, id]);
exports.remove = (id) => db.query('DELETE FROM sounds WHERE id=?', [id]);
