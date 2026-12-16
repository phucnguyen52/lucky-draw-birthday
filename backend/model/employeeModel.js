const db = require('../config/db');
const q = (conn) => conn || db;

// Mỗi nhân viên kèm danh sách giải đã trúng: wins = [{ id, prize_id, prize_name, mode, won_at, confirmed }]
exports.findAll = async () => {
  const [[rows], [wins]] = await Promise.all([
    db.query('SELECT * FROM employees ORDER BY code IS NULL, code, ticket_code, id'),
    db.query('SELECT w.*, p.name AS prize_name FROM winnings w JOIN prizes p ON p.id=w.prize_id ORDER BY w.id'),
  ]);
  const byEmp = new Map(rows.map((r) => [r.id, { ...r, wins: [] }]));
  for (const { employee_id, ...w } of wins) byEmp.get(employee_id)?.wins.push(w);
  return [...byEmp.values()];
};
exports.findById = async (id) => (await db.query('SELECT * FROM employees WHERE id=?', [id]))[0][0];
exports.create = async (b) =>
  (await db.query('INSERT INTO employees (code,name,department,unit,ticket_code) VALUES (?,?,?,?,?)',
    [b.code, b.name, b.department, b.unit, b.ticket_code]))[0].insertId;
exports.update = (id, b) =>
  db.query('UPDATE employees SET code=?, name=?, department=?, unit=?, ticket_code=? WHERE id=?',
    [b.code, b.name, b.department, b.unit, b.ticket_code, id]);
exports.remove = (id) => db.query('DELETE FROM employees WHERE id=?', [id]);
exports.avatarsOf = async (ids) =>
  (await db.query('SELECT avatar FROM employees WHERE id IN (?) AND avatar IS NOT NULL', [ids]))[0].map((r) => r.avatar);
exports.removeMany = (ids) => db.query('DELETE FROM employees WHERE id IN (?)', [ids]);
// Mã nhân viên / mã dự thưởng đang có trong hệ thống (để import biết dòng nào là mới)
exports.existingKeys = async () => {
  const [rows] = await db.query('SELECT code, ticket_code FROM employees');
  return { codes: new Set(rows.map((r) => r.code).filter(Boolean)), tickets: new Set(rows.map((r) => r.ticket_code).filter(Boolean)) };
};
// rows: [code, name, department, unit, ticket_code] chỉ thêm mới
exports.insertMany = async (rows) => {
  for (let i = 0; i < rows.length; i += 1000) {
    await db.query('INSERT INTO employees (code,name,department,unit,ticket_code) VALUES ?', [rows.slice(i, i + 1000)]);
  }
};
exports.setAvatar = (id, file) => db.query('UPDATE employees SET avatar=? WHERE id=?', [file, id]);

// ----- kết quả trúng thưởng (bảng winnings) -----
exports.winsOf = async (conn, employeeId) =>
  (await q(conn).query('SELECT * FROM winnings WHERE employee_id=?', [employeeId]))[0];
exports.removeWin = (conn, employeeId, mode) =>
  q(conn).query('DELETE FROM winnings WHERE employee_id=? AND mode=?', [employeeId, mode]);
exports.clearAllPrizes = () => db.query('DELETE FROM winnings');
exports.clearResults = (winIds) => db.query('DELETE FROM winnings WHERE id IN (?)', [winIds]);

// rows: [code, name, department, unit, ticket_code]; giá trị trống (null) không ghi đè dữ liệu cũ
exports.bulkUpsert = (rows) =>
  db.query(
    `INSERT INTO employees (code,name,department,unit,ticket_code) VALUES ?
     ON DUPLICATE KEY UPDATE code=COALESCE(VALUES(code),code), name=COALESCE(VALUES(name),name),
       department=COALESCE(VALUES(department),department),
       unit=COALESCE(VALUES(unit),unit), ticket_code=COALESCE(VALUES(ticket_code),ticket_code)`, [rows]);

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

