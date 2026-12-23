import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { ChevronRight, ChevronsDownUp, ChevronsUpDown } from 'lucide-react';
import { SearchInput } from '@/components/ui/Field';
import { EmptyState } from '@/components/ui/EmptyState';
import { FOCUS, ICON_TONE, PANEL, Pill, SELECT } from './parts';
import { Select } from './Select';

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

// Đường nối từ nút cha: vạch dọc chạy suốt, vạch ngang chỉ vào từng nút con, dừng ở nút con cuối
const BRANCH = 'relative before:absolute before:left-0 before:top-0 before:h-full before:w-px before:bg-line-strong last:before:h-[var(--elbow)] after:absolute after:left-0 after:top-[var(--elbow)] after:h-px after:bg-line-strong';

/** Cấp thấp nhất (phòng, sân, xe, bài thi): dòng gọn nằm trong khung của nút cha */
function Leaf({ node, active, onSelect }) {
  return (
    <li className={clsx(BRANCH, 'py-0.5 pl-5 [--elbow:24px] after:w-4')}>
      <button type="button" onClick={() => onSelect(node.id)} aria-current={active || undefined}
        className={clsx(FOCUS, 'flex min-h-[44px] w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left transition-colors', active ? 'bg-brand/10 ring-1 ring-brand/40' : 'hover:bg-bg-muted')}>
        <span className={clsx('grid h-7 w-7 shrink-0 place-items-center rounded-md', ICON_TONE[node.tone])}><node.icon size={15} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className={clsx('block text-[13.5px] leading-snug', active ? 'font-semibold text-brand-primary dark:text-ioc-accent' : 'text-ink')}>{node.label}</span>
          {node.sub && <span className="block text-[12.5px] leading-snug text-ink-soft">{node.sub}</span>}
        </span>
        {/* Trạng thái bình thường chỉ cần một chấm, để nhãn chữ cho chỗ cần chú ý */}
        {node.badge && (node.badge.tone === 'success'
          ? <span className="mr-1 h-2 w-2 shrink-0 rounded-full bg-emerald-500" title={node.badge.label}><span className="sr-only">{node.badge.label}</span></span>
          : <Pill tone={node.badge.tone}>{node.badge.label}</Pill>)}
        {node.count && <span className="shrink-0 text-[12.5px] tabular-nums text-ink-soft">{node.count}</span>}
      </button>
    </li>
  );
}

/** Nút có cấp dưới. Gốc chứa các nhóm khác thì là dải màu, còn lại là khung bao lấy các dòng con. */
function Node({ node, depth, isOpen, toggle, selected, onSelect }) {
  const active = selected === node.id;
  if (node.leaf) return <Leaf node={node} active={active} onSelect={onSelect} />;
  const hasChildren = node.children.length > 0;
  const open = hasChildren && isOpen(node.id);
  const isRoot = depth === 0 && node.children.some((c) => !c.leaf);
  const head = (
    <div className={clsx('flex items-center transition-colors', isRoot && 'rounded-xl', isRoot ? (active ? 'bg-brand/15 ring-1 ring-brand' : 'bg-brand/10 hover:bg-brand/15') : active ? 'bg-brand/10' : 'hover:bg-bg-muted')}>
      {hasChildren ? (
        <button type="button" onClick={() => toggle(node.id)} aria-expanded={open} aria-label={`${open ? 'Thu gọn' : 'Mở'} ${node.label}`} className={clsx(FOCUS, 'grid h-12 w-9 shrink-0 place-items-center rounded-lg text-ink-soft hover:text-ink')}>
          <ChevronRight size={18} className={clsx('transition-transform motion-reduce:transition-none', open && 'rotate-90')} aria-hidden />
        </button>
      ) : <span className="w-9 shrink-0" />}
      <button type="button" onClick={() => onSelect(node.id)} aria-current={active || undefined} className={clsx(FOCUS, 'flex min-h-[60px] min-w-0 flex-1 items-center gap-2.5 rounded-lg py-2 pr-2.5 text-left')}>
        <span className={clsx('grid h-9 w-9 shrink-0 place-items-center rounded-lg', isRoot ? 'bg-brand-primary text-white' : ICON_TONE[node.tone])}><node.icon size={19} aria-hidden /></span>
        <span className="min-w-0 flex-1">
          <span className={clsx('block font-semibold leading-snug text-ink', isRoot ? 'text-[15.5px]' : 'text-[14.5px]')}>{node.label}</span>
          {node.type && <span className="mt-0.5 block text-[12.5px] leading-snug text-ink-soft">{node.type}</span>}
          <span className="mt-0.5 flex flex-wrap items-center justify-between gap-x-1 gap-y-1">
            <span className="text-[12.5px] leading-snug text-ink-soft">{node.sub}</span>
            {node.badge && !isRoot && <Pill tone={node.badge.tone}>{node.badge.label}</Pill>}
          </span>
        </span>
      </button>
    </div>
  );
  const children = open && node.children.map((c) => <Node key={c.id} {...{ node: c, depth: depth + 1, isOpen, toggle, selected, onSelect }} />);
  if (isRoot) return <li>{head}{open && <ul className="ml-[18px] flex flex-col">{children}</ul>}</li>;
  return (
    <li className={clsx(depth > 0 && clsx(BRANCH, 'pl-5 pt-2.5 [--elbow:40px] after:w-5'))}>
      <div className={clsx('overflow-hidden rounded-xl border bg-bg-card', active ? 'border-brand' : open ? 'border-line-strong' : 'border-line')}>
        {head}
        {open && <ul className="ml-[53px] border-line pb-2 pr-2">{children}</ul>}
      </div>
    </li>
  );
}

