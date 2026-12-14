const stateService = require('../service/stateService');

exports.getState = async (req, res) => res.json(await stateService.getState());
