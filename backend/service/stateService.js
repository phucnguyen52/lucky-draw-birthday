const prizeModel = require('../model/prizeModel');
const employeeModel = require('../model/employeeModel');
const soundModel = require('../model/soundModel');
const settingModel = require('../model/settingModel');
const backgroundModel = require('../model/backgroundModel');

exports.getState = async () => {
  const [prizes, employees, sounds, rows, backgrounds] = await Promise.all([
    prizeModel.findAllWithAwarded(), employeeModel.findAll(), soundModel.findAll(),
    settingModel.findAll(), backgroundModel.findAll(),
  ]);
  return {
    // remaining = tổng - (đã xác nhận + đang chờ xác nhận)
    prizes: prizes.map((p) => ({ ...p, remaining: p.total_qty - p.awarded })),
    employees,
    sounds,
    backgrounds,
    settings: Object.fromEntries(rows.map((r) => [r.k, r.v])),
  };
};
