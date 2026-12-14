const prizeModel = require('../model/prizeModel');
const employeeModel = require('../model/employeeModel');
const socket = require('../socket');
const drawService = require('./drawService');

// Giải tự động có đặt giờ: tới giờ thì tự quay (kết quả chờ Xác nhận trên màn hình quay thưởng)
exports.start = () =>
  setInterval(async () => {
    try {
      const due = await prizeModel.findDueIds();
      if (!due.length || (await employeeModel.countPending())) return; // đợi xác nhận lượt trước
      for (const { id } of due) {
        if (!(await prizeModel.markTriggered(id))) continue;
        try {
          const { prize, winners } = await drawService.award(id, null, { confirmed: false });
          socket.emitDraw(prize, winners, { pending: true });
        } catch (e) { console.log('Auto draw bỏ qua:', e.message); }
        break; // mỗi lần chỉ 1 giải
      }
    } catch (e) { console.error('Scheduler:', e.message); }
  }, 1000);
