export const LIMIT = {
  name: [2, 100], person: [2, 80], note: [2, 500], reason: [5, 500], description: [0, 500], address: [3, 150],
  sbd: [1, 12], cameraId: [2, 30], link: [8, 300], host: [3, 200], license: [3, 60], capacity: [1, 1000], search: [0, 100],
};
export const MIN_DATE = '1900-01-01';
export const CCCD = /^\d{12}$/;
export const SBD = /^[A-Za-z0-9]{1,12}$/;
export const PHONE = /^(0|\+84)\d{9,10}$/;
const PERSON = /^\p{L}[\p{L}\p{M} .'’-]*$/u;

export const tidyText = (text) => String(text ?? '').trim().replace(/\s+/g, ' ').normalize();
export const sameText = (a, b) => tidyText(a).toLowerCase() === tidyText(b).toLowerCase();
export const maxDate = (today) => `${Number(today.slice(0, 4)) + 5}-12-31`;

export function lengthProblem(text, [min, max], what) {
  if (text.length < min) return `${what} cần ít nhất ${min} ký tự.`;
  return text.length > max && `${what} tối đa ${max} ký tự.`;
}
export function needText(value, limit, what, empty) {
  const text = String(value ?? '').trim();
  if (!text) return empty;
  return lengthProblem(text, limit, what) || (!/[\p{L}\p{N}]/u.test(text) && `${what} phải có chữ hoặc số.`);
}
export const optionalText = (value, limit, what) => Boolean(value?.trim()) && needText(value, limit, what);
export const personProblem = (name) => needText(name, LIMIT.person, 'Họ tên', 'Vui lòng nhập họ tên.') || (!PERSON.test(name.trim()) && 'Họ tên chỉ gồm chữ cái, khoảng trắng, dấu chấm, nháy đơn và gạch nối.');

export const badDates = (root) => Object.fromEntries([...(root?.querySelectorAll('input[type=date]') ?? [])].filter((x) => x.validity.badInput).map((x) => [x.name, 'Ngày chưa đủ hoặc không có thật.']));

export const MIN_AGE = 18;
export function ageProblem(dob, cccd, examDate) {
  if (!examDate) return null;
  const tooYoung = `Thí sinh chưa đủ ${MIN_AGE} tuổi tính đến ngày thi ${examDate.split('-').reverse().join('/')}.`;
  if (dob) return `${Number(dob.slice(0, 4)) + MIN_AGE}${dob.slice(4)}` > examDate ? tooYoung : null;
  if (!CCCD.test(cccd ?? '')) return null;
  const birthYear = 1900 + Math.floor(Number(cccd[3]) / 2) * 100 + Number(cccd.slice(4, 6));
  const age = Number(examDate.slice(0, 4)) - birthYear;
  if (age === MIN_AGE) return `Vui lòng nhập ngày sinh để kiểm tra đủ ${MIN_AGE} tuổi.`;
  return age < MIN_AGE ? tooYoung : null;
}
