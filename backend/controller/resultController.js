const resultService = require('../service/resultService');
const { langOf } = require('../config/messages');

exports.bulkDelete = async (req, res) => res.json({ deleted: await resultService.bulkDelete(req.body.employeeIds) });
exports.exportExcel = async (req, res) => {
  const wb = await resultService.buildWorkbook(langOf(req));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="ket-qua-trung-thuong.xlsx"');
  await wb.xlsx.write(res);
  res.end();
};
