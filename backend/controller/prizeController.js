const prizeService = require('../service/prizeService');
const drawService = require('../service/drawService');

exports.create = async (req, res) => res.json({ id: await prizeService.create(req.body) });
exports.update = async (req, res) => { await prizeService.update(req.params.id, req.body); res.json({ ok: true }); };
exports.remove = async (req, res) => { await prizeService.remove(req.params.id); res.json({ ok: true }); };
exports.uploadImage = async (req, res) => res.json({ image: await prizeService.setImage(req.params.id, req.file) });
exports.draw = async (req, res) => {
  const winners = await drawService.draw(req.params.id, (req.body.employeeIds || []).map(Number));
  res.json({ winners: winners.map((w) => w.name) });
};
