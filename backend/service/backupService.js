const db = require('../config/db');
const employeeModel = require('../model/employeeModel');
const prizeModel = require('../model/prizeModel');
const socket = require('../socket');
const { HttpError } = require('../middleware/errorHandler');

const TABLES = ['sounds', 'backgrounds', 'prizes', 'employees', 'winnings', 'settings'];
const REQUIRED = ['sounds', 'prizes', 'employees', 'settings']; // file sao lưu bản cũ không có backgrounds

exports.backup = async () => {
  const data = {};
  for (const t of TABLES) [data[t]] = await db.query(`SELECT * FROM ${t}`);
  return data;
};

// File sao lưu bản cũ lưu kết quả ngay trên employees (prize_id, won_at, confirmed)
const upgrade = (data) => {
  if (Array.isArray(data.winnings)) return data;
  const modeOf = new Map(data.prizes.map((p) => [p.id, p.mode]));
  const winnings = [];
  const employees = data.employees.map(({ prize_id, won_at, confirmed, ...e }) => {
    if (modeOf.has(prize_id)) winnings.push({ employee_id: e.id, prize_id, mode: modeOf.get(prize_id), won_at, confirmed: confirmed ?? 1 });
    return e;
  });
  return { ...data, employees, winnings };
};

exports.restore = async (data) => {
  if (!data || !REQUIRED.every((t) => Array.isArray(data[t]))) throw new HttpError(400, 'invalidBackup');
  data = upgrade(data);
  const conn = await db.getConnection();
  try {
    await conn.query('SET FOREIGN_KEY_CHECKS=0');
    await conn.beginTransaction();
    for (const t of [...TABLES].reverse()) await conn.query(`DELETE FROM ${t}`);
    for (const t of TABLES) for (const row of data[t] || []) await conn.query(`INSERT INTO ${t} SET ?`, [row]);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    await conn.query('SET FOREIGN_KEY_CHECKS=1');
    conn.release();
  }
  socket.emitChanged();
};

exports.resetResults = async () => {
  await employeeModel.clearAllPrizes();
  await prizeModel.resetTriggered();
  socket.emitReset();
};
