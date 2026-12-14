const { Server } = require('socket.io');
const config = require('../config');

let io;
exports.init = (server) => {
  io = new Server(server, { cors: { origin: config.origins } });
  return io;
};

exports.emitChanged = () => io && io.emit('data:changed');

// Công bố lượt quay.
//  instant: gán thủ công từ dropdown (hiện ngay, không hiệu ứng)
//  pending: kết quả chờ Xác nhận / Bỏ qua trên màn hình quay thưởng
exports.emitDraw = (prize, winners, { instant = false, pending = false } = {}) => {
  io.emit(instant ? 'draw:manual' : 'draw:start', {
    prize: { id: prize.id, name: prize.name, image: prize.image, sound_id: prize.sound_id, per_draw: prize.per_draw, page_size: prize.page_size },
    duration: instant ? 0 : prize.spin_duration,
    pending,
    winners: winners.map((w) => ({ id: w.id, code: w.code, name: w.name, department: w.department, ticket_code: w.ticket_code, avatar: w.avatar })),
  });
  exports.emitChanged();
};
exports.emitConfirmed = () => { io.emit('draw:confirmed'); exports.emitChanged(); };
exports.emitSkipped = () => { io.emit('draw:skipped'); exports.emitChanged(); };
exports.emitReset = () => { io.emit('draw:reset'); exports.emitChanged(); };
