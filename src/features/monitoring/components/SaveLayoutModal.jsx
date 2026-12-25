import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Save, X, Loader2 } from 'lucide-react';
import { gridLabel } from '../utils';

/** Hộp "Lưu bố cục" — POST /layouts { name, group_name, grid_size, cameras: [{ slot, camera_id }] } */
export function SaveLayoutModal({ open, gridSize, count, saving, error, onClose, onSave }) {
  const [name, setName] = useState('');
  const [group, setGroup] = useState('');
  if (!open) return null;
  const submit = (e) => { e.preventDefault(); if (name.trim()) onSave({ name: name.trim(), group_name: group.trim() || null }); };
  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && !saving && onClose()}>
      <form onSubmit={submit} role="dialog" aria-modal="true" aria-label="Lưu bố cục" className="w-full max-w-sm overflow-hidden rounded-xl border border-line bg-bg-card text-ink shadow-2xl">
        <header className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="flex items-center gap-2 text-lg font-bold"><Save size={18} className="text-blue-600" />Lưu bố cục</h2>
          <button type="button" onClick={onClose} disabled={saving} aria-label="Đóng" className="rounded-md p-1 text-ink-soft hover:bg-bg-muted"><X size={16} /></button>
        </header>
        <div className="flex flex-col gap-4 px-5 py-4">
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-ink-soft">Tên bố cục
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: Cổng chính tầng 1"
              className="h-10 w-full rounded-lg border border-line bg-bg-card px-3 text-sm text-ink outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
          </label>
          <label className="flex flex-col gap-1.5 text-xs font-semibold text-ink-soft">Nhóm (tùy chọn)
            <input value={group} onChange={(e) => setGroup(e.target.value)} placeholder="Dùng dấu / để tạo nhóm con, ví dụ: Khu A/Tầng 2"
              className="h-10 w-full rounded-lg border border-line bg-bg-card px-3 text-sm text-ink outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20" />
          </label>
          <div className="flex items-center gap-2 rounded-lg border border-line bg-bg-muted px-3 py-2.5 text-xs text-ink-soft">
            <span>Lưới {gridLabel(gridSize)}</span><span>•</span><span>{count} camera</span>
          </div>
          {error && <p className="text-xs text-rose-700 dark:text-rose-300">Lưu bố cục thất bại: {error}</p>}
        </div>
        <footer className="flex justify-end gap-2 border-t border-line px-5 py-3">
          <button type="button" onClick={onClose} disabled={saving} className="h-9 rounded-lg border border-line bg-bg-card px-4 text-sm font-medium text-ink hover:bg-bg-muted">Hủy</button>
          <button type="submit" disabled={!name.trim() || saving} className="inline-flex h-9 items-center gap-2 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50">
            {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}{saving ? 'Đang lưu...' : 'Lưu bố cục'}
          </button>
        </footer>
      </form>
    </div>,
    document.body,
  );
}
