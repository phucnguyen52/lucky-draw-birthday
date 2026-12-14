const backgroundService = require('../service/backgroundService');

exports.create = async (req, res) => res.json({ id: await backgroundService.create(req.file, req.body.name) });
exports.rename = async (req, res) => { await backgroundService.rename(req.params.id, req.body.name); res.json({ ok: true }); };
exports.activate = async (req, res) => { await backgroundService.activate(req.params.id); res.json({ ok: true }); };
exports.deactivate = async (req, res) => { await backgroundService.deactivate(); res.json({ ok: true }); };
exports.remove = async (req, res) => { await backgroundService.remove(req.params.id); res.json({ ok: true }); };
