const drawService = require('../service/drawService');

exports.confirm = async (req, res) => { await drawService.confirm(); res.json({ ok: true }); };
exports.skip = async (req, res) => { await drawService.skip(); res.json({ ok: true }); };
