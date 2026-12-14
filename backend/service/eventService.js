const settingModel = require('../model/settingModel');
const socket = require('../socket');
const { HttpError } = require('../middleware/errorHandler');
const { removeFile } = require('../middleware/upload');

// Thông tin sự kiện lưu trong bảng settings: event_logo1, event_logo2, event_title1, event_title2
const logoKey = (slot) => {
  if (!['1', '2'].includes(String(slot))) throw new HttpError(400, 'invalidSlot');
  return 'event_logo' + slot;
};
const clean = (v) => String(v ?? '').trim().slice(0, 255) || null;

exports.save = async (b) => {
  await settingModel.upsert('event_title1', clean(b.title1));
  await settingModel.upsert('event_title2', clean(b.title2));
  socket.emitChanged();
};

exports.setLogo = async (slot, file) => {
  const key = logoKey(slot);
  if (!file) throw new HttpError(400, 'noImage');
  const old = await settingModel.get(key);
  await settingModel.upsert(key, file.filename);
  if (old) removeFile('images', old);
  socket.emitChanged();
  return file.filename;
};

exports.removeLogo = async (slot) => {
  const key = logoKey(slot);
  const old = await settingModel.get(key);
  await settingModel.upsert(key, null);
  if (old) removeFile('images', old);
  socket.emitChanged();
};
