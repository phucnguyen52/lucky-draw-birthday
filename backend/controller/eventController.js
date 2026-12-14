const eventService = require('../service/eventService');

exports.save = async (req, res) => { await eventService.save(req.body); res.json({ ok: true }); };
exports.setLogo = async (req, res) => res.json({ logo: await eventService.setLogo(req.params.slot, req.file) });
exports.removeLogo = async (req, res) => { await eventService.removeLogo(req.params.slot); res.json({ ok: true }); };
