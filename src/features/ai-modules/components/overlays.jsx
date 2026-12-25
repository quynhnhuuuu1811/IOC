// Hộp thoại, ảnh snapshot và modal chi tiết sự kiện (EventDetailModal của bản gốc, rút gọn: không phát video).
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { X, ImageOff, Camera, Video } from 'lucide-react';
import { Btn } from './kit';
import { assetUrl } from '@/lib/api';

function useEsc(open, onClose) {
  useEffect(() => {
    if (!open) return undefined;
    const h = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [open, onClose]);
}

/** Hộp thoại chung (FormModal/ConfirmDialog). size: sm|md|lg|xl */
export function Dialog({ open, onClose, title, subtitle, icon: Icon, footer, size = 'md', children }) {
  useEsc(open, onClose);
  if (!open) return null;
  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined}
        className={clsx('flex max-h-[90vh] w-full flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white text-ink shadow-2xl dark:border-line dark:bg-bg-card',
          { sm: 'max-w-md', md: 'max-w-lg', lg: 'max-w-3xl', xl: 'max-w-5xl' }[size])}>
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-100 px-5 py-3.5 dark:border-line">
          <div className="flex items-center gap-3">
            {Icon && <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand/10 text-sky-700 dark:text-sky-400"><Icon size={18} /></div>}
            <div>
              <h3 className="m-0 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">{title}</h3>
              {subtitle && <p className="m-0 mt-0.5 text-xs text-ink-soft">{subtitle}</p>}
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="cursor-pointer rounded-lg p-1.5 text-ink-soft transition-all hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-slate-800"><X size={18} /></button>
        </div>
        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex shrink-0 justify-end gap-2 border-t border-slate-100 px-5 py-3 dark:border-line">{footer}</div>}
      </div>
    </div>, document.body);
}

export function ConfirmDialog({ open, title = 'Xác nhận xóa', description, confirmLabel = 'Xóa', loading, onConfirm, onCancel }) {
  return (
    <Dialog open={open} onClose={onCancel} title={title} size="sm"
      footer={<><Btn variant="secondary" size="sm" onClick={onCancel}>Hủy</Btn><Btn variant="danger" size="sm" loading={loading} onClick={onConfirm}>{loading ? 'Đang xóa...' : confirmLabel}</Btn></>}>
      <p className="m-0 text-sm text-ink-soft">{description}</p>
    </Dialog>
  );
}

/** Đường dẫn ảnh snapshot của bản ghi (bản mirror trả ảnh minh họa). */
export function snapshotOf(e) {
  if (!e) return null;
  if (e.snapshot_base64) return String(e.snapshot_base64).startsWith('data:') ? e.snapshot_base64 : `data:image/jpeg;base64,${e.snapshot_base64}`;
  const u = e.snapshot_url || e.image_url || e.image;
  if (u && /^(https?:|data:)/.test(u)) return u;
  if (u && u.startsWith('/api/')) return assetUrl(u);
  if (u && u.includes('/api/v1/')) return u;
  if (u) return assetUrl(`/api/v1/snapshot/image?object_key=${encodeURIComponent(u)}`);
  return null;
}

/** Ảnh thu nhỏ; bấm để phóng to. */
export function SnapshotThumb({ src, alt = 'Ảnh chụp nhanh', className, header }) {
  const [open, setOpen] = useState(false);
  const [err, setErr] = useState(false);
  useEsc(open, () => setOpen(false));
  if (!src) return <span className="text-xs text-slate-500 dark:text-slate-400">—</span>;
  if (err) return <div className={clsx('flex select-none items-center justify-center border border-slate-200 bg-slate-100 text-slate-600 dark:text-slate-300 dark:border-slate-700/60 dark:bg-slate-800/80', className)} title="Ảnh snapshot không khả dụng"><ImageOff size={14} className="opacity-50" /></div>;
  return (
    <>
      <img src={src} alt={alt} loading="lazy" onError={() => setErr(true)} onClick={(e) => { e.stopPropagation(); setOpen(true); }}
        className={clsx('cursor-pointer object-cover transition-all hover:opacity-90 hover:ring-2 hover:ring-brand/50', className)} />
      {open && createPortal(
        <div role="dialog" aria-label="Ảnh phóng to" className="fixed inset-0 z-[1001] flex flex-col items-center justify-center gap-3 bg-black/85 p-6 backdrop-blur-sm" onClick={() => setOpen(false)}>
          <div className="flex w-full max-w-5xl items-center justify-between text-sm text-white/85">
            <span>{header}</span>
            <button type="button" aria-label="Đóng" onClick={() => setOpen(false)} className="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-xl leading-none text-white hover:bg-white/20">×</button>
          </div>
          <img src={src} alt={alt} className="max-h-[80vh] max-w-full rounded-lg object-contain" onClick={(e) => e.stopPropagation()} />
        </div>, document.body)}
    </>
  );
}

