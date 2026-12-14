const ExcelJS = require('exceljs');
const employeeModel = require('../model/employeeModel');
const socket = require('../socket');
const { t } = require('../config/messages');
const { HttpError } = require('../middleware/errorHandler');

// Xóa kết quả trúng thưởng (KHÔNG xóa nhân viên): nhân viên quay lại danh sách đủ điều kiện
exports.bulkDelete = async (ids) => {
  ids = (ids || []).map(Number).filter(Boolean);
  if (!ids.length) throw new HttpError(400, 'pickEmployees');
  await employeeModel.clearResults(ids);
  socket.emitChanged();
  return ids.length;
};

exports.buildWorkbook = async (lang) => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(t(lang, 'xlResults'));
  ws.columns = [
    { header: t(lang, 'xlNo'), key: 'no', width: 8 }, { header: t(lang, 'xlPrize'), key: 'prize', width: 28 },
    { header: t(lang, 'xlTicket'), key: 'ticket_code', width: 18 }, { header: t(lang, 'xlCode'), key: 'code', width: 16 },
    { header: t(lang, 'xlName'), key: 'name', width: 30 },
    { header: t(lang, 'xlDept'), key: 'department', width: 24 }, { header: t(lang, 'xlTime'), key: 'won_at', width: 22 },
  ];
  ws.getRow(1).font = { bold: true };
  (await employeeModel.findResults()).forEach((r, i) => ws.addRow({ no: i + 1, ...r }));
  return wb;
};
