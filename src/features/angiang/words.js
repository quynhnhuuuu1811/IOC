import { VEHICLES, COLORS, PLATE_COLORS, SHIRTS } from './data';
import { plain } from './ui';

/** Từ điển mô tả: [thuộc tính, giá trị, nhãn, các cách nói] */
const color = (k, list, label, heads) => list.map((c) => { const l = c.toLowerCase(); const names = l === 'xanh dương' ? ['xanh dương', 'xanh nước biển', 'xanh'] : l === 'xanh lá' ? ['xanh lá cây', 'xanh lá'] : [l]; return [k, c, `${label} ${l}`, heads.flatMap((h) => names.map((n) => `${h}${n}`))]; });
const yesNo = (k, name, verbs, nouns) => [[k, 'không', `Không ${name}`, verbs.flatMap((v) => nouns.map((n) => `không ${v}${n}`))], [k, 'có', `Có ${name}`, verbs.flatMap((v) => nouns.map((n) => `${v}${n}`))]];
export const PERSON_WORDS = [
  ['sex', 'Nam', 'Nam', ['nam giới', 'đàn ông', 'nam']], ['sex', 'Nữ', 'Nữ', ['nữ giới', 'phụ nữ', 'nữ']],
  ['age', 'Thanh niên', 'Thanh niên', ['thanh niên', 'trẻ tuổi', 'trẻ']], ['age', 'Trung niên', 'Trung niên', ['trung niên']], ['age', 'Cao tuổi', 'Cao tuổi', ['cao tuổi', 'lớn tuổi', 'người già']],
  ...color('shirt', SHIRTS, 'Áo', ['áo ', 'áo màu ', 'áo thun ', 'áo sơ mi ', 'áo khoác ']),
  ...yesNo('hat', 'đội mũ', ['đội ', 'có ', ''], ['mũ', 'nón']), ...yesNo('glasses', 'đeo kính', ['đeo ', 'có ', ''], ['mắt kính', 'kính']), ...yesNo('mask', 'khẩu trang', ['đeo ', 'có ', ''], ['khẩu trang']),
];
const SAY = { 'Ô tô': ['ô tô', 'oto', 'xe hơi', 'xe con'], 'Xe máy': ['xe máy', 'mô tô'], 'Xe container': ['xe container', 'container'], 'Xe khách': ['xe khách', 'xe buýt'] };
export const VEHICLE_WORDS = [
  ...VEHICLES.map((v) => ['type', v, v, SAY[v] ?? [v.toLowerCase()]]),
  ...color('pc', PLATE_COLORS, 'Biển', ['biển ', 'biển số ', 'biển màu ', 'biển số màu ']), ...color('color', COLORS, 'Xe màu', ['xe màu ', 'màu ', 'xe ', '']),
  ['dir', 'in', 'Đi vào', ['đi vào', 'xe vào', 'chiều vào']], ['dir', 'out', 'Đi ra', ['đi ra', 'xe ra', 'chiều ra']],
];
const SKIP = new Set('người một có mặc đeo mang và hoặc xe màu đi ở tại cái chiếc đang hãng loại biển số áo với của là đội tìm hay chứa'.split(' '));

/** Tách câu mô tả thành điều kiện. Trả về điều kiện hiểu được và các từ chưa hiểu. */
export function parseWords(text, words, plate) {
  let s = ` ${text.normalize('NFC').toLowerCase().replace(/[,.;:!?()]/g, ' ').replace(/\s+/g, ' ')} `; const raw = plain(s) === s; const key = (w) => ` ${raw ? plain(w) : w} `; const conds = [];
  if (plate) s = s.replace(/ (\d{2}[a-z][a-z0-9]?[-0-9]*|\d{3,6}) /g, (_, v) => { conds.push({ k: 'plate', v: v.replace(/-/g, ''), l: `Biển số có ${v.toUpperCase()}` }); return '  '; });
  const all = words.flatMap(([k, v, l, ws]) => ws.map((w) => ({ k, v, l, w: key(w) }))).sort((a, b) => b.w.length - a.w.length);
  all.forEach(({ k, v, l, w }) => { while (s.includes(w)) { if (!conds.some((c) => c.k === k && c.v === v)) conds.push({ k, v, l }); s = s.replace(w, ' | '); } });
  const skip = raw ? new Set([...SKIP].map(plain)) : SKIP; const left = s.split(/[\s|]+/).filter((w) => w && !skip.has(w));
  return { conds, left };
}
/** Số nhóm điều kiện mà một bản ghi đạt; nhiều giá trị cùng nhóm thì đạt một là đủ */
export function score(attrs, conds) {
  const by = {}; conds.forEach((c) => (by[c.k] ??= []).push(c)); const g = Object.entries(by);
  const hit = g.filter(([k, cs]) => cs.some((c) => (k === 'plate' ? (attrs.plate ?? '').includes(c.v) : attrs[k] === c.v))).map(([k]) => k); return { hit, n: g.length };
}
