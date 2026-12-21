import clsx from 'clsx';
import { LayoutTemplate, FileText, CheckCircle2, X, Save } from 'lucide-react';
import { Dialog } from '@/features/sop/components/Dialog';
import { SECTIONS } from '../reportUtils';

/** Chọn mẫu & cấu trúc báo cáo: danh sách mẫu (hệ thống + tùy chỉnh), lưu mẫu mới, bật/tắt thành phần. */
export default function TemplateModal({ open, onClose, templates, activeId, onSelect, onDelete, newName, setNewName, saving, onSaveNew, onUpdate, sections, onToggle }) {
  const active = templates.find((t) => String(t.id) === String(activeId));
  return (
    <Dialog open={open} onClose={onClose} title="Chọn mẫu & Cấu trúc Báo cáo" icon={LayoutTemplate} size="max-w-2xl"
      footer={<button type="button" onClick={onClose} className="rounded-xl bg-sky-600 px-4 py-2 text-xs font-bold text-white shadow-sm hover:brightness-110">Áp dụng</button>}>
      <div className="space-y-5">
        <div>
          <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Danh sách mẫu báo cáo</span>
          <div className="flex flex-col gap-2">
            {templates.map((t) => {
              const on = String(activeId) === String(t.id);
              return (
                <div key={t.id} role="button" tabIndex={0} onClick={() => onSelect(t)} onKeyDown={(e) => e.key === 'Enter' && onSelect(t)}
                  className={clsx('flex cursor-pointer items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition-colors', on ? 'border-sky-300 bg-sky-50 dark:border-sky-700 dark:bg-sky-900/30' : 'border-slate-200 hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800')}>
                  <div className="flex min-w-0 items-center gap-2"><FileText size={16} className={on ? 'shrink-0 text-sky-600' : 'shrink-0 text-slate-400'} /><span className="truncate text-sm font-semibold">{t.name}</span></div>
                  <div className="flex items-center gap-1.5">
                    {on && <CheckCircle2 size={16} className="text-sky-600" />}
                    {!t.is_system && <button type="button" onClick={(e) => { e.stopPropagation(); onDelete(t.id); }} title="Xóa mẫu báo cáo" aria-label="Xóa mẫu báo cáo" className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"><X size={14} /></button>}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Nhập tên mẫu báo cáo mới để lưu vào hệ thống..." className="h-9 min-w-[240px] flex-1 rounded-lg border border-slate-200 bg-white px-3 text-sm dark:border-slate-700 dark:bg-slate-800" />
          <button type="button" disabled={!newName.trim() || saving} onClick={onSaveNew} className="h-9 rounded-lg bg-sky-600 px-3 text-xs font-bold text-white disabled:opacity-50">Lưu mẫu mới</button>
          {active && !active.is_system && <button type="button" disabled={saving} onClick={onUpdate} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 px-3 text-xs font-semibold dark:border-slate-700"><Save size={13} />Cập nhật mẫu đang chọn</button>}
        </div>
        <div>
          <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-500">Thành phần hiển thị trong báo cáo</span>
          <div className="grid gap-2 sm:grid-cols-2">
            {SECTIONS.map((s) => (
              <label key={s.key} className="flex cursor-pointer items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">
                <input type="checkbox" className="accent-sky-600" checked={sections[s.key] !== false} onChange={() => onToggle(s.key)} /><span>{s.label}</span>
              </label>
            ))}
          </div>
        </div>
      </div>
    </Dialog>
  );
}
