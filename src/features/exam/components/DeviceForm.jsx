import { useId } from 'react';
import { ArrowLeft, Pencil } from 'lucide-react';
import clsx from 'clsx';
import { EmptyState } from '@/components/ui/EmptyState';
import { Action, CAMERA_TONE, FOCUS, FieldError, INVALID, PANEL, Pill, REQUIRED, SubmitButton } from './parts';
import { Select } from './Select';
import { CAMERA_STATUS } from '../data/mockData';

/** Phần chung của form Camera và Face Terminal. Cỡ chữ bằng các màn danh sách: tiêu đề khung text-sm, nội dung 13px. */

const CONTROL = 'input !h-9 !px-3 !text-[0.8125rem] read-only:bg-bg-muted disabled:cursor-not-allowed disabled:bg-bg-muted disabled:text-ink-soft';

/** Nhãn bên trái, ô bên phải; hết chỗ (màn nhỏ, cỡ chữ lớn) thì ô tự xuống dưới nhãn. Lỗi nằm ngay dưới ô. children nhận các thuộc tính nối ô với nhãn và lỗi. */
export function FormRow({ label, error, required, children }) {
  const id = useId();
  return (
    <div className="flex flex-wrap content-start items-start gap-x-4">
      <label htmlFor={id} className={clsx('w-[13rem] shrink-0 pb-1.5 pt-2 text-[13px] font-medium text-slate-600 dark:text-ioc-muted', required && REQUIRED)}>{label}</label>
      <div className="min-w-0 flex-[1_1_12.5rem]">
        {children({ id, 'aria-invalid': Boolean(error) || undefined, 'aria-required': required || undefined, 'aria-describedby': error ? `${id}-note` : undefined, className: clsx(CONTROL, error && INVALID) })}
        {error && <FieldError id={`${id}-note`}>{error}</FieldError>}
      </div>
    </div>
  );
}

/** Danh sách chọn; khi đang xem thì là ô chữ. onChange nhận thẳng giá trị */
export const SelectRow = ({ label, error, required, editing, value, options, onChange, placeholder = 'Lựa chọn', disabled }) => (
  <FormRow label={label} required={required && editing} error={error}>
    {(link) => (editing
      ? <Select {...link} {...{ options, disabled, value, onChange }} placeholder={value ? undefined : placeholder} className={clsx(link.className, !disabled && '!bg-bg-card', !value && 'text-ink-soft')} />
      : <input {...link} readOnly value={options.find(([key]) => key === value)?.[1] ?? 'Chưa có'} />)}
  </FormRow>
);

/** Khung trang chi tiết: nút quay lại, tên, nút Chỉnh sửa, trạng thái. device bỏ trống và không phải thêm mới là không tìm thấy. */
export function DevicePage({ noun, title, device, adding, editing, onBack, onEdit, children }) {
  const missing = !device && !adding;
  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={onBack} className={clsx(FOCUS, 'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 shadow-2xs transition-colors hover:border-sky-300 hover:bg-sky-50 hover:text-sky-700 dark:border-ioc-border dark:bg-ioc-panel dark:text-ioc-text dark:hover:text-ioc-accent')}>
            <ArrowLeft size={14} aria-hidden />Danh sách {noun}
          </button>
          {!missing && <h2 className="m-0 text-base font-bold text-slate-900 dark:text-ioc-text">{title}</h2>}
        </div>
        {!missing && !editing && <Action icon={Pencil} tone="primary" onClick={onEdit}>Chỉnh sửa</Action>}
      </div>
      <section className={PANEL} aria-label={`Thông tin ${noun}`}>
        {missing ? <EmptyState title={`Không tìm thấy ${noun}`} description="Thiết bị này đã bị xóa hoặc không còn trên hệ thống." /> : (
          <>
            <header className="flex min-h-[3.25rem] flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-ioc-text">Thông tin {noun}</h2>
              {device && <Pill tone={CAMERA_TONE[device.status]}>{CAMERA_STATUS[device.status]}</Pill>}
            </header>
            {children}
          </>
        )}
      </section>
    </>
  );
}

export const FormButton = ({ adding, dim }) => (
  <div className="mt-2 flex justify-center">
    <SubmitButton dim={dim}>{adding ? 'Thêm thiết bị' : 'Lưu thay đổi'}</SubmitButton>
  </div>
);
