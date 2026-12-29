import { setDb } from './store';

/* Các sơ đồ quan hệ. Mỗi mục trong sơ đồ là một lượt nhận diện (mã mục = mã lượt), không phải một người, vì chưa chắc hai ảnh là cùng một người.
   Sơ đồ giữ các lượt đã kéo vào, vị trí và lúc sửa gần nhất (t); mối quan hệ (links) dùng chung cho mọi sơ đồ. */

/** Sơ đồ đang mở: { nodes, links } */
export const boardOf = ({ board }) => ({ nodes: board.charts.find((c) => c.id === board.cur).nodes, links: board.links });
export const linksIn = ({ nodes }, links) => links.filter((l) => [l.a, l.b].every((id) => nodes.some((n) => n.id === id)));
export const nameOf = (chart) => `Sơ đồ ${chart.id}`;
/** Các sơ đồ đã có lượt nào đó, mới nhất ở trên */
export const chartsOf = ({ board }) => board.charts.filter((c) => c.nodes.length).reverse();

/** Những lượt đã được nối ở một sơ đồ bất kỳ, tới khi bị xóa khỏi khối */
export const joinedIn = ({ board }) => new Set(board.charts.flatMap((c) => c.nodes.filter((n) => n.joined).map((n) => n.id)));
const has = (l, id) => l.a === id || l.b === id;
/** Đánh dấu lượt đã nối. Lượt kia bị xóa khỏi khối thì lượt còn lại vẫn tính là đã nối; bỏ mối quan hệ thì không */
const mark = (c, links) => { const here = linksIn(c, links); return { ...c, nodes: c.nodes.map((n) => ({ ...n, joined: here.some((l) => has(l, n.id)) || (Boolean(n.joined) && links.some((l) => has(l, n.id))) })) }; };

/** Sửa sơ đồ đang mở. f nhận { nodes, links } và trả về phần thay đổi */
export const putBoard = (f) => setDb((s) => {
  const { nodes, links = s.board.links } = f(boardOf(s));
  return { board: { ...s.board, links, charts: s.board.charts.map((c) => mark(c.id === s.board.cur ? { ...c, nodes: nodes ?? c.nodes, t: Date.now() } : c, links)) } };
});
// sơ đồ trống thì không giữ lại khi chuyển đi
const open = (board, id, charts = board.charts) => { const kept = charts.filter((c) => c.nodes.length); return { ...board, cur: id, charts: kept.some((c) => c.id === id) ? kept : [...kept, { id, nodes: [] }] }; };
const nextId = (board) => Math.max(0, ...board.charts.filter((c) => c.nodes.length).map((c) => c.id)) + 1;
export const openChart = (id) => setDb((s) => ({ board: open(s.board, id) }));
export const newChart = () => setDb((s) => ({ board: open(s.board, nextId(s.board)) }));
export const removeChart = (id) => setDb((s) => { const charts = s.board.charts.filter((c) => c.id !== id); return { board: open(s.board, s.board.cur === id ? nextId(s.board) : s.board.cur, charts) }; });
