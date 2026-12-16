const crypto = require('crypto');
const db = require('../config/db');
const prizeModel = require('../model/prizeModel');
const employeeModel = require('../model/employeeModel');
const socket = require('../socket');
const { HttpError } = require('../middleware/errorHandler');

const shuffle = (a) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

// Trao giải trong 1 transaction có khóa dòng.
// confirmed = false: lượt quay tự động, chờ Xác nhận / Bỏ qua (vẫn giữ chỗ để không trùng người, không vượt số lượng)
// Mỗi người tối đa 1 giải tự động + 1 giải thủ công (mode lấy theo giải)
// replace = true: thay giải cùng hình thức đang có (dùng cho dropdown ở trang nhân viên)
async function award(prizeId, ids, { confirmed = true, replace = false } = {}) {
  const conn = await db.getConnection();
  try {
    await conn.query('SET TRANSACTION ISOLATION LEVEL READ COMMITTED'); // luôn đọc kết quả mới nhất sau khi chờ khóa
    await conn.beginTransaction();
    const prize = await prizeModel.lockById(conn, prizeId);
    if (!prize) throw new HttpError(404, 'prizeNotFound');

    let pool = null;
    if (!confirmed) {
      pool = await employeeModel.lockEligible(conn, prize.mode); // khóa danh sách để 2 lượt quay không chạy song song
      if (await employeeModel.countPending(conn)) throw new HttpError(400, 'pendingExists');
    }
    if (replace) for (const id of ids) await employeeModel.removeWin(conn, id, prize.mode); // nằm trong transaction: lỗi thì giải cũ còn nguyên
    const remaining = prize.total_qty - (await employeeModel.countByPrize(prizeId, conn));
    if (remaining <= 0) throw new HttpError(400, 'prizeEmpty');

    let winners;
    if (ids && ids.length) {
      if (ids.length > remaining) throw new HttpError(400, 'tooMany', { remaining, count: ids.length });
      winners = await employeeModel.lockEligibleByIds(conn, ids, prize.mode);
      if (winners.length !== ids.length) throw new HttpError(400, 'winnersInvalid');
    } else {
      pool = pool || (await employeeModel.lockEligible(conn, prize.mode));
      if (!pool.length) throw new HttpError(400, 'noEligible');
      winners = shuffle(pool).slice(0, Math.min(prize.per_draw, remaining));
    }
    await employeeModel.assignPrize(conn, winners.map((w) => w.id), prize, confirmed);
    await conn.commit();
    return { prize, winners };
  } catch (e) {
    await conn.rollback();
    throw e;
  } finally {
    conn.release();
  }
}

// Giải thủ công: admin chọn người, công bố NGAY (không quay, đã xác nhận). Giải tự động: random, chờ xác nhận
exports.draw = async (prizeId, employeeIds = []) => {
  const p = await prizeModel.findById(prizeId);
  if (!p) throw new HttpError(404, 'prizeNotFound');
  if (p.mode === 'manual') {
    if (!employeeIds.length) throw new HttpError(400, 'manualNeedPick');
    const { prize, winners } = await award(prizeId, employeeIds, { confirmed: true });
    socket.emitDraw(prize, winners, { instant: true });
    return winners;
  }
  const { prize, winners } = await award(prizeId, null, { confirmed: false });
  socket.emitDraw(prize, winners, { pending: true });
  return winners;
};

exports.confirm = async () => {
  if (!(await employeeModel.confirmPending())) throw new HttpError(400, 'noPending');
  socket.emitConfirmed();
};
exports.skip = async () => {
  if (!(await employeeModel.cancelPending())) throw new HttpError(400, 'noPending');
  socket.emitSkipped();
};

// Gán giải từ dropdown ở trang nhân viên (đã xác nhận, hiện ngay). prizeId rỗng = hủy giải của hình thức đó
exports.assignToEmployee = async (employeeId, mode, prizeId) => {
  if (!['auto', 'manual'].includes(mode)) throw new HttpError(400, 'prizeNotFound');
  if (!(await employeeModel.findById(employeeId))) throw new HttpError(404, 'employeeNotFound');
  if (!prizeId) {
    await employeeModel.removeWin(null, employeeId, mode);
    return socket.emitChanged();
  }
  const p = await prizeModel.findById(prizeId);
  if (!p || p.mode !== mode) throw new HttpError(404, 'prizeNotFound');
  const { prize, winners } = await award(prizeId, [+employeeId], { confirmed: true, replace: true });
  socket.emitDraw(prize, winners, { instant: true });
};

exports.award = award;
