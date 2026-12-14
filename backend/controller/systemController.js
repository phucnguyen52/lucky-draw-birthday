const backupService = require('../service/backupService');

exports.backup = async (req, res) => {
  res.setHeader('Content-Disposition', `attachment; filename="backup-${Date.now()}.json"`);
  res.json(await backupService.backup());
};
exports.restore = async (req, res) => { await backupService.restore(req.body); res.json({ ok: true }); };
exports.resetResults = async (req, res) => { await backupService.resetResults(); res.json({ ok: true }); };
