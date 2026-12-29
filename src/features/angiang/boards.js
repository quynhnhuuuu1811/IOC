import { setDb, log } from './store';

/* Các sơ đồ quan hệ. Mỗi mục trong sơ đồ là một lượt nhận diện của người hoặc phương tiện (mã mục = mã lượt), không phải một người, vì chưa chắc hai ảnh là cùng một người.
   cur là sơ đồ đang làm trong khối, charts là các sơ đồ đã bấm Lưu khối. Mỗi sơ đồ giữ các lượt, vị trí và mối quan hệ (links) của riêng nó.
   dirty: có thay đổi chưa lưu; n: số thứ tự lần mở, đổi mỗi khi khối chuyển sang sơ đồ khác. */

/** Người và phương tiện có khối và danh sách sơ đồ riêng; look.kind là bên đang mở */
const sideOf = (db) => db.look?.kind ?? 'person';
export const boardIn = (db) => db.boards[sideOf(db)];
const setBoard = (f) => setDb((s) => ({ boards: { ...s.boards, [sideOf(s)]: f(boardIn(s)) } }));
/** Sơ đồ đang làm: { nodes, links } */
export const boardOf = (db) => boardIn(db).cur;
export const linksIn = ({ nodes, links }) => links.filter((l) => [l.a, l.b].every((id) => nodes.some((n) => n.id === id)));
export const SAME = 'Cùng một người'; export const SAME_CAR = 'Cùng một xe';
/** Số đối tượng trong sơ đồ: mỗi ảnh là một đối tượng, các ảnh nối "Cùng một người" hoặc "Cùng một xe" tính là một */
export const countPeople = (c) => { const group = new Map(c.nodes.map((n) => [n.id, n.id])); linksIn(c).filter((l) => l.text === SAME || l.text === SAME_CAR).forEach((l) => { const [a, b] = [group.get(l.a), group.get(l.b)]; group.forEach((g, id) => { if (g === b) group.set(id, a); }); }); return new Set(group.values()).size; };
export const nameOf = (chart) => `Sơ đồ ${chart.id}`;
export const isSaved = (db, id) => boardIn(db).charts.some((c) => c.id === id);
/** Sơ đồ đang làm có phần sẽ mất nếu chuyển đi mà không lưu */
export const isUnsaved = (db) => { const { id, nodes, dirty } = boardOf(db); return Boolean(dirty) && (nodes.length > 0 || isSaved(db, id)); };

/** Những lượt đã được nối ở một sơ đồ bất kỳ, tới khi bị xóa khỏi khối */
export const joinedIn = (db) => { const { cur, charts } = boardIn(db); return new Set([cur, ...charts.filter((c) => c.id !== cur.id)].flatMap((c) => c.nodes.filter((n) => n.joined).map((n) => n.id))); };
const has = (l, id) => l.a === id || l.b === id;
/** Đánh dấu lượt đã nối. Lượt kia bị xóa khỏi khối thì lượt còn lại vẫn tính là đã nối; bỏ mối quan hệ thì không */
const mark = (c) => { const here = linksIn(c); return { ...c, nodes: c.nodes.map((n) => ({ ...n, joined: here.some((l) => has(l, n.id)) || (Boolean(n.joined) && c.links.some((l) => has(l, n.id))) })) }; };

/** Sửa sơ đồ đang làm. f nhận { nodes, links } và trả về phần thay đổi */
export const putBoard = (f) => setBoard((board) => ({ ...board, cur: { ...mark({ ...board.cur, ...f(board.cur) }), dirty: true } }));
const show = (board, chart, charts = board.charts) => ({ cur: { ...(chart ?? { id: Math.max(0, ...charts.map((c) => c.id)) + 1, nodes: [], links: [] }), dirty: false, n: (board.cur.n ?? 0) + 1 }, charts });
export const openChart = (id) => setBoard((board) => show(board, board.charts.find((c) => c.id === id)));
export const newChart = () => setBoard((board) => show(board));
/** Lưu sơ đồ đang làm vào danh sách, đã có thì ghi đè */
export const saveChart = () => { let cur; setBoard((board) => {
  cur = board.cur; const next = { id: cur.id, nodes: cur.nodes, links: cur.links, t: Date.now() }; const old = board.charts.some((c) => c.id === cur.id);
  return { cur: { ...cur, dirty: false }, charts: old ? board.charts.map((c) => (c.id === cur.id ? next : c)) : [next, ...board.charts] };
}); log('config', 'Sơ đồ quan hệ', `Lưu ${nameOf(cur).toLowerCase()} gồm ${cur.nodes.length} lượt`, 'PUT', `/api/v1/charts/${cur.id}`); };
export const removeChart = (id) => { setBoard((board) => { const charts = board.charts.filter((c) => c.id !== id); return board.cur.id === id ? show(board, null, charts) : { ...board, charts }; }); log('config', 'Sơ đồ quan hệ', `Xóa sơ đồ ${id}`, 'DELETE', `/api/v1/charts/${id}`); };
