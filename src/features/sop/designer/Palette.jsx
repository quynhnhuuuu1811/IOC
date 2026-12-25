import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Search, ChevronDown, ChevronUp, Lock } from 'lucide-react';
import { catalog, PALETTE } from './workflowUtils';
import { NODE_ICONS } from './StepNode';

/** Thanh khối nổi dưới canvas: tìm khối, lọc theo nhóm, kéo thả hoặc bấm để thêm. */
export default function Palette({ canEdit, onAdd }) {
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('ALL');
  const [open, setOpen] = useState(true);
  const groups = useMemo(() => {
    const s = q.trim().toLowerCase();
    return PALETTE.map((g) => ({ ...g, types: g.types.filter((t) => !s || catalog[t].ten.toLowerCase().includes(s) || g.nhom.toLowerCase().includes(s)) }))
      .filter((g) => g.types.length && (group === 'ALL' || g.nhom === group));
  }, [q, group]);
  const total = PALETTE.reduce((n, g) => n + g.types.length, 0);

  if (!canEdit) {
    return (
      <div role="status" className="absolute bottom-3.5 left-1/2 z-20 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-500 shadow-lg dark:border-slate-700 dark:bg-slate-900 dark:text-slate-400">
        <Lock className="h-3.5 w-3.5" />Chế độ xem chỉ đọc — bấm “Chỉnh sửa” để thay đổi sơ đồ
      </div>
    );
  }
  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="absolute bottom-3.5 left-1/2 z-20 inline-flex min-h-9 -translate-x-1/2 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-sm font-semibold shadow-lg dark:border-slate-700 dark:bg-slate-900">
        <ChevronUp className="h-4 w-4" />Khối<span className="grid h-[17px] min-w-[17px] place-items-center rounded-full bg-slate-100 px-1.5 text-2xs text-slate-600 dark:text-slate-300 dark:bg-slate-800">{total}</span>
      </button>
    );
  }
  return (
    <div className="absolute bottom-3.5 left-1/2 z-20 w-[min(860px,calc(100%-150px))] -translate-x-1/2 rounded-[14px] border border-slate-200 bg-white px-3 pb-2 pt-2 shadow-xl dark:border-slate-700 dark:bg-slate-900">
      <div className="flex items-center gap-2 border-b border-slate-100 pb-2 dark:border-slate-800">
        <Search className="h-4 w-4 text-slate-500 dark:text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm khối — gõ / để mở nhanh" aria-label="Tìm khối" className="flex-1 bg-transparent text-sm text-slate-900 placeholder-slate-500 outline-none dark:text-slate-100" />
        <button type="button" onClick={() => setOpen(false)} aria-label="Thu gọn" className="rounded p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><ChevronDown className="h-3.5 w-3.5" /></button>
      </div>
      <div className="flex flex-wrap gap-1.5 py-2">
        {[{ nhom: 'ALL', label: 'Tất cả', n: total }, ...PALETTE.map((g) => ({ nhom: g.nhom, label: g.nhom, n: g.types.length }))].map((g) => (
          <button key={g.nhom} type="button" onClick={() => setGroup(g.nhom)}
            className={clsx('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-sm font-medium',
              group === g.nhom ? 'border-slate-900 bg-slate-900 text-white dark:border-slate-100 dark:bg-slate-100 dark:text-slate-900' : 'border-slate-200 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800')}>
            {g.label}<span className={clsx('rounded-full px-1.5 text-2xs', group === g.nhom ? 'bg-white/20' : 'bg-slate-100 dark:bg-slate-800')}>{g.n}</span>
          </button>
        ))}
      </div>
      <div className="grid max-h-40 grid-cols-1 gap-x-5 gap-y-2 overflow-y-auto border-t border-slate-100 pt-2 dark:border-slate-800 md:grid-cols-2">
        {groups.map((g) => (
          <div key={g.nhom}>
            <div className="mb-1.5 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{g.nhom}</div>
            <div className="flex flex-wrap gap-1.5">
              {g.types.map((t) => {
                const Icon = NODE_ICONS[t];
                return (
                  <button key={t} type="button" draggable onClick={() => onAdd(t)}
                    onDragStart={(e) => { e.dataTransfer.setData('application/sop-node', t); e.dataTransfer.effectAllowed = 'move'; }}
                    className="inline-flex cursor-grab items-center gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 hover:border-sky-400 hover:bg-sky-50 active:cursor-grabbing dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:hover:bg-slate-800">
                    <span className="flex h-[18px] w-[18px] items-center justify-center rounded" style={{ background: catalog[t].mau }}><Icon className="h-3 w-3 text-white" strokeWidth={2.5} /></span>
                    {catalog[t].ten}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p className="pt-1.5 text-center text-xs text-slate-500 dark:text-slate-400">Kéo khối vào khung hoặc bấm để thêm · kéo từ chấm phải sang chấm trái để nối</p>
    </div>
  );
}
