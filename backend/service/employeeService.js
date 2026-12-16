const ExcelJS = require('exceljs');
const db = require('../config/db');
const employeeModel = require('../model/employeeModel');
const socket = require('../socket');
const { t } = require('../config/messages');
const { parseUnit } = require('../config/units');
const { HttpError } = require('../middleware/errorHandler');
const { removeFile } = require('../middleware/upload');

const clean = (v) => String(v ?? '').trim() || null;

// Trùng mã: phân biệt mã nhân viên và mã dự thưởng
const dupGuard = async (fn) => {
  try { return await fn(); } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') {
      if (/uq_ticket/.test(e.sqlMessage)) {
        throw new HttpError(400, 'dupTicket', { code: (/Duplicate entry '(.*)' for key/.exec(e.sqlMessage) || [])[1] || '' });
      }
      throw new HttpError(400, 'dupCode');
    }
    throw e;
  }
};

const normalize = (b) => ({ code: clean(b.code), name: clean(b.name), department: clean(b.department), unit: parseUnit(b.unit), ticket_code: clean(b.ticket_code) });
const checkUnit = (e) => { if (e.unit === undefined) throw new HttpError(400, 'unitInvalid'); };
// Hợp lệ khi có (mã NV + họ tên) hoặc có mã dự thưởng
const valid = (e) => !!e.ticket_code || (!!e.code && !!e.name);

exports.create = async (b) => {
  const e = normalize(b);
  if (!valid(e)) throw new HttpError(400, 'employeeFields');
  checkUnit(e);
  const id = await dupGuard(() => employeeModel.create(e));
  socket.emitChanged();
  return id;
};
exports.update = async (id, b) => {
  const e = normalize(b);
  if (!valid(e) && !e.code && !e.name) throw new HttpError(400, 'employeeFields');
  checkUnit(e);
  await dupGuard(() => employeeModel.update(id, e));
  socket.emitChanged();
};
exports.remove = async (id) => {
  const e = await employeeModel.findById(id);
  await employeeModel.remove(id);
  if (e) removeFile('images', e.avatar);
  socket.emitChanged();
};
exports.setAvatar = async (id, file) => {
  if (!file) throw new HttpError(400, 'noImage');
  const e = await employeeModel.findById(id);
  await employeeModel.setAvatar(id, file.filename);
  if (e) removeFile('images', e.avatar);
  socket.emitChanged();
  return file.filename;
};

// Nhận diện cột theo tiêu đề dòng 1 (Việt / Anh / Trung); không nhận ra thì dùng thứ tự: Mã NV | Họ tên | Bộ phận | Mã dự thưởng | Đơn vị
const norm = (v) => String(v || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, '');
const HEADERS = {
  code: ['manv', 'manhanvien', 'mans', 'employeecode', 'employeeid', 'code', '员工编号', '工号', '编号'],
  name: ['hoten', 'hovaten', 'ten', 'tennhanvien', 'fullname', 'name', 'employeename', '姓名', '名字'],
  department: ['bophan', 'phongban', 'bophanphongban', 'department', 'dept', '部门'],
  unit: ['donvi', 'unit', '单位'],
  ticket_code: ['maduthuong', 'mathuong', 'maboc', 'drawcode', 'ticketcode', 'ticket', '抽奖码', '奖券'],
};

