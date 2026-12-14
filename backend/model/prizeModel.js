const db = require('../config/db');

exports.findAllWithAwarded = async () =>
  (await db.query(
    `SELECT p.*, (SELECT COUNT(*) FROM employees e WHERE e.prize_id=p.id) AS awarded,
            (SELECT COUNT(*) FROM employees e WHERE e.prize_id=p.id AND e.confirmed=1) AS confirmed_count
     FROM prizes p ORDER BY p.sort_order, p.id`))[0];
exports.findById = async (id) => (await db.query('SELECT * FROM prizes WHERE id=?', [id]))[0][0];
exports.lockById = async (conn, id) => (await conn.query('SELECT * FROM prizes WHERE id=? FOR UPDATE', [id]))[0][0];

const cols = (p) => [p.name, p.description, p.mode, p.total_qty, p.per_draw, p.page_size, p.spin_duration, p.sound_id, p.sort_order];
exports.create = async (p) =>
  (await db.query(
    'INSERT INTO prizes (name,description,mode,total_qty,per_draw,page_size,spin_duration,sound_id,sort_order,start_time) VALUES (?,?,?,?,?,?,?,?,?,?)',
    [...cols(p), p.start_time]))[0].insertId;
exports.update = (id, p) =>
  db.query(
    `UPDATE prizes SET triggered=IF(start_time<=>?, triggered, 0), name=?, description=?, mode=?, total_qty=?, per_draw=?, page_size=?,
     spin_duration=?, sound_id=?, sort_order=?, start_time=? WHERE id=?`,
    [p.start_time, ...cols(p), p.start_time, id]);
exports.remove = (id) => db.query('DELETE FROM prizes WHERE id=?', [id]);
exports.setImage = (id, file) => db.query('UPDATE prizes SET image=? WHERE id=?', [file, id]);
exports.findDueIds = async () =>
  (await db.query("SELECT id FROM prizes WHERE mode='auto' AND triggered=0 AND start_time IS NOT NULL AND start_time<=NOW()"))[0];
exports.markTriggered = async (id) =>
  (await db.query('UPDATE prizes SET triggered=1 WHERE id=? AND triggered=0', [id]))[0].affectedRows > 0;
exports.resetTriggered = () => db.query('UPDATE prizes SET triggered=0');
