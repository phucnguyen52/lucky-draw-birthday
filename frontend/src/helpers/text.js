// Bỏ dấu tiếng Việt + về chữ thường để tìm kiếm không phân biệt dấu ("nguyen" khớp "Nguyễn")
export const fold = (s) =>
  String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/đ/g, 'd');

// So sánh tự nhiên: số trong chuỗi được so như số (LD0011 < LD0015, 27 < 337)
export const natCompare = (a, b) => String(a ?? '').localeCompare(String(b ?? ''), undefined, { numeric: true, sensitivity: 'base' });

// Sắp xếp nhân viên theo mã dự thưởng từ bé đến lớn; người chưa có mã dự thưởng xếp sau, theo mã nhân viên
export const byTicket = (a, b) => {
  if (a.ticket_code && b.ticket_code) return natCompare(a.ticket_code, b.ticket_code) || natCompare(a.code, b.code) || a.id - b.id;
  if (a.ticket_code) return -1;
  if (b.ticket_code) return 1;
  return natCompare(a.code, b.code) || a.id - b.id;
};
