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
    <dialog ref={ref} aria-labelledby={id}
      onCancel={(e) => { if (e.target === ref.current) onClose(); }}
      onClick={(e) => { if (!onSubmit && e.target === ref.current) onClose(); }}
      className={clsx('m-auto w-[calc(100%-2rem)] overflow-hidden rounded-2xl border border-line bg-bg-card p-0 text-ink shadow-2xl backdrop:bg-slate-900/55', WIDTH[size])}>
      <Shell {...(onSubmit && { noValidate: true, onSubmit: (e) => { e.preventDefault(); onSubmit(); focusInvalid(ref.current); } })} className="flex max-h-[88vh] flex-col">
        <header className={clsx('flex items-center gap-4 border-b px-6 py-5 sm:px-7', danger ? 'border-red-100 bg-red-50 dark:border-red-900/50 dark:bg-red-950/40' : 'border-sky-100 bg-sky-50 dark:border-sky-900/50 dark:bg-sky-950/40')}>
          <span className={clsx('grid h-12 w-12 shrink-0 place-items-center rounded-xl text-white', danger ? 'bg-ioc-badge-crit' : 'bg-brand-primary')}><Icon size={24} aria-hidden /></span>
          <div className="min-w-0 flex-1">
            <h2 id={id} className="text-[19px] font-semibold leading-snug text-ink">{title}</h2>
            {description && <p className="mt-0.5 text-[14px] text-ink-soft">{description}</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" className={clsx(FOCUS, 'grid h-10 w-10 shrink-0 place-items-center self-start rounded-lg text-ink-soft transition-colors hover:bg-bg-card hover:text-ink')}><X size={20} aria-hidden /></button>
        </header>
        <div data-body className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-6 text-[14px] sm:px-7">{children}</div>
        {onSubmit && (
          <footer className="flex flex-wrap items-center justify-end gap-3 border-t border-line bg-bg-muted px-6 py-4 sm:px-7">
            <button type="button" data-cancel onClick={onCancel} className={clsx(FOCUS, 'h-11 rounded-lg border border-line-strong bg-bg-card px-5 text-[14px] font-medium text-ink transition-colors hover:bg-bg-muted')}>{cancelLabel}</button>
            <SubmitButton dim={incomplete} danger={danger} disabled={submitDisabled}>{submitLabel}</SubmitButton>
          </footer>
        )}
      </Shell>
    </dialog>,
    document.body,
  );
}

/* ---------- Ô nhập trong hộp thoại ---------- */

const LABEL = 'block text-[14px] font-medium text-ink';
const INPUT = 'input mt-2 !h-11 !px-3.5 !text-[14px] disabled:cursor-not-allowed disabled:bg-bg-muted disabled:text-ink-soft';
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

export const SwitchField = ({ label, note, checked, onChange }) => (
  <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-line px-4 py-3 hover:bg-bg-muted">
    <span><span className="block text-[14px] font-medium text-ink">{label}</span><span className="block text-[13px] text-ink-soft">{note}</span></span>
    <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
    <span aria-hidden className={clsx('relative h-6 w-11 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-brand/50', checked ? 'bg-brand-primary' : 'bg-line-strong')}>
      <span className={clsx('absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform motion-reduce:transition-none', checked && 'translate-x-5')} />
    </span>
  </label>
);

/** Dòng lưu ý trong hộp thoại */
export const Note = ({ tone = 'brand', children }) => (
  <p className={clsx('rounded-lg px-4 py-3 text-[14px] leading-relaxed', tone === 'warning' ? 'bg-amber-50 text-amber-900 dark:bg-amber-900/30 dark:text-amber-200' : 'bg-sky-50 text-sky-900 dark:bg-sky-900/30 dark:text-sky-200')}>{children}</p>
);
