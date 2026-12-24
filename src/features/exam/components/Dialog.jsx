import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import clsx from 'clsx';
import { FOCUS, FieldError, INVALID, REQUIRED, SubmitButton, focusInvalid } from './parts';
import { Select } from './Select';

/**
 * Hộp thoại dùng chung cho mọi màn của phân hệ: đầu trang có biểu tượng và mô tả, thân cuộn riêng, chân cố định.
 * Có onSubmit thì là biểu mẫu: bấm ra ngoài không đóng, tránh mất dữ liệu đang nhập. Lỗi được báo ngay tại từng ô.
 * incomplete: còn thiếu thông tin nên nút lưu mờ đi; submitDisabled: khóa hẳn nút.
 * onCancel: việc của nút bên trái ở chân, mặc định là đóng.
 */
const WIDTH = { md: 'max-w-[600px]', lg: 'max-w-[760px]', xl: 'max-w-[960px]', '2xl': 'max-w-[1200px]' };

export function Dialog({ icon: Icon, title, description, tone = 'brand', size = 'lg', onClose, onSubmit, submitLabel, submitDisabled, incomplete, cancelLabel = 'Hủy', onCancel = onClose, children }) {
  const ref = useRef(null);
  const id = useId();
  const danger = tone === 'danger';
  useEffect(() => {
    const d = ref.current;
    if (!d.open) d.showModal();
    d.querySelector('[data-body] :is(input, textarea, [role=combobox]):not(:disabled), [data-cancel]')?.focus();
    return () => d.close();
  }, []);
  const Shell = onSubmit ? 'form' : 'div';

  return createPortal(
    <dialog ref={ref} role="dialog" aria-modal="true" aria-labelledby={id}
      onCancel={(e) => { if (e.target === ref.current) onClose(); }}
      onClick={(e) => { if (!onSubmit && e.target === ref.current) onClose(); }}
      className={clsx('m-auto w-[calc(100%-2rem)] overflow-hidden rounded-2xl border border-slate-200 bg-white p-0 text-slate-900 shadow-2xl backdrop:bg-slate-950/65 backdrop:backdrop-blur-[4px] dark:border-ioc-border dark:bg-ioc-panel dark:text-ioc-text', WIDTH[size])}>
      <Shell {...(onSubmit && { noValidate: true, onSubmit: (e) => { e.preventDefault(); onSubmit(); focusInvalid(ref.current); } })} className="flex max-h-[88vh] flex-col">
        <header className="flex items-center gap-3 border-b border-slate-200 bg-slate-50/70 px-5 py-4 dark:border-ioc-border dark:bg-ioc-panel2">
          <span className={clsx('grid h-10 w-10 shrink-0 place-items-center rounded-xl border', danger ? 'border-rose-200 bg-rose-50 text-rose-600 dark:border-rose-900/50 dark:bg-rose-950/40 dark:text-rose-400' : 'border-sky-200 bg-sky-50 text-[#0284c7] dark:border-sky-800/60 dark:bg-sky-950/50 dark:text-ioc-accent')}><Icon size={20} aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <h2 id={id} className="text-base font-bold leading-snug text-slate-900 dark:text-ioc-text sm:text-[17px]">{title}</h2>
            {description && <p className="mt-0.5 text-xs text-slate-500 dark:text-ioc-muted">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className={clsx(FOCUS, 'grid h-8 w-8 shrink-0 cursor-pointer place-items-center self-start rounded-lg text-slate-500 transition-colors hover:bg-slate-200/70 hover:text-slate-900 dark:text-ioc-muted dark:hover:bg-slate-800 dark:hover:text-white')}><X size={18} aria-hidden /></button>
        </header>
        <div data-body className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-5 py-5 text-[13.5px] sm:px-6">{children}</div>
        {onSubmit && (
          <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-200 bg-slate-50/80 px-5 py-3.5 dark:border-ioc-border dark:bg-ioc-panel2 sm:px-6">
            <button type="button" data-cancel onClick={onCancel} className={clsx(FOCUS, 'h-9 cursor-pointer rounded-lg border border-slate-200 bg-white px-4 text-[13px] font-semibold text-slate-700 shadow-2xs transition-colors hover:bg-slate-50 dark:border-ioc-border dark:bg-ioc-panel dark:text-ioc-text dark:hover:bg-slate-800')}>{cancelLabel}</button>
            <SubmitButton dim={incomplete} danger={danger} disabled={submitDisabled}>{submitLabel}</SubmitButton>
          </footer>
        )}
      </Shell>
    </dialog>,
    document.body,
  );
}

/* ---------- Ô nhập trong hộp thoại ---------- */

const LABEL = 'block text-xs font-bold text-slate-700 dark:text-ioc-text';
const INPUT = 'input mt-1.5 !h-10 !px-3 !text-[13.5px] shadow-2xs disabled:cursor-not-allowed disabled:bg-bg-muted disabled:text-ink-soft';
const Hint = ({ id, children }) => (children ? <span id={id} className="mt-1.5 block text-[13px] font-normal text-ink-soft">{children}</span> : null);

/** Nhãn, ô nhập và chú thích được nối với nhau cho trình đọc màn hình */
function Field({ label, hint, error, required, className, children }) {
  const id = useId();
  return (
    <div className={className}>
      <label htmlFor={id} className={clsx(LABEL, required && REQUIRED)}>{label}</label>
      {children({ id, 'aria-describedby': hint || error ? `${id}-hint` : undefined, 'aria-invalid': Boolean(error) || undefined, 'aria-required': required || undefined, className: clsx(INPUT, error && INVALID) })}
      {error ? <FieldError id={`${id}-hint`}>{error}</FieldError> : <Hint id={`${id}-hint`}>{hint}</Hint>}
    </div>
  );
}
export const TextField = ({ label, hint, error, required, className, ...props }) => (
  <Field {...{ label, hint, error, required, className }}>{(link) => <input {...props} {...link} />}</Field>
);
export const TextAreaField = ({ label, hint, error, required, className, ...props }) => (
  <Field {...{ label, hint, error, required, className }}>{(link) => <textarea rows={3} {...props} {...link} className={clsx(link.className, '!h-auto resize-y !py-2.5 leading-relaxed')} />}</Field>
);
/** onChange nhận thẳng giá trị được chọn */
export const SelectField = ({ label, hint, error, required, className, options, placeholder, ...props }) => (
  <Field {...{ label, hint, error, required, className }}>{(link) => <Select {...props} {...link} {...{ options, placeholder }} />}</Field>
);

/** compact: cỡ chữ và chiều cao bằng ô nhập ở form thiết bị */
export const SwitchField = ({ label, note, checked, onChange, compact, disabled }) => (
  <label className={clsx('flex items-center justify-between gap-4 border border-line', compact ? 'min-h-9 rounded-lg px-3 py-1' : 'rounded-xl px-4 py-3', disabled ? 'bg-bg-muted' : 'cursor-pointer hover:bg-bg-muted')}>
    <span><span className={clsx('block font-medium text-ink', compact ? 'text-[13px]' : 'text-[14px]')}>{label}</span>{note && <span className="block text-[13px] text-ink-soft">{note}</span>}</span>
    <input type="checkbox" role="switch" checked={checked} disabled={disabled} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
    <span aria-hidden className={clsx('relative h-6 w-11 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand/50', checked ? 'bg-[#0284c7]' : 'bg-line-strong', disabled && 'opacity-60')}>
      <span className={clsx('absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform motion-reduce:transition-none', checked && 'translate-x-5')} />
    </span>
  </label>
);

/** Dòng lưu ý trong hộp thoại */
export const Note = ({ tone = 'brand', children }) => (
  <p className={clsx('rounded-lg px-4 py-3 text-[14px] leading-relaxed', tone === 'warning' ? 'bg-amber-50 text-amber-900 dark:bg-amber-900/30 dark:text-amber-200' : 'bg-sky-50 text-sky-900 dark:bg-sky-900/30 dark:text-sky-200')}>{children}</p>
);
