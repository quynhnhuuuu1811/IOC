import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { EmptyState } from '@/components/ui/EmptyState';
import { FOCUS, ICON_TONE, Pill } from './parts';
import { TreeArrow, TreeBar } from './treeParts';
import { PER_PAGE, Pager } from './Pager';
import { SearchFilter, SelectFilter } from './filters';

const fold = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'd');

/**
 * Giữ nút khớp cả từ khóa lẫn trạng thái, cùng các nút cha của nó. Nút cha khớp từ khóa thì giữ các con.
 * Nút không có `status` (vd bài thi) theo kết quả lọc của nút cha.
 */
function filterTree(nodes, query, status, parentText = false, parentStatus = true) {
  return nodes.flatMap((node) => {
    const text = parentText || fold(`${node.label} ${node.type ?? ''} ${node.sub ?? ''}`).includes(query);
    const matchStatus = !status || (node.status === undefined ? parentStatus : node.status === status);
    const children = filterTree(node.children ?? [], query, status, text, matchStatus);
    return children.length || (text && matchStatus) ? [{ ...node, leaf: !node.children, children }] : [];
  });
}
/** Các nút cha của một nút, từ gốc xuống; undefined nếu không có nút đó */
function pathTo(nodes, id, path = []) {
  for (const n of nodes) {
    const found = n.id === id ? path : pathTo(n.children ?? [], id, [...path, n.id]);
    if (found) return found;
  }
  return undefined;
}
const parentIds = (nodes) => nodes.flatMap((n) => (n.children?.length ? [n.id, ...parentIds(n.children)] : []));

const BADGE = 'shrink-0 !px-2 !py-0 !text-[0.6875rem] !leading-[1rem]';

/**
 * Một dòng của cây. Kích thước theo trang Cây tổ chức (features/org/HierarchyPage): mọi cấp cùng chiều cao, cỡ chữ và độ đậm,
 * chỉ khác nhau ở độ thụt lề. Dùng cỡ chữ theo rem để đổi theo cỡ chữ gốc như trang đó.
 */
function Node({ node, depth, isOpen, toggle, selected, onSelect }) {
  const active = selected === node.id;
  const hasChildren = node.children.length > 0;
  const open = hasChildren && isOpen(node.id);
  const isRoot = depth === 0 && node.children.some((c) => !c.leaf);
  const badge = !isRoot && node.badge; // gốc bao các nhóm khác thì không cần nhãn trạng thái
  // Phòng, sân, xe đang bình thường chỉ cần một chấm, để nhãn chữ cho chỗ cần chú ý
  const status = badge && (node.leaf && badge.tone === 'success'
    ? <span className="h-2 w-2 shrink-0 rounded-full bg-emerald-500" title={badge.label}><span className="sr-only">{badge.label}</span></span>
    : <Pill tone={badge.tone} className={BADGE}>{badge.label}</Pill>);
  return (
    <li>
      <div style={{ paddingLeft: `${depth * 16 + 8}px` }}
        className={clsx('relative flex min-h-[3.107rem] min-w-0 items-center gap-2 rounded-xl border py-1 pr-2.5 transition-colors', active ? 'border-sky-200 bg-sky-50 shadow-2xs dark:border-sky-800/80 dark:bg-ioc-accent-bg' : 'border-transparent hover:bg-slate-100/80 dark:hover:bg-ioc-panel2')}>
        {hasChildren ? (
          <button type="button" onClick={() => toggle(node.id)} aria-expanded={open} aria-label={`${open ? 'Thu gọn' : 'Mở'} ${node.label}`} className={clsx(FOCUS, 'relative z-[1] grid h-5 w-5 shrink-0 cursor-pointer place-items-center rounded-md text-slate-700 transition-colors before:absolute before:-inset-1.5 hover:text-slate-900 dark:text-ioc-muted dark:hover:text-ioc-text')}>
            <TreeArrow open={open} />
          </button>
        ) : <span className="w-5 shrink-0" />}
        {/* after: bấm chỗ nào trên dòng cũng chọn được mục. Mục có nhánh con thì mở ra, bấm lại mục đang chọn thì thu gọn. */}
        <button type="button" onClick={() => { onSelect(node.id); if (hasChildren && (active || !open)) toggle(node.id); }} aria-current={active || undefined} title={[node.label, node.sub].filter(Boolean).join('\n')} className={clsx(FOCUS, 'flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg text-left after:absolute after:inset-0')}>
          <span className={clsx('shrink-0 rounded-lg p-1.5', ICON_TONE[node.tone])}><node.icon size={15} aria-hidden /></span>
          <span className="min-w-0 flex-1">
            <span className="flex min-w-0 items-center justify-between gap-2"><span className="truncate text-sm font-bold text-slate-900 dark:text-ioc-text">{node.label}</span>{status}</span>
            {node.sub && <span className="block truncate text-xs font-medium text-slate-500 dark:text-ioc-muted">{node.sub}</span>}
          </span>
          {node.count && <span className="shrink-0 text-xs font-medium tabular-nums text-slate-500 dark:text-ioc-muted">{node.count}</span>}
        </button>
      </div>
      {open && <ul className="mt-1 space-y-1">{node.children.map((c) => <Node key={c.id} {...{ node: c, depth: depth + 1, isOpen, toggle, selected, onSelect }} />)}</ul>}
    </li>
  );
}

