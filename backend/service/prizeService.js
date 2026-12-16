const prizeModel = require('../model/prizeModel');
const employeeModel = require('../model/employeeModel');
const socket = require('../socket');
const { HttpError } = require('../middleware/errorHandler');
const { removeFile } = require('../middleware/upload');

const toDate = (v) => (v ? String(v).replace('T', ' ').slice(0, 19) : null);
const normalize = (b) => {
  if (!b.name) throw new HttpError(400, 'prizeName');
  return {
    name: b.name, description: b.description || null, mode: b.mode === 'manual' ? 'manual' : 'auto',
    total_qty: Math.max(1, +b.total_qty || 1), per_draw: Math.max(1, +b.per_draw || 1), page_size: Math.max(1, +b.page_size || 25),
    spin_duration: Math.max(1, +b.spin_duration || 8), sound_id: b.sound_id || null,
    sort_order: +b.sort_order || 0, start_time: toDate(b.start_time),
  };
};

exports.create = async (b) => { const id = await prizeModel.create(normalize(b)); socket.emitChanged(); return id; };
exports.update = async (id, b) => {
  const p = normalize(b);
  const awarded = await employeeModel.countByPrize(id);
  if (p.total_qty < awarded) throw new HttpError(400, 'qtyBelow', { awarded });
  // Đã có người trúng thì không đổi hình thức, nếu không giới hạn 1 tự động + 1 thủ công bị sai
  const old = await prizeModel.findById(id);
  if (awarded > 0 && old && old.mode !== p.mode) throw new HttpError(400, 'modeLocked');
  await prizeModel.update(id, p);
  socket.emitChanged();
};
exports.remove = async (id) => {
  const p = await prizeModel.findById(id);
  await prizeModel.remove(id);
  if (p) removeFile('images', p.image);
  socket.emitChanged();
};
exports.setImage = async (id, file) => {
  if (!file) throw new HttpError(400, 'noImage');
  const p = await prizeModel.findById(id);
  await prizeModel.setImage(id, file.filename);
  if (p) removeFile('images', p.image);
  socket.emitChanged();
  return file.filename;
};
