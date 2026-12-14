// Quy tắc người đủ điều kiện: chưa trúng giải; nếu danh sách có dùng mã dự thưởng thì chỉ những người có mã
export const hasTickets = (emps) => emps.some((e) => e.ticket_code);
export const eligibleList = (emps) => {
  const useTickets = hasTickets(emps);
  return emps.filter((e) => !e.prize_id && (!useTickets || e.ticket_code));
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
