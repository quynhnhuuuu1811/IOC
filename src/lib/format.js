const TZ = 'Asia/Ho_Chi_Minh';
const dtf = new Intl.DateTimeFormat('vi-VN', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
const df = new Intl.DateTimeFormat('vi-VN', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' });
const tf = new Intl.DateTimeFormat('vi-VN', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false });
const nf = new Intl.NumberFormat('vi-VN');

const toDate = (v) => (v ? new Date(v) : null);
export const fmtDateTime = (v) => { const d = toDate(v); return d && !isNaN(d) ? dtf.format(d) : '—'; };
export const fmtDate = (v) => { const d = toDate(v); return d && !isNaN(d) ? df.format(d) : '—'; };
export const fmtTime = (v) => { const d = toDate(v); return d && !isNaN(d) ? tf.format(d) : '—'; };
export const fmtNumber = (v) => (v === null || v === undefined || Number.isNaN(+v) ? '—' : nf.format(+v));
export const fmtBytes = (b) => {
  if (b === null || b === undefined) return '—';
  const u = ['B', 'KB', 'MB', 'GB', 'TB', 'PB']; let i = 0; let n = +b;
  while (n >= 1024 && i < u.length - 1) { n /= 1024; i++; }
  return `${n.toFixed(n < 10 && i ? 1 : 0)} ${u[i]}`;
};
/** Giờ Việt Nam: đầu/cuối ngày theo chuỗi ISO có múi giờ +07:00 */
export const vnDay = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(d);
export const vnDayRange = (day = vnDay()) => ({ from: `${day}T00:00:00+07:00`, to: `${day}T23:59:59+07:00` });
