// 4 đơn vị. Database lưu mã (club | hotel | corp | external); tên hiển thị theo ngôn ngữ nằm ở messages.js / locales
const fold = (v) => String(v ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/\s+/g, '');

const ALIASES = {
  club: ['club', 'clb', 'Câu lạc bộ', '俱乐部'],
  hotel: ['hotel', 'Khách sạn', '酒店'],
  corp: ['corp', 'Tổng công ty', 'TCT', 'Head office', '总公司'],
  external: ['external', 'Đơn vị ngoài', '外部单位'],
};

// Trả về mã đơn vị; null nếu để trống; undefined nếu không nhận ra
exports.parseUnit = (v) => {
  const k = fold(v);
  if (!k) return null;
  return Object.keys(ALIASES).find((u) => ALIASES[u].some((a) => fold(a) === k));
};
