// Rỗng = cùng origin (proxy của Vite hoặc backend phục vụ frontend)
export const BASE_URL = import.meta.env.VITE_API_URL || '';

export const TOKEN_KEY = 'token';
export const USER_KEY = 'user';
export const LANG_KEY = 'lang';

export const REVEAL_HOLD_MS = 10000; // giữ màn hình công bố với giải thủ công

// Thêm ngôn ngữ mới: tạo utils/locales/<code>.js rồi khai báo ở đây và ở services/LanguageContext.jsx
export const LANGS = [
  { code: 'vi', label: 'Tiếng Việt' },
  { code: 'en', label: 'English' },
  { code: 'zh', label: '简体中文' },
];

export const ADMIN_TABS = [
  { path: '/admin/employees', label: 'nav.employees' },
  { path: '/admin/prizes', label: 'nav.prizes' },
  { path: '/admin/event', label: 'nav.event' },
  { path: '/admin/results', label: 'nav.results' },
  { path: '/admin/backgrounds', label: 'nav.backgrounds' },
  { path: '/admin/sounds', label: 'nav.sounds' },
  { path: '/admin/system', label: 'nav.system' },
];

export const SOUND_EVENTS = [
  ['sound_start', 'snd.evStart'],
  ['sound_spin', 'snd.evSpin'],
  ['sound_result', 'snd.evResult'],
  ['sound_end', 'snd.evEnd'],
];

export const EMPTY_PRIZE = {
  name: '', description: '', mode: 'auto', total_qty: 1, per_draw: 1, page_size: 25, spin_duration: 8, start_time: '', sound_id: '', sort_order: 0,
};

// Mã hiển thị trên màn hình quay thưởng (các ô "?" và danh sách kết quả); mặc định là mã dự thưởng
export const SLOT_SOURCES = [
  ['ticket', 'sys.slotTicket'],
  ['employee', 'sys.slotEmployee'],
];

// Đơn vị (chỉ hiển thị ở trang quản trị); tên hiển thị: t('unit.<mã>')
export const UNITS = ['club', 'hotel', 'corp', 'external'];