/**
 * Modal chi tiết sự kiện: bảng 2 cột trường thông tin + ảnh chụp.
 * fields: [{ key, label, icon, render?(value, event) }]
 */
export function EventDetailModal({ event, onClose, title, fields, image }) {
  useEsc(!!event, onClose);
  const [tab, setTab] = useState('snapshot');
  if (!event) return null;
  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/75 backdrop-blur-md" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title}
        className="flex max-h-[92vh] w-[min(1100px,95vw)] flex-col overflow-hidden rounded-2xl border border-slate-100 bg-white shadow-2xl dark:border-line dark:bg-bg-card">
        <div className="flex shrink-0 items-center justify-between border-b border-slate-100 p-2.5 px-4 dark:border-line">
          <div className="flex flex-col gap-1">
            <h3 className="m-0 text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">{title}</h3>
            <div className="mt-1 inline-flex items-center gap-1 rounded-full border border-slate-200/80 bg-slate-100 p-1 dark:border-slate-700 dark:bg-slate-800">
              {[['snapshot', 'Ảnh chụp', Camera], ['video', 'Video', Video]].map(([k, l, I]) => (
                <button key={k} type="button" onClick={() => setTab(k)}
                  className={clsx('flex cursor-pointer items-center gap-1 rounded-full border px-4 py-1 text-xs font-bold transition-all',
                    tab === k ? 'border-brand bg-brand text-white' : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-300')}><I size={12} />{l}</button>
              ))}
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className="cursor-pointer rounded-lg p-1.5 text-ink-soft transition-all hover:bg-slate-50 hover:text-slate-900 dark:hover:bg-slate-800"><X size={18} /></button>
        </div>
        <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4 md:flex-row">
          <div className="flex min-h-[260px] flex-1 items-center justify-center overflow-hidden rounded-xl bg-[#0d0d12] p-2">
            {tab === 'snapshot' && image
              ? <img src={image} alt="Ảnh sự kiện" className="block max-h-[60vh] w-full rounded object-contain" />
              : <div className="flex flex-col items-center gap-3 p-6 text-center text-white/40">
                  <div className="rounded-full border border-slate-700 bg-white/5 p-3 text-amber-400">{tab === 'video' ? <Video size={22} /> : <ImageOff size={22} />}</div>
                  <p className="m-0 text-sm font-semibold text-slate-200">{tab === 'video' ? 'Bản mirror không có video phát lại' : 'Không có ảnh'}</p>
                </div>}
          </div>
          <div className="w-full md:w-[380px]">
            <div className="grid grid-cols-2 overflow-hidden rounded-xl border border-slate-200 bg-white dark:border-line dark:bg-bg-card/50">
              {fields.map((f) => (
                <div key={f.key} className="flex flex-col border-b border-r border-slate-200 p-4 even:border-r-0 dark:border-line">
                  <span className="mb-1 flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-ink-soft">{f.icon && <f.icon size={13} />}{f.label}</span>
                  <span className="break-words text-sm font-semibold text-slate-900 dark:text-slate-100">{(f.render ? f.render(event[f.key], event) : event[f.key]) ?? '—'}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>, document.body);
}