// Cây lấp đầy khung để thanh phân trang luôn nằm ở đáy, dài hơn thì cuộn bên trong
const LIST_HEIGHT = 'xl:h-0 xl:min-h-[max(20rem,calc(100vh-20rem))] xl:flex-1';

/**
 * Cây sơ đồ tổ chức dùng chung. Không có khung riêng, đặt vào một vùng của khung chung (PANEL).
 * nodes: [{ id, label, type? (chỉ để tìm kiếm), sub?, icon, tone, status?, badge?: {label, tone}, count?, children? }]
 * Chia trang theo mục cấp đầu (vd kỳ thi). underRoot: cây có một gốc bao tất cả thì chia trang theo các con của gốc (vd cơ sở). noun: tên gọi các mục đó.
 * status + onStatus + statusOptions: ô lọc trạng thái trên cây. Bỏ statusOptions nếu bộ lọc nằm ngoài cây.
 */
export function OrgTree({ title, nodes, selected, onSelect, searchPlaceholder, status, onStatus, statusOptions, initialOpen = [], noun, underRoot = false, className }) {
  const [query, setQuery] = useState('');
  const [opened, setOpened] = useState(() => new Set(initialOpen));
  const [closedInSearch, setClosedInSearch] = useState(() => new Set());
  // Mục được chọn từ ngoài cây (bảng, thông báo) thì mở nhánh chứa nó
  useEffect(() => {
    const parent = pathTo(nodes, selected);
    if (parent?.length) setOpened((s) => new Set([...s, ...parent]));
  }, [selected]);
  const q = fold(query.trim());
  const shown = useMemo(() => filterTree(nodes, q, status), [nodes, q, status]);

  const [page, setPage] = useState(1);
  const items = underRoot ? shown[0]?.children ?? [] : shown;
  const pages = Math.max(1, Math.ceil(items.length / PER_PAGE));
  const now = Math.min(page, pages);
  const onPage = items.slice((now - 1) * PER_PAGE, now * PER_PAGE);
  const visible = underRoot ? shown.map((root) => ({ ...root, children: onPage })) : onPage;
  const showSelected = () => {
    const top = [...pathTo(shown, selected) ?? [], selected][underRoot ? 1 : 0];
    setPage(Math.floor(Math.max(0, items.findIndex((n) => n.id === top)) / PER_PAGE) + 1);
  };
  // Danh sách đổi do tìm hoặc lọc: tìm thì về trang đầu, còn lại thì mở trang có mục đang chọn
  useEffect(() => { if (q) setPage(1); else showSelected(); }, [items.map((n) => n.id).join()]);
  useEffect(showSelected, [selected]);

  // Khi tìm kiếm, cây tự mở để thấy kết quả; người dùng vẫn thu gọn từng nhánh được
  const isOpen = (id) => (q ? !closedInSearch.has(id) : opened.has(id));
  const flip = (setter) => (id) => setter((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const toggle = flip(q ? setClosedInSearch : setOpened);
  const parents = parentIds(shown);
  const openAll = () => (q ? setClosedInSearch(new Set()) : setOpened(new Set(parentIds(nodes))));
  const allOpen = parents.every(isOpen);
  const allClosed = !parents.some(isOpen);
  const closeAll = () => (q ? setClosedInSearch(new Set(parents)) : setOpened(new Set()));

  return (
    <section className={clsx('flex h-full min-w-0 flex-col', className)} aria-label={title}>
      <div className="shrink-0 border-b border-slate-200/80 p-2.5 dark:border-ioc-border">
        <div className="flex items-center gap-2">
          <SearchFilter hideLabel value={query} onChange={(v) => { setQuery(v); setClosedInSearch(new Set()); }} placeholder={searchPlaceholder} className="min-w-0 flex-1" />
          {statusOptions && (
            <SelectFilter hideLabel label="Lọc trạng thái" value={status} onChange={onStatus} all="Tất cả trạng thái" options={statusOptions} className="w-[11.5rem] shrink-0" />
          )}
        </div>
      </div>
      <TreeBar title={`${title} (${items.length})`} onOpen={openAll} onClose={closeAll} {...{ allOpen, allClosed }} />
      {shown.length ? (
        <ul key={now} className={clsx('space-y-1 overflow-y-auto p-2', LIST_HEIGHT)}>
          {visible.map((n) => <Node key={n.id} {...{ node: n, depth: 0, isOpen, toggle, selected, onSelect }} />)}
        </ul>
      ) : <div className={LIST_HEIGHT}><EmptyState title="Không có kết quả" description="Thử từ khóa khác hoặc bỏ bớt bộ lọc." /></div>}
      {items.length > 0 && <div className="mt-auto shrink-0"><Pager compact noun={noun} page={now} total={items.length} onChange={setPage} /></div>}
    </section>
  );
}
