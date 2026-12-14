const path = require('path');
const soundModel = require('../model/soundModel');
const settingModel = require('../model/settingModel');
const socket = require('../socket');
const { HttpError } = require('../middleware/errorHandler');
const { removeFile } = require('../middleware/upload');

// multer đọc tên file theo latin1 nên tên tiếng Việt/Trung bị lỗi; giải mã lại thành UTF-8
const origName = (f) => Buffer.from(f.originalname, 'latin1').toString('utf8');

// sound_*: âm thanh theo sự kiện; slot_source: các ô "?" hiển thị mã nhân viên hay mã dự thưởng
const EVENT_KEYS = ['sound_start', 'sound_spin', 'sound_result', 'sound_end', 'slot_source'];

exports.create = async (file, name) => {
  if (!file) throw new HttpError(400, 'noSound');
  const id = await soundModel.create(name || path.parse(origName(file)).name, file.filename, origName(file));
  socket.emitChanged();
  return id;
};
exports.rename = async (id, name) => { await soundModel.rename(id, name); socket.emitChanged(); };
exports.replaceFile = async (id, file) => {
  if (!file) throw new HttpError(400, 'noSound');
  const s = await soundModel.findById(id);
  await soundModel.setFile(id, file.filename, origName(file));
  if (s) removeFile('sounds', s.file);
  socket.emitChanged();
};
exports.remove = async (id) => {
  const s = await soundModel.findById(id);
  await soundModel.remove(id);
  if (s) removeFile('sounds', s.file);
  socket.emitChanged();
};
exports.saveSettings = async (body) => {
  for (const k of EVENT_KEYS) if (k in body) await settingModel.upsert(k, body[k]);
  socket.emitChanged();
};
