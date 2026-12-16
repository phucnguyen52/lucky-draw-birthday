import { BASE_URL } from '../utils/Constants.jsx';
import { getToken, clearAuth } from '../helpers/auth.js';
import { getLang } from '../helpers/lang.js';

async function request(path, { method = 'GET', body, form, raw } = {}) {
  const headers = { 'Accept-Language': getLang() };
  const token = getToken();
  if (token) headers.Authorization = 'Bearer ' + token;
  if (body) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE_URL + '/api' + path, { method, headers, body: form || (body ? JSON.stringify(body) : undefined) });
  if (res.status === 401 && token) { clearAuth(); location.href = '/admin/login'; }
  if (!res.ok) {
    const e = await res.json().catch(() => ({}));
    throw new Error(e.error || 'Có lỗi xảy ra');
  }
  return raw ? res : res.json();
}

const fileForm = (file, extra = {}) => {
  const f = new FormData();
  f.append('file', file);
  Object.entries(extra).forEach(([k, v]) => f.append(k, v));
  return f;
};

export async function download(path, filename) {
  const res = await request(path, { raw: true });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await res.blob());
  a.download = filename;
  a.click();
}

export const StateService = { // Trang quản trị lấy bản đầy đủ (có đơn vị); màn hình quay thưởng lấy bản công khai
  get: () => request(location.pathname.startsWith('/admin') && getToken() ? '/admin/state' : '/state') };

export const AuthService = { login: (body) => request('/login', { method: 'POST', body }) };

export const EmployeeService = {
  create: (body) => request('/employees', { method: 'POST', body }),
  update: (id, body) => request('/employees/' + id, { method: 'PUT', body }),
  remove: (id) => request('/employees/' + id, { method: 'DELETE' }),
  uploadAvatar: (id, file) => request(`/employees/${id}/avatar`, { method: 'POST', form: fileForm(file) }),
  setPrize: (id, mode, prizeId) => request(`/employees/${id}/prize`, { method: 'PUT', body: { mode, prizeId: prizeId || null } }),
  addTickets: (codes) => request('/employees/tickets', { method: 'POST', body: { codes } }),
  link: (id, targetId) => request(`/employees/${id}/link`, { method: 'POST', body: { targetId } }),
  importExcel: (file, mode) => request('/employees/import', { method: 'POST', form: fileForm(file, { mode }) }),
  bulkDelete: (ids) => request('/employees/bulk-delete', { method: 'POST', body: { ids } }),
  exportExcel: () => download('/employees/export', 'nhan-vien.xlsx'),
};

export const EventService = {
  save: (title1, title2) => request('/event', { method: 'PUT', body: { title1, title2 } }),
  setLogo: (slot, file) => request(`/event/logo/${slot}`, { method: 'POST', form: fileForm(file) }),
  removeLogo: (slot) => request(`/event/logo/${slot}`, { method: 'DELETE' }),
};

export const SettingService = { save: (body) => request('/settings', { method: 'PUT', body }) };

export const DrawService = {
  confirm: () => request('/draws/confirm', { method: 'POST' }),
  skip: () => request('/draws/skip', { method: 'POST' }),
};

export const ResultService = {
  bulkDelete: (winIds) => request('/results/bulk-delete', { method: 'POST', body: { winIds } }),
  exportExcel: () => download('/results/export', 'ket-qua-trung-thuong.xlsx'),
};

export const BackgroundService = {
  create: (file, name) => request('/backgrounds', { method: 'POST', form: fileForm(file, { name }) }),
  rename: (id, name) => request('/backgrounds/' + id, { method: 'PUT', body: { name } }),
  activate: (id) => request(`/backgrounds/${id}/activate`, { method: 'POST' }),
  deactivate: () => request('/backgrounds/deactivate', { method: 'POST' }),
  remove: (id) => request('/backgrounds/' + id, { method: 'DELETE' }),
};

export const PrizeService = {
  create: (body) => request('/prizes', { method: 'POST', body }),
  update: (id, body) => request('/prizes/' + id, { method: 'PUT', body }),
  remove: (id) => request('/prizes/' + id, { method: 'DELETE' }),
  uploadImage: (id, file) => request(`/prizes/${id}/image`, { method: 'POST', form: fileForm(file) }),
  draw: (id, employeeIds = []) => request(`/prizes/${id}/draw`, { method: 'POST', body: { employeeIds } }),
};

export const SoundService = {
  create: (file, name) => request('/sounds', { method: 'POST', form: fileForm(file, { name }) }),
  rename: (id, name) => request('/sounds/' + id, { method: 'PUT', body: { name } }),
  replaceFile: (id, file) => request(`/sounds/${id}/file`, { method: 'POST', form: fileForm(file) }),
  remove: (id) => request('/sounds/' + id, { method: 'DELETE' }),
  saveSettings: (body) => request('/settings', { method: 'PUT', body }),
};

export const SystemService = {
  backup: () => download('/backup', 'backup-quay-so.json'),
  restore: (data) => request('/restore', { method: 'POST', body: data }),
  resetResults: () => request('/reset-results', { method: 'POST' }),
};
