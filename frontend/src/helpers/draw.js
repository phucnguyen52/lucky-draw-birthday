// Quy tắc người đủ điều kiện: chưa có giải cùng hình thức; nếu danh sách có dùng mã dự thưởng thì chỉ những người có mã
export const hasTickets = (emps) => emps.some((e) => e.ticket_code);
export const winOf = (e, mode) => e.wins?.find((w) => w.mode === mode);
// Mọi lượt trúng, mỗi giải 1 dòng: thông tin nhân viên + giải (id vẫn là id nhân viên, win_id là id kết quả)
export const allWins = (emps) =>
  emps.flatMap((e) => (e.wins || []).map(({ id: win_id, ...w }) => ({ ...e, ...w, win_id })));
// Đủ điều kiện quay: chưa có giải CÙNG hình thức (mặc định: quay tự động)
export const eligibleList = (emps, mode = 'auto') => {
  const useTickets = hasTickets(emps);
  return emps.filter((e) => !winOf(e, mode) && (!useTickets || e.ticket_code));
};

// Mã hiển thị ở các ô "?" (source: 'employee' | 'ticket'), nếu thiếu thì dùng mã còn lại
export const slotCode = (e, source) =>
  String((source === 'ticket' ? e.ticket_code || e.code : e.code || e.ticket_code) || '');

// Số ô "?" = độ dài mã dài nhất trong danh sách
export const slotLen = (emps, source) => emps.reduce((m, e) => Math.max(m, slotCode(e, source).length), 1);

// Tập ký tự dùng cho hiệu ứng quay
export const charsetOf = (emps, source) => {
  const set = new Set();
  for (const e of emps) for (const ch of slotCode(e, source)) set.add(ch);
  return set.size ? [...set] : [...'0123456789'];
};
