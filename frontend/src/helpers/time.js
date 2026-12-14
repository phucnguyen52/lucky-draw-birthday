export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// '2026-12-06 19:30:00' -> '2026-12-06T19:30' (giá trị cho input datetime-local)
export const toInputDate = (v) => (v ? v.slice(0, 16).replace(' ', 'T') : '');
