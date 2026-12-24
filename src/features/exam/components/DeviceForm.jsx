import { ArrowLeft, Pencil } from 'lucide-react';
import { EmptyState } from '@/components/ui/EmptyState';
import { Action, CAMERA_TONE, PANEL, Pill, SubmitButton } from './parts';
import { Field } from './Dialog';
import { TextInput } from './inputs';
import { Select } from './Select';
import { CAMERA_STATUS } from '../data/mockData';

/** Phần chung của form Camera và Face Terminal. Nhãn, ô nhập, chân form giống hộp thoại thêm mới của các màn khác. */

/** Lưới ô của form: tối đa 2 cột, tự về 1 cột khi mỗi cột hẹp hơn 20rem (kể cả khi tăng Cỡ chữ) */
export const FORM_GRID = 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,max(20rem,40%)),1fr))] gap-x-5 gap-y-4';

/** Danh sách chọn; khi đang xem thì là ô chữ. onChange nhận thẳng giá trị */
export const SelectRow = ({ label, error, required, editing, value, options, onChange, placeholder = `Chọn ${label.toLowerCase()}`, disabled }) => (
  <Field label={label} required={required && editing} error={error}>
    {(link) => (editing
      ? <Select {...link} {...{ options, disabled, value, onChange }} placeholder={value ? undefined : placeholder} />
      : <TextInput {...link} readOnly value={options.find(([key]) => key === value)?.[1] ?? 'Chưa có'} />)}
  </Field>
);

/** Khung trang chi tiết: nút quay lại, tên, nút Chỉnh sửa, trạng thái. device bỏ trống và không phải thêm mới là không tìm thấy. */
export function DevicePage({ noun, title, device, adding, editing, onBack, onEdit, children }) {
  const missing = !device && !adding;
  return (
    <>
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Action icon={ArrowLeft} onClick={onBack}>Danh sách {noun}</Action>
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

/** Form nằm trong khung trang: thân có lề như hộp thoại, chân cố định kiểu hộp thoại với nút lưu bên phải. */
export const DeviceBody = ({ formRef, onSubmit, editing, adding, dim, children }) => (
  <form ref={formRef} data-popover-frame noValidate onSubmit={onSubmit}>
    <div className="flex flex-col gap-4 px-5 py-5">{children}</div>
    {editing && (
      <footer className="flex justify-end rounded-b-2xl border-t border-slate-200 bg-slate-50/80 px-5 py-3.5 dark:border-ioc-border dark:bg-ioc-panel2">
        <SubmitButton dim={dim}>{adding ? 'Thêm thiết bị' : 'Lưu thay đổi'}</SubmitButton>
      </footer>
    )}
  </form>
);
