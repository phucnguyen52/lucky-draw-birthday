const ExcelJS = require('exceljs');
const employeeModel = require('../model/employeeModel');
const prizeModel = require('../model/prizeModel');
const socket = require('../socket');
const { t } = require('../config/messages');
const { HttpError } = require('../middleware/errorHandler');

// Xóa kết quả trúng thưởng (KHÔNG xóa nhân viên): nhân viên quay lại danh sách đủ điều kiện
exports.bulkDelete = async (ids) => { // ids = id của kết quả (winnings)
  ids = (ids || []).map(Number).filter(Boolean);
  if (!ids.length) throw new HttpError(400, 'pickEmployees');
  await employeeModel.clearResults(ids);
  socket.emitChanged();
  return ids.length;
};

// Tên sheet Excel: tối đa 31 ký tự, không chứa : \ / ? * [ ], không trùng nhau (không phân biệt hoa thường)
const sheetName = (name, used) => {
  const base = String(name).replace(/[:\\/?*\[\]]/g, ' ').replace(/\s+/g, ' ').replace(/^['\s]+|['\s]+$/g, '') || 'Sheet';
  let out = base.slice(0, 31).replace(/['\s]+$/, '');
  for (let i = 2; used.has(out.toLowerCase()) || out.toLowerCase() === 'history'; i++) {
    const tail = ` (${i})`;
    out = base.slice(0, 31 - tail.length) + tail;
  }
  used.add(out.toLowerCase());
  return out;
};

// Sheet 1: tổng hợp tất cả giải. Các sheet sau: mỗi giải 1 sheet (giải chưa có người trúng chỉ có dòng tiêu đề)
exports.buildWorkbook = async (lang) => {
  const [rows, prizes] = await Promise.all([employeeModel.findResults(), prizeModel.findAllWithAwarded()]);
  const wb = new ExcelJS.Workbook();
  const used = new Set();
  const addSheet = (name, list) => {
    const ws = wb.addWorksheet(sheetName(name, used), { views: [{ state: 'frozen', ySplit: 1 }] });
    ws.columns = [
      { header: t(lang, 'xlNo'), key: 'no', width: 8 }, { header: t(lang, 'xlPrize'), key: 'prize', width: 28 },
      { header: t(lang, 'xlTicket'), key: 'ticket_code', width: 18 }, { header: t(lang, 'xlCode'), key: 'code', width: 16 },
      { header: t(lang, 'xlName'), key: 'name', width: 30 },
      { header: t(lang, 'xlDept'), key: 'department', width: 24 }, { header: t(lang, 'xlUnit'), key: 'unit', width: 18 },
      { header: t(lang, 'xlTime'), key: 'won_at', width: 22 },
    ];
    ws.getRow(1).font = { bold: true };
    list.forEach((r, i) => ws.addRow({ ...r, no: i + 1, unit: r.unit && t(lang, 'unit_' + r.unit) }));
  };
  addSheet(t(lang, 'xlSummary'), rows);
  prizes.forEach((p) => addSheet(p.name, rows.filter((r) => r.prize_id === p.id)));
  return wb;
};