/**
 * Cây sơ đồ tổ chức dùng chung.
 * nodes: [{ id, label, type?, sub?, icon, tone, status?, badge?: {label, tone}, count?, children? }]
 * status + onStatus + statusOptions: ô lọc trạng thái trên cây. Bỏ statusOptions nếu bộ lọc nằm ngoài cây.
 */
export function OrgTree({ title, nodes, selected, onSelect, searchPlaceholder, status, onStatus, statusOptions, initialOpen = [], className }) {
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

  // Khi tìm kiếm, cây tự mở để thấy kết quả; người dùng vẫn thu gọn từng nhánh được
  const isOpen = (id) => (q ? !closedInSearch.has(id) : opened.has(id));
  const flip = (setter) => (id) => setter((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });
  const toggle = flip(q ? setClosedInSearch : setOpened);
  const parents = parentIds(shown);
  const allOpen = parents.length > 0 && parents.every(isOpen);
  const flipAll = () => {
    if (q) setClosedInSearch(new Set(allOpen ? parents : []));
    else setOpened(new Set(allOpen ? [] : parentIds(nodes)));
  };
  const FlipIcon = allOpen ? ChevronsDownUp : ChevronsUpDown;

  return (
    <section className={clsx(PANEL, 'min-w-0', className)} aria-label={title}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line py-2 pl-4 pr-2">
        <h2 className="text-[12px] font-bold uppercase tracking-wide text-ink-soft">{title}</h2>
        <button type="button" onClick={flipAll} disabled={!parents.length} className={clsx(FOCUS, 'inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium text-brand-primary transition-colors enabled:hover:bg-brand/10 disabled:opacity-45 dark:text-ioc-accent')}>
          <FlipIcon size={16} aria-hidden />{allOpen ? 'Thu gọn' : 'Mở tất cả'}
        </button>
      </header>
      <div className="flex gap-2 px-4 pt-4">
        <SearchInput value={query} onChange={(v) => { setQuery(v); setClosedInSearch(new Set()); }} placeholder={searchPlaceholder} className="min-w-0 flex-1 [&_input]:!text-[13px]" />
        {statusOptions && (
          <Select aria-label="Lọc trạng thái" value={status} onChange={onStatus} placeholder="Tất cả trạng thái" options={statusOptions} className={clsx(SELECT, 'shrink-0')} />
        )}
      </div>
      {shown.length ? (
        <ul className="flex flex-col gap-2.5 p-4">
          {shown.map((n) => <Node key={n.id} {...{ node: n, depth: 0, isOpen, toggle, selected, onSelect }} />)}
        </ul>
      ) : <EmptyState title="Không có kết quả" description="Thử từ khóa khác hoặc bỏ bớt bộ lọc." />}
    </section>
  );
}
