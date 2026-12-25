import { X, Trash2, Plus } from 'lucide-react';
import { catalog, STATUSES } from './workflowUtils';
import { NODE_ICONS } from './StepNode';

const INPUT = 'w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 focus:border-sky-500 focus:outline-none disabled:bg-slate-50 disabled:text-slate-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:disabled:bg-slate-800/60';
const opts = (ds) => (ds ?? []).map((d) => (Array.isArray(d) ? { v: d[0], l: d[1] } : { v: d, l: d }));
const AUDIO = [['ORG_DEFAULT', 'Theo cấu hình tổ chức'], ['SIREN', 'Còi hú khẩn cấp'], ['BEEP', 'Tiếng bíp ngắn'], ['CHIME', 'Chuông báo nhẹ']];

function FieldInput({ p, value, onChange, disabled, reportTemplates }) {
  switch (p.kieu) {
    case 'vanban':
      return <textarea rows={3} className={INPUT} value={value ?? ''} disabled={disabled} onChange={(e) => onChange(e.target.value)} />;
    case 'so':
      return (
        <div className="flex items-center gap-1.5">
          <input type="number" min={0} className={`${INPUT} w-24`} value={value ?? ''} disabled={disabled} onChange={(e) => onChange(e.target.value === '' ? '' : +e.target.value)} />
          <span className="text-xs text-slate-500 dark:text-slate-400">{p.donVi ?? (/sla|phut|nhac/i.test(p.ma) ? 'phút' : '')}</span>
        </div>
      );
    case 'co':
      return (
        <label className="flex items-start gap-2 text-sm text-slate-600 dark:text-slate-100">
          <input type="checkbox" className="mt-0.5 accent-sky-600" checked={!!value} disabled={disabled} onChange={(e) => onChange(e.target.checked)} />{p.nhanCo ?? 'Bật'}
        </label>
      );
    case 'chon': case 'audio':
      return (
        <select className={INPUT} value={value ?? ''} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
          <option value="">— chọn —</option>
          {opts(p.kieu === 'audio' ? AUDIO : p.ds).map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
        </select>
      );
    case 'chonBC': case 'mau':
      return (
        <select className={INPUT} value={value ?? ''} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
          <option value="">— chọn mẫu báo cáo —</option>
          {reportTemplates.map((t) => <option key={t.code} value={t.code}>{t.template_type === 'excel' ? '📊 [Excel]' : '📄 [Word]'} {t.name}</option>)}
        </select>
      );
    case 'checklist':
      return <textarea rows={4} className={INPUT} value={(value ?? []).join('\n')} disabled={disabled} placeholder="Mỗi dòng một mục kiểm tra" onChange={(e) => onChange(e.target.value.split('\n'))} />;
    case 'chonNhieuNguoi': case 'chonNhieuNhom':
      return <input className={INPUT} value={(value ?? []).join(', ')} disabled={disabled} placeholder="Mã, cách nhau bởi dấu phẩy" onChange={(e) => onChange(e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} />;
    case 'nhanh':
      return (
        <div className="space-y-1.5">
          {(value ?? []).map((b, i) => (
            <div key={b.ma} className="flex items-center gap-1.5">
              <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: b.mau }} />
              <input className={INPUT} value={b.nhan} disabled={disabled} onChange={(e) => onChange(value.map((x, j) => (j === i ? { ...x, nhan: e.target.value } : x)))} />
              {!disabled && value.length > 2 && <button type="button" aria-label="Xóa nhánh" onClick={() => onChange(value.filter((_, j) => j !== i))} className="rounded p-1 text-slate-500 dark:text-slate-400 hover:text-rose-700"><X className="h-3.5 w-3.5" /></button>}
            </div>
          ))}
          {!disabled && (
            <button type="button" onClick={() => onChange([...(value ?? []), { ma: `n${Date.now() % 100000}`, nhan: `Nhánh ${(value?.length ?? 0) + 1}`, mau: '#4a5f80' }])}
              className="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 dark:text-sky-300"><Plus className="h-3.5 w-3.5" />Thêm nhánh</button>
          )}
        </div>
      );
    default:
      return <input className={INPUT} value={Array.isArray(value) ? value.join(', ') : value ?? ''} disabled={disabled} onChange={(e) => onChange(e.target.value)} />;
  }
}

/** Bảng thuộc tính khối (trượt từ bên phải). */
export default function Inspector({ node, canEdit, onChange, onDelete, onClose, reportTemplates }) {
  if (!node) return null;
  const d = node.data;
  const c = catalog[d.type] ?? { ten: d.type, mau: '#64748b', ps: [] };
  const Icon = NODE_ICONS[d.type];
  const setPs = (k, v) => onChange({ ...d, ps: { ...d.ps, [k]: v } });
  return (
    <aside className="absolute bottom-0 right-0 top-0 z-30 flex w-[380px] max-w-[92%] flex-col border-l border-slate-200 bg-white shadow-[-8px_0_32px_rgba(0,0,0,0.1)] dark:border-slate-800 dark:bg-slate-900">
      <header className="flex items-center gap-2.5 border-b border-slate-200 px-3.5 py-2.5 dark:border-slate-800">
        <span className="flex h-5 w-5 items-center justify-center rounded" style={{ background: c.mau }}>{Icon && <Icon className="h-3 w-3 text-white" />}</span>
        <div className="min-w-0 flex-1"><div className="text-2xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">{c.nhom} · {c.ten}</div><div className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">{d.ten}</div></div>
        {canEdit && d.type !== 'start' && <button type="button" onClick={onDelete} title="Xóa khối" aria-label="Xóa khối" className="rounded-md p-1.5 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40"><Trash2 className="h-4 w-4" /></button>}
        <button type="button" onClick={onClose} aria-label="Đóng bảng thuộc tính" className="rounded-md p-1.5 text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"><X className="h-4 w-4" /></button>
      </header>
      <div className="flex-1 space-y-3.5 overflow-y-auto p-3.5">
        <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Tên bước</span>
          <input className={INPUT} value={d.ten ?? ''} disabled={!canEdit} onChange={(e) => onChange({ ...d, ten: e.target.value })} /></label>
        <label className="block"><span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">Đặt trạng thái hồ sơ khi tới bước</span>
          <select className={INPUT} value={d.datTS ?? ''} disabled={!canEdit} onChange={(e) => onChange({ ...d, datTS: e.target.value || null })}>
            <option value="">— không đổi trạng thái —</option>
            {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.ten}{s.ketThuc ? ' (kết thúc)' : ''}</option>)}
          </select></label>
        {c.ps.map((p) => (
          <div key={p.ma}>
            <span className="mb-1 block text-xs font-semibold text-slate-600 dark:text-slate-300">{p.ten}</span>
            <FieldInput p={p} value={d.ps?.[p.ma]} disabled={!canEdit} onChange={(v) => setPs(p.ma, v)} reportTemplates={reportTemplates} />
          </div>
        ))}
      </div>
    </aside>
  );
}