// mode 'skip' (mặc định): chỉ THÊM người mới, dòng trùng mã bị bỏ qua, không ghi đè dữ liệu cũ
// mode 'update': thêm người mới và cập nhật thông tin của người đã có (trùng mã)
exports.importExcel = async (file, mode) => {
  if (!file) throw new HttpError(400, 'noExcel');
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(file.buffer);
  const ws = wb.worksheets[0];

  const found = {};
  ws.getRow(1).eachCell((cell, col) => {
    const k = norm(cell.text);
    for (const f of Object.keys(HEADERS)) if (!found[f] && HEADERS[f].includes(k)) found[f] = col;
  });
  const col = Object.keys(found).length >= 2 ? found : { code: 1, name: 2, department: 3, ticket_code: 4, unit: 5 };
  const cell = (row, f) => (col[f] ? row.getCell(col[f]).text : '');

  const { codes, tickets } = await employeeModel.existingKeys();
  const seenCodes = new Set(), seenTickets = new Set();
  const fresh = [], toUpdate = [], badRows = [];
  let skipped = 0, total = 0;
  ws.eachRow((row, i) => {
    if (i === 1) return;
    const e = normalize({ code: cell(row, 'code'), name: cell(row, 'name'), department: cell(row, 'department'), unit: cell(row, 'unit'), ticket_code: cell(row, 'ticket_code') });
    if (!valid(e)) return;
    total++;
    if (e.unit === undefined) { badRows.push(i); return; }
    // trùng ngay trong file: giữ dòng đầu tiên
    if ((e.code && seenCodes.has(e.code)) || (e.ticket_code && seenTickets.has(e.ticket_code))) { skipped++; return; }
    if (e.code) seenCodes.add(e.code);
    if (e.ticket_code) seenTickets.add(e.ticket_code);
    const r = [e.code, e.name, e.department, e.unit, e.ticket_code];
    const exists = (e.code && codes.has(e.code)) || (e.ticket_code && tickets.has(e.ticket_code));
    if (!exists) fresh.push(r);
    else if (mode === 'update') toUpdate.push(r);
    else skipped++;
  });
  if (!total) throw new HttpError(400, 'excelEmpty');
  // Sai tên đơn vị: dừng cả file, không nhập dở dang
  if (badRows.length) throw new HttpError(400, 'unitRows', { rows: badRows.slice(0, 10).join(', ') + (badRows.length > 10 ? '…' : '') });
  if (fresh.length) await dupGuard(() => employeeModel.insertMany(fresh));
  if (toUpdate.length) await dupGuard(() => employeeModel.bulkUpsert(toUpdate));
  socket.emitChanged();
  return { total, added: fresh.length, updated: toUpdate.length, skipped };
};

// Xóa nhiều nhân viên cùng lúc
exports.removeMany = async (ids) => {
  ids = (ids || []).map(Number).filter(Boolean);
  if (!ids.length) throw new HttpError(400, 'pickEmployees');
  const avatars = await employeeModel.avatarsOf(ids);
  await employeeModel.removeMany(ids);
  avatars.forEach((a) => removeFile('images', a));
  socket.emitChanged();
  return ids.length;
};

// Thêm hàng loạt mã dự thưởng phát tại sân khấu (không kèm nhân viên)
exports.addTickets = async (codes) => {
  const list = [...new Set((codes || []).map((c) => String(c).trim()).filter(Boolean))];
  if (!list.length) throw new HttpError(400, 'ticketsEmpty');
  if (list.length > 20000) throw new HttpError(400, 'ticketsTooMany');
  const added = await employeeModel.insertTickets(list);
  socket.emitChanged();
  return { added, skipped: list.length - added };
};

// Người trúng chỉ có mã dự thưởng -> gắn vào nhân viên có sẵn trong danh sách
exports.linkTicket = async (srcId, dstId) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const src = await employeeModel.lockById(conn, srcId);
    const dst = await employeeModel.lockById(conn, dstId);
    if (!src || !dst) throw new HttpError(404, 'employeeNotFound');
    const srcModes = (await employeeModel.winsOf(conn, srcId)).map((w) => w.mode);
    const clash = (await employeeModel.winsOf(conn, dstId)).some((w) => srcModes.includes(w.mode));
    if (+srcId === +dstId || !src.ticket_code || src.code || clash || dst.ticket_code) throw new HttpError(400, 'linkInvalid');
    await employeeModel.mergeTicketInto(conn, src, dstId);
    await conn.commit();
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
  socket.emitChanged();
};

exports.buildExportWorkbook = async (lang) => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(t(lang, 'xlEmployees'));
  ws.columns = [
    { header: t(lang, 'xlCode'), key: 'code', width: 16 }, { header: t(lang, 'xlName'), key: 'name', width: 30 },
    { header: t(lang, 'xlDept'), key: 'department', width: 24 }, { header: t(lang, 'xlUnit'), key: 'unit', width: 18 }, { header: t(lang, 'xlTicket'), key: 'ticket_code', width: 18 },
    { header: t(lang, 'xlAutoPrize'), key: 'auto_prize', width: 28 }, { header: t(lang, 'xlManualPrize'), key: 'manual_prize', width: 28 },
  ];
  ws.getRow(1).font = { bold: true };
  (await employeeModel.exportRows()).forEach((r) => ws.addRow({ ...r, unit: r.unit && t(lang, 'unit_' + r.unit) }));
  return wb;
};
