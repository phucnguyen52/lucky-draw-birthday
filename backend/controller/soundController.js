const soundService = require('../service/soundService');

exports.create = async (req, res) => res.json({ id: await soundService.create(req.file, req.body.name) });
exports.rename = async (req, res) => { await soundService.rename(req.params.id, req.body.name); res.json({ ok: true }); };
exports.replaceFile = async (req, res) => { await soundService.replaceFile(req.params.id, req.file); res.json({ ok: true }); };
exports.remove = async (req, res) => { await soundService.remove(req.params.id); res.json({ ok: true }); };
exports.saveSettings = async (req, res) => { await soundService.saveSettings(req.body); res.json({ ok: true }); };
