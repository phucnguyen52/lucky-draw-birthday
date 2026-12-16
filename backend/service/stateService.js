const prizeModel = require('../model/prizeModel');
const employeeModel = require('../model/employeeModel');
const soundModel = require('../model/soundModel');
const settingModel = require('../model/settingModel');
const backgroundModel = require('../model/backgroundModel');

// withUnit = false (công khai): không trả về đơn vị của nhân viên
exports.getState = async ({ withUnit = false } = {}) => {
  const [prizes, employees, sounds, rows, backgrounds] = await Promise.all([
    prizeModel.findAllWithAwarded(), employeeModel.findAll(), soundModel.findAll(),
    settingModel.findAll(), backgroundModel.findAll(),
  ]);
  return {
    // remaining = tổng - (đã xác nhận + đang chờ xác nhận)
    prizes: prizes.map((p) => ({ ...p, remaining: p.total_qty - p.awarded })),
    employees: withUnit ? employees : employees.map(({ unit, ...e }) => e),
    sounds,
    backgrounds,
    settings: Object.fromEntries(rows.map((r) => [r.k, r.v])),
  };
};
