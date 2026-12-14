const db = require('../config/db');
const q = (conn) => conn || db;

exports.findAll = async () => {
  const [rows] = await db.query(
    `SELECT e.*, p.name AS prize_name FROM employees e LEFT JOIN prizes p ON p.id=e.prize_id
     ORDER BY e.code IS NULL, e.code, e.ticket_code, e.id`);
  return rows;
};
exports.findById = async (id) => (await db.query('SELECT * FROM employees WHERE id=?', [id]))[0][0];
exports.create = async (b) =>
  (await db.query('INSERT INTO employees (code,name,department,ticket_code) VALUES (?,?,?,?)',
    [b.code, b.name, b.department, b.ticket_code]))[0].insertId;
exports.update = (id, b) =>
  db.query('UPDATE employees SET code=?, name=?, department=?, ticket_code=? WHERE id=?',
    [b.code, b.name, b.department, b.ticket_code, id]);
exports.remove = (id) => db.query('DELETE FROM employees WHERE id=?', [id]);
exports.avatarsOf = async (ids) =>
  (await db.query('SELECT avatar FROM employees WHERE id IN (?) AND avatar IS NOT NULL', [ids]))[0].map((r) => r.avatar);
exports.removeMany = (ids) => db.query('DELETE FROM employees WHERE id IN (?)', [ids]);
// Mã nhân viên / mã dự thưởng đang có trong hệ thống (để import biết dòng nào là mới)
exports.existingKeys = async () => {
  const [rows] = await db.query('SELECT code, ticket_code FROM employees');
  return { codes: new Set(rows.map((r) => r.code).filter(Boolean)), tickets: new Set(rows.map((r) => r.ticket_code).filter(Boolean)) };
};
// rows: [code, name, department, ticket_code] chỉ thêm mới
exports.insertMany = async (rows) => {
  for (let i = 0; i < rows.length; i += 1000) {
    await db.query('INSERT INTO employees (code,name,department,ticket_code) VALUES ?', [rows.slice(i, i + 1000)]);
  }
};
exports.setAvatar = (id, file) => db.query('UPDATE employees SET avatar=? WHERE id=?', [file, id]);
exports.setPrize = (id, prizeId, wonAt) =>
  db.query('UPDATE employees SET prize_id=?, won_at=?, confirmed=1 WHERE id=?', [prizeId, wonAt, id]);
exports.clearPrize = (id) => db.query('UPDATE employees SET prize_id=NULL, won_at=NULL, confirmed=1 WHERE id=?', [id]);
exports.clearAllPrizes = () => db.query('UPDATE employees SET prize_id=NULL, won_at=NULL, confirmed=1');
exports.clearResults = (ids) => db.query('UPDATE employees SET prize_id=NULL, won_at=NULL, confirmed=1 WHERE id IN (?)', [ids]);

// rows: [code, name, department, ticket_code]; giá trị trống (null) không ghi đè dữ liệu cũ
exports.bulkUpsert = (rows) =>
  db.query(
    `INSERT INTO employees (code,name,department,ticket_code) VALUES ?
     ON DUPLICATE KEY UPDATE code=COALESCE(VALUES(code),code), name=COALESCE(VALUES(name),name),
       department=COALESCE(VALUES(department),department), ticket_code=COALESCE(VALUES(ticket_code),ticket_code)`, [rows]);

// Thêm mã dự thưởng độc lập (chưa gắn nhân viên); mã đã có thì bỏ qua. Trả về số mã mới
exports.countTickets = async (conn) =>
  (await q(conn).query('SELECT COUNT(*) c FROM employees WHERE ticket_code IS NOT NULL'))[0][0].c;
exports.insertTickets = async (codes) => {
  const before = await exports.countTickets();
  for (let i = 0; i < codes.length; i += 1000) {
    await db.query('INSERT INTO employees (ticket_code) VALUES ? ON DUPLICATE KEY UPDATE id=id', [codes.slice(i, i + 1000).map((c) => [c])]);
  }
  return (await exports.countTickets()) - before;
};

exports.exportRows = async () =>
  (await db.query(
    `SELECT e.code,e.name,e.department,e.ticket_code,p.name prize FROM employees e
     LEFT JOIN prizes p ON p.id=e.prize_id ORDER BY e.code IS NULL, e.code, e.ticket_code`))[0];
exports.findResults = async () =>
  (await db.query(
    `SELECT e.code,e.name,e.department,e.ticket_code,e.won_at,p.name AS prize
     FROM employees e JOIN prizes p ON p.id=e.prize_id
     WHERE e.confirmed=1 ORDER BY p.sort_order, p.id, e.won_at, e.id`))[0];

// ----- lượt quay chờ xác nhận -----
exports.countPending = async (conn) =>
  (await q(conn).query('SELECT COUNT(*) c FROM employees WHERE prize_id IS NOT NULL AND confirmed=0'))[0][0].c;
exports.confirmPending = async () =>
  (await db.query('UPDATE employees SET confirmed=1 WHERE prize_id IS NOT NULL AND confirmed=0'))[0].affectedRows;
exports.cancelPending = async () =>
  (await db.query('UPDATE employees SET prize_id=NULL, won_at=NULL, confirmed=1 WHERE prize_id IS NOT NULL AND confirmed=0'))[0].affectedRows;

// ----- dùng trong transaction -----
exports.countByPrize = async (prizeId, conn) =>
  (await q(conn).query('SELECT COUNT(*) c FROM employees WHERE prize_id=?', [prizeId]))[0][0].c;
// Người đủ điều kiện quay: chưa trúng; nếu danh sách có dùng mã dự thưởng thì chỉ những người có mã
exports.lockEligible = async (conn) => {
  const useTickets = (await exports.countTickets(conn)) > 0;
  return (await conn.query(
    `SELECT * FROM employees WHERE prize_id IS NULL ${useTickets ? 'AND ticket_code IS NOT NULL' : ''} FOR UPDATE`))[0];
};
exports.lockEligibleByIds = async (conn, ids) =>
  (await conn.query('SELECT * FROM employees WHERE id IN (?) AND prize_id IS NULL FOR UPDATE', [ids]))[0];
exports.assignPrize = (conn, ids, prizeId, confirmed) =>
  conn.query('UPDATE employees SET prize_id=?, won_at=NOW(), confirmed=? WHERE id IN (?)', [prizeId, confirmed ? 1 : 0, ids]);
exports.lockById = async (conn, id) => (await conn.query('SELECT * FROM employees WHERE id=? FOR UPDATE', [id]))[0][0];
// Gắn mã dự thưởng (kèm kết quả trúng) của dòng "chỉ có mã" vào nhân viên có sẵn, rồi xóa dòng tạm
exports.mergeTicketInto = async (conn, src, dstId) => {
  await conn.query('DELETE FROM employees WHERE id=?', [src.id]);
  await conn.query('UPDATE employees SET ticket_code=?, prize_id=?, won_at=?, confirmed=? WHERE id=?',
    [src.ticket_code, src.prize_id, src.won_at, src.confirmed, dstId]);
};
