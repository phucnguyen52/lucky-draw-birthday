const employeeService = require('../service/employeeService');
const drawService = require('../service/drawService');
const { langOf } = require('../config/messages');

exports.create = async (req, res) => res.json({ id: await employeeService.create(req.body) });
exports.update = async (req, res) => { await employeeService.update(req.params.id, req.body); res.json({ ok: true }); };
exports.remove = async (req, res) => { await employeeService.remove(req.params.id); res.json({ ok: true }); };
exports.uploadAvatar = async (req, res) => res.json({ avatar: await employeeService.setAvatar(req.params.id, req.file) });
exports.setPrize = async (req, res) => { await drawService.assignToEmployee(req.params.id, req.body.mode, req.body.prizeId); res.json({ ok: true }); };
exports.addTickets = async (req, res) => res.json(await employeeService.addTickets(req.body.codes));
exports.link = async (req, res) => { await employeeService.linkTicket(req.params.id, req.body.targetId); res.json({ ok: true }); };
exports.importExcel = async (req, res) => res.json(await employeeService.importExcel(req.file, req.body.mode));
exports.bulkDelete = async (req, res) => res.json({ deleted: await employeeService.removeMany(req.body.ids) });
exports.exportExcel = async (req, res) => {
  const wb = await employeeService.buildExportWorkbook(langOf(req));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="nhan-vien.xlsx"');
  await wb.xlsx.write(res);
  res.end();
};
