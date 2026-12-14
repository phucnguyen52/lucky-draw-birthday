const authService = require('../service/authService');

exports.login = async (req, res) => res.json(await authService.login(req.body.username, req.body.password));
