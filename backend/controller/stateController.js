const stateService = require('../service/stateService');

exports.getState = async (req, res) => res.json(await stateService.getState());

exports.getAdminState = async (req, res) => res.json(await stateService.getState({ withUnit: true }));
