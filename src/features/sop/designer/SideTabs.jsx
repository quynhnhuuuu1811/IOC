import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Play, RotateCcw, CheckCircle2, Circle } from 'lucide-react';
import { INCIDENT_GROUPS, STATUSES, catalog, outPorts } from './workflowUtils';

const INPUT = 'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-500 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
const LABEL = 'mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300';
const BOX = 'mx-auto w-full max-w-3xl rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900';

/** Tab "Thông tin": mã, tên, nhóm sự cố, mã sự kiện kích hoạt, SLA, ghi chú. */
export function InfoTab({ meta, setMeta, canEdit }) {
  const set = (k) => (e) => setMeta({ ...meta, [k]: e.target.value });
  return (
    <div className="h-full overflow-y-auto p-6">
      <div className={clsx(BOX, 'grid gap-4 sm:grid-cols-2')}>
        <label><span className={LABEL}>Mã quy trình</span><input className={INPUT} value={meta.ma ?? ''} disabled={!canEdit} onChange={set('ma')} /></label>
        <label><span className={LABEL}>Nhóm sự cố</span>
          <select className={INPUT} value={meta.nhomSuCo ?? ''} disabled={!canEdit} onChange={set('nhomSuCo')}>{INCIDENT_GROUPS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select></label>
        <label className="sm:col-span-2"><span className={LABEL}>Tên quy trình</span><input className={INPUT} value={meta.ten ?? ''} disabled={!canEdit} onChange={set('ten')} /></label>
        <label className="sm:col-span-2"><span className={LABEL}>Mã sự kiện kích hoạt (trigger_event_types)</span>
          <input className={INPUT} value={(meta.trigger_event_types ?? []).join(', ')} disabled={!canEdit} placeholder="VD: FIRE, SMOKE, FIRE_DETECTION"
            onChange={(e) => setMeta({ ...meta, trigger_event_types: e.target.value.split(',').map((s) => s.trim().toUpperCase()).filter(Boolean) })} />
          <span className="mt-1 block text-2xs text-slate-500 dark:text-slate-400">Đồng bộ vào khối Bắt đầu khi Lưu / Ban hành</span></label>
        <label className="sm:col-span-2"><span className={LABEL}>Cam kết SLA</span><input className={INPUT} value={meta.sla ?? ''} disabled={!canEdit} onChange={set('sla')} /></label>
        <label className="sm:col-span-2"><span className={LABEL}>Ghi chú / mô tả</span><textarea rows={3} className={INPUT} value={meta.ghiChu ?? ''} disabled={!canEdit} onChange={set('ghiChu')} /></label>
      </div>
    </div>
  );
}

const GD = { mo: 'bg-sky-500', lam: 'bg-amber-500', cho: 'bg-indigo-500', xong: 'bg-emerald-500', huy: 'bg-rose-500' };

/** Tab "Chuỗi trạng thái": chọn các trạng thái hồ sơ mà quy trình đi qua. */
export function StatusTab({ meta, setMeta, canEdit, nodes }) {
  const chain = meta.chuoiTS ?? [];
  const used = new Set(nodes.map((n) => n.data.datTS).filter(Boolean));
  const toggle = (id) => setMeta({ ...meta, chuoiTS: chain.includes(id) ? chain.filter((x) => x !== id) : [...chain, id] });
  return (
    <div className="h-full overflow-y-auto p-6">
      <div className={BOX}>
        <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">Các trạng thái hồ sơ sự cố đi qua trong quy trình. Trạng thái được khối dùng (cột phải) phải nằm trong chuỗi.</p>
        <ol className="grid gap-2 sm:grid-cols-2">
          {STATUSES.map((s) => (
            <li key={s.id}>
              <label className={clsx('flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm', chain.includes(s.id) ? 'border-sky-300 bg-sky-50 dark:border-sky-700 dark:bg-sky-900/30' : 'border-slate-200 dark:border-slate-700')}>
                <input type="checkbox" className="accent-sky-600" checked={chain.includes(s.id)} disabled={!canEdit} onChange={() => toggle(s.id)} />
                <span className={clsx('h-2 w-2 rounded-full', GD[s.gd])} />
                <span className="flex-1 font-medium text-slate-900 dark:text-slate-100">{s.ten}{s.ketThuc && <span className="ml-1 text-xs text-slate-500 dark:text-slate-400">(kết thúc)</span>}</span>
                {chain.includes(s.id) && <span className="font-mono text-xs text-sky-700 dark:text-sky-300">#{chain.indexOf(s.id) + 1}</span>}
                {used.has(s.id) && <span className="rounded bg-slate-100 px-1.5 text-2xs font-semibold text-slate-600 dark:text-slate-300 dark:bg-slate-800">đang dùng</span>}
              </label>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** Tab "Chạy thử": đi từng bước theo sơ đồ, chọn nhánh tại điểm rẽ (mô phỏng phía trình duyệt). */
export function TrialTab({ nodes, edges }) {
  const start = useMemo(() => nodes.find((n) => n.data.type === 'start'), [nodes]);
  const [path, setPath] = useState([]);
  const current = path.length ? nodes.find((n) => n.id === path[path.length - 1]) : null;
  const next = (port) => {
    const e = edges.find((x) => x.source === current.id && (x.sourceHandle ?? 'o') === port);
    if (e) setPath([...path, e.target]);
  };
  const ports = current ? outPorts(current.data.type, current.data.ps) : [];
  return (
    <div className="h-full overflow-y-auto p-6">
      <div className={BOX}>
        <div className="mb-4 flex items-center gap-2">
          <button type="button" disabled={!start} onClick={() => setPath([start.id])} className="inline-flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-50"><Play className="h-3.5 w-3.5" />Bắt đầu chạy thử</button>
          {path.length > 0 && <button type="button" onClick={() => setPath([])} className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold dark:border-slate-700"><RotateCcw className="h-3.5 w-3.5" />Đặt lại</button>}
          <span className="text-xs text-slate-500 dark:text-slate-400">Mô phỏng trong trình duyệt — không gửi thông báo thật.</span>
        </div>
        <ol className="space-y-2">
          {path.map((id, i) => {
            const n = nodes.find((x) => x.id === id);
            const last = i === path.length - 1;
            return (
              <li key={`${id}-${i}`} className={clsx('flex items-center gap-2.5 rounded-lg border px-3 py-2 text-sm', last ? 'border-sky-300 bg-sky-50 dark:border-sky-700 dark:bg-sky-900/30' : 'border-slate-200 dark:border-slate-700')}>
                {last ? <Circle className="h-4 w-4 text-sky-600" /> : <CheckCircle2 className="h-4 w-4 text-emerald-600" />}
                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: catalog[n?.data.type]?.mau }} />
                <span className="font-medium text-slate-900 dark:text-slate-100">{n?.data.ten}</span>
                <span className="text-xs text-slate-500 dark:text-slate-400">{catalog[n?.data.type]?.ten}</span>
              </li>
            );
          })}
        </ol>
        {current && (
          <div className="mt-4 flex flex-wrap gap-2">
            {ports.length === 0 ? <span className="text-sm font-semibold text-emerald-700 dark:text-emerald-300">Quy trình đã kết thúc.</span>
              : ports.map((p) => (
                <button key={p.id} type="button" onClick={() => next(p.id)} className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" style={p.color ? { color: p.color } : undefined}>
                  {p.label ?? 'Hoàn thành bước → tiếp theo'}
                </button>
              ))}
          </div>
        )}
      </div>
    </div>
  );
}
