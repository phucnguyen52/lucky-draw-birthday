const path = require('path');
const backgroundModel = require('../model/backgroundModel');
const socket = require('../socket');
const { HttpError } = require('../middleware/errorHandler');
const { removeFile } = require('../middleware/upload');

exports.create = async (file, name) => {
  if (!file) throw new HttpError(400, 'noImage');
  const id = await backgroundModel.create(name || path.parse(file.originalname).name, file.filename);
  socket.emitChanged();
  return id;
};
exports.rename = async (id, name) => { await backgroundModel.rename(id, name); socket.emitChanged(); };
exports.activate = async (id) => {
  if (!(await backgroundModel.findById(id))) throw new HttpError(404, 'bgNotFound');
  await backgroundModel.activate(id);
  socket.emitChanged();
};
exports.deactivate = async () => { await backgroundModel.deactivateAll(); socket.emitChanged(); };
exports.remove = async (id) => {
  const b = await backgroundModel.findById(id);
  await backgroundModel.remove(id);
  if (b) removeFile('images', b.image);
  socket.emitChanged();
};