// Mỗi nhân viên 1 dòng, giải tự động và giải thủ công ở 2 cột
exports.exportRows = async () =>
  (await db.query(
    `SELECT e.code,e.name,e.department,e.unit,e.ticket_code,pa.name AS auto_prize,pm.name AS manual_prize
     FROM employees e
     LEFT JOIN winnings a ON a.employee_id=e.id AND a.mode='auto' LEFT JOIN prizes pa ON pa.id=a.prize_id
     LEFT JOIN winnings m ON m.employee_id=e.id AND m.mode='manual' LEFT JOIN prizes pm ON pm.id=m.prize_id
     ORDER BY e.code IS NULL, e.code, e.ticket_code`))[0];
exports.findResults = async () =>
  (await db.query(
    `SELECT e.code,e.name,e.department,e.unit,e.ticket_code,w.won_at,w.prize_id,p.name AS prize
     FROM winnings w JOIN employees e ON e.id=w.employee_id JOIN prizes p ON p.id=w.prize_id
     WHERE w.confirmed=1 ORDER BY p.sort_order, p.id, w.won_at, e.id`))[0];

// ----- lượt quay chờ xác nhận -----
exports.countPending = async (conn) =>
  (await q(conn).query('SELECT COUNT(*) c FROM winnings WHERE confirmed=0'))[0][0].c;
exports.confirmPending = async () =>
  (await db.query('UPDATE winnings SET confirmed=1 WHERE confirmed=0'))[0].affectedRows;
exports.cancelPending = async () =>
  (await db.query('DELETE FROM winnings WHERE confirmed=0'))[0].affectedRows;

// ----- dùng trong transaction -----
exports.countByPrize = async (prizeId, conn) =>
  (await q(conn).query('SELECT COUNT(*) c FROM winnings WHERE prize_id=?', [prizeId]))[0][0].c;
// Bỏ những người đã có giải CÙNG hình thức (mode). Giải khác hình thức không ảnh hưởng
const withoutMode = async (conn, emps, mode) => {
  const [rows] = await conn.query('SELECT employee_id FROM winnings WHERE mode=?', [mode]);
  const taken = new Set(rows.map((r) => r.employee_id));
  return emps.filter((e) => !taken.has(e.id));
};
// Người đủ điều kiện quay; nếu danh sách có dùng mã dự thưởng thì chỉ những người có mã
exports.lockEligible = async (conn, mode) => {
  const useTickets = (await exports.countTickets(conn)) > 0;
  const [emps] = await conn.query(`SELECT * FROM employees ${useTickets ? 'WHERE ticket_code IS NOT NULL' : ''} FOR UPDATE`);
  return withoutMode(conn, emps, mode);
};
exports.lockEligibleByIds = async (conn, ids, mode) => {
  const [emps] = await conn.query('SELECT * FROM employees WHERE id IN (?) FOR UPDATE', [ids]);
  return withoutMode(conn, emps, mode);
};
exports.assignPrize = async (conn, ids, prize, confirmed) => {
  const [[{ now }]] = await conn.query('SELECT NOW() AS now'); // lấy giờ của MySQL như trước
  await conn.query('INSERT INTO winnings (employee_id, prize_id, mode, won_at, confirmed) VALUES ?',
    [ids.map((id) => [id, prize.id, prize.mode, now, confirmed ? 1 : 0])]);
};
exports.lockById = async (conn, id) => (await conn.query('SELECT * FROM employees WHERE id=? FOR UPDATE', [id]))[0][0];
// Gắn mã dự thưởng (kèm kết quả trúng) của dòng "chỉ có mã" vào nhân viên có sẵn, rồi xóa dòng tạm
exports.mergeTicketInto = async (conn, src, dstId) => {
  await conn.query('UPDATE winnings SET employee_id=? WHERE employee_id=?', [dstId, src.id]);
  await conn.query('DELETE FROM employees WHERE id=?', [src.id]);
  await conn.query('UPDATE employees SET ticket_code=? WHERE id=?', [src.ticket_code, dstId]);
};
