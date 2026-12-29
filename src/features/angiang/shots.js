import c1 from './photos/cam-01.jpg';
import c2 from './photos/cam-02.jpg';
import c3 from './photos/cam-03.jpg';
import c4 from './photos/cam-04.jpg';
import c5 from './photos/cam-05.jpg';
import c6 from './photos/cam-06.jpg';
import c7 from './photos/cam-07.jpg';
import c8 from './photos/cam-08.jpg';
import c9 from './photos/cam-09.jpg';
import c10 from './photos/cam-10.jpg';
import { isCar, whoOf } from './data';

/** Ảnh camera dùng tạm, theo mã người. Bản thật lấy ảnh cắt khuôn mặt của từng lượt ở trường shot */
const CAM = { e5: c1, s4: c2, e2: c3, s5: c4, s6: c5, e7: c6, s2: c7, e10: c8, s1: c9, s3: c10 };
const SHIRT = { 'Trắng': '#e2e8f0', 'Đen': '#1f2937', 'Xanh dương': '#1d4ed8', 'Đỏ': '#b91c1c', 'Xám': '#6b7280', 'Vàng': '#d9a514', 'Xanh lá': '#15803d' };
const hash = (s) => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
/** Khuôn mặt vẽ minh họa theo đặc điểm camera ghi nhận, dùng khi chưa có ảnh chụp */
function draw(f) {
  const h = hash(whoOf(f)); const skin = ['#d9a982', '#c98f68', '#e3b893', '#b97f59'][h % 4]; const woman = f.sex === 'Nữ'; const hair = f.age === 'Cao tuổi' ? '#8b8f96' : ['#1c1917', '#292019', '#33251b'][(h >> 3) % 3]; const shirt = SHIRT[f.shirt] ?? '#6b7280'; const wide = 33 + (h % 5); const y = (h >> 4) % 4;
  const line = 'fill="none" stroke-linecap="round"';
  return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><defs><linearGradient id="b" x2="0" y2="1"><stop stop-color="#93a4b3"/><stop offset="1" stop-color="#5f6f7d"/></linearGradient><linearGradient id="s" x2="1"><stop stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></linearGradient></defs><rect width="160" height="160" fill="url(#b)"/><path d="M0 0h46v160H0z" fill="#fff" opacity=".07"/>
${woman ? `<path d="M36 74c0-36 18-54 44-54s44 18 44 54c0 24 4 40 2 56H34c-2-16 2-32 2-56z" fill="${hair}"/>` : ''}
<path d="M12 160c2-28 26-37 50-40h36c24 3 48 12 50 40z" fill="${shirt}"/><path d="M65 102h30v20c-6 11-24 11-30 0z" fill="${skin}"/><path d="M65 108c8 9 22 9 30 0v8c-8 8-22 8-30 0z" fill="#000" opacity=".16"/>
<ellipse cx="${80 - wide}" cy="76" rx="5" ry="9" fill="${skin}"/><ellipse cx="${80 + wide}" cy="76" rx="5" ry="9" fill="${skin}"/><path d="M${80 - wide} 66c0-26 14-38 ${wide}-38s${wide} 12 ${wide} 38c0 28-15 48-${wide} 48s-${wide}-20-${wide}-48z" fill="${skin}"/>
${woman ? `<path d="M${78 - wide} 78c0-30 12-40 ${wide + 6}-44 20 6 ${wide - 8} 22 ${wide - 4} 44 6-34-8-56-${wide}-56s-${wide + 6} 24-${wide + 2} 56z" fill="${hair}"/>` : `<path d="M${78 - wide} 68c-3-32 14-46 ${wide + 2}-46s${wide + 5} 14 ${wide + 2} 46c-4-8-5-18-10-24-14 6-38 6-52 0-5 6-6 16-10 24z" fill="${hair}"/>`}
<g fill="#211a17"><ellipse cx="66" cy="${74 + y / 2}" rx="4" ry="2.8"/><ellipse cx="94" cy="${74 + y / 2}" rx="4" ry="2.8"/></g><path d="M58 ${65 + y / 2}q8-4 15 0M87 ${65 + y / 2}q8-4 15 0" stroke="${hair}" stroke-width="${woman ? 2 : 3.2}" ${line}/>
<path d="M80 76q-5 11 1 13" stroke="#000" stroke-opacity=".28" stroke-width="2" ${line}/><path d="M70 ${99 + (y % 2)}q10 ${3 + y} 20 0" stroke="${woman ? '#a34a45' : '#7d4338'}" stroke-width="3" ${line}/>
${f.age === 'Cao tuổi' ? `<path d="M62 86q-3 7-1 11M98 86q3 7 1 11M66 48h28" stroke="#000" stroke-opacity=".2" stroke-width="1.6" ${line}/>` : ''}
${f.glasses === 'có' ? '<g fill="#fff" fill-opacity=".14" stroke="#1f2937" stroke-width="2.4"><rect x="54" y="66" width="22" height="17" rx="6"/><rect x="84" y="66" width="22" height="17" rx="6"/><path d="M76 72h8"/></g>' : ''}
${f.mask === 'có' ? `<path d="M${82 - wide} 84q${wide - 2}-11 ${2 * wide - 4} 0c0 20-14 31-${wide - 2} 31s-${wide - 2}-11-${wide - 2}-31z" fill="#dbe7ee"/><path d="M58 94h44M60 102h40" stroke="#9fb3c0" stroke-width="1.4"/>` : ''}
${f.hat === 'có' ? '<path d="M42 54c0-28 16-40 38-40s38 12 38 40z" fill="#334155"/><path d="M36 53c20-9 68-9 88 0-8 9-80 9-88 0z" fill="#1e293b"/>' : ''}
<rect width="160" height="160" fill="url(#s)"/></svg>`;
}
const PAINT = { 'Trắng': '#e8edf2', 'Đen': '#1f2937', 'Đỏ': '#b91c1c', 'Xanh dương': '#1d4ed8', 'Bạc': '#a8b3bf', 'Xám': '#6b7280' }; const PLATE = { 'Trắng': ['#fff', '#111827'], 'Vàng': ['#facc15', '#111827'], 'Xanh': ['#1d4ed8', '#fff'], 'Đỏ': ['#b91c1c', '#fff'] };
/** Hình phương tiện nhìn từ phía trước, vẽ theo loại xe, màu xe và biển số */
function drawCar({ plate, type, color, pc }) {
  const c = PAINT[color] ?? '#475569'; const [bg, ink] = PLATE[pc] ?? PLATE['Trắng']; const lamp = (x, y) => `<circle cx="${x}" cy="${y}" r="8" fill="#fef3c7" stroke="#334155" stroke-width="2"/>`; const wheel = (x) => `<rect x="${x}" y="112" width="20" height="26" rx="5" fill="#111827"/>`;
  const body = type === 'Xe máy' ? `<path d="M34 46h34M92 46h34" stroke="#1f2937" stroke-width="7" stroke-linecap="round"/><rect x="70" y="92" width="20" height="50" rx="9" fill="#111827"/><path d="M58 48q22-18 44 0l-6 52H64z" fill="${c}"/><circle cx="80" cy="62" r="11" fill="#fef3c7" stroke="#334155" stroke-width="2"/>`
    : /tải|container|khách/.test(type) ? `${wheel(30)}${wheel(110)}<rect x="24" y="16" width="112" height="106" rx="9" fill="${c}"/><rect x="33" y="28" width="94" height="42" rx="5" fill="#334155"/><path d="M42 28h22L48 70H33V44z" fill="#fff" opacity=".12"/>${lamp(40, 92)}${lamp(120, 92)}`
      : `${wheel(22)}${wheel(118)}<path d="M46 34h68l16 36H30z" fill="${c}"/><path d="M51 40h58l11 28H40z" fill="#334155"/><rect x="18" y="68" width="124" height="54" rx="13" fill="${c}"/><rect x="58" y="80" width="44" height="9" rx="4" fill="#1f2937" opacity=".55"/>${lamp(36, 86)}${lamp(124, 86)}`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="160" height="160" viewBox="0 0 160 160"><defs><linearGradient id="b" x2="0" y2="1"><stop stop-color="#93a4b3"/><stop offset="1" stop-color="#5f6f7d"/></linearGradient></defs><rect width="160" height="160" fill="url(#b)"/><path d="M0 128h160v32H0z" fill="#475569"/>${body}<rect x="39" y="98" width="82" height="22" rx="3" fill="${bg}" stroke="#111827" stroke-width="1.5"/><text x="80" y="114" text-anchor="middle" font-family="Arial, sans-serif" font-size="14" font-weight="700" fill="${ink}">${plate}</text></svg>`;
}
const made = new Map();
/** Ảnh camera chụp ở một lượt nhận diện: khuôn mặt, có cho cả người lạ, hoặc phương tiện */
export function shotOf(f) {
  if (!f) return undefined; if (isCar(f)) { const id = ['xe', f.plate, f.type, f.color, f.pc].join('|'); if (!f.shot && !made.has(id)) made.set(id, `data:image/svg+xml,${encodeURIComponent(drawCar(f))}`); return f.shot ?? made.get(id); }
  if (f.shot ?? CAM[f.emp]) return f.shot ?? CAM[f.emp];
  const key = [whoOf(f), f.sex, f.age, f.shirt, f.hat, f.glasses, f.mask].join('|'); if (!made.has(key)) made.set(key, `data:image/svg+xml,${encodeURIComponent(draw(f))}`); return made.get(key);
}
