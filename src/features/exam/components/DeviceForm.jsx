import clsx from 'clsx';
import { ArrowLeft, Pencil } from 'lucide-react';
import { Action, Blank, CAMERA_TONE, FILL, PANEL, Pill, SubmitButton } from './parts';
import { Field } from './Dialog';
import { TextInput } from './inputs';
import { Select } from './Select';
import { CAMERA_STATUS } from '../data/mockData';

export const FORM_GRID = 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,max(20rem,40%)),1fr))] gap-x-5 gap-y-4';

export const SelectRow = ({ label, error, required, editing, value, options, onChange, placeholder = `Chọn ${label.toLowerCase()}`, disabled }) => (
  <Field label={label} required={required && editing} error={error}>
    {(link) => (editing
      ? <Select {...link} {...{ options, disabled, value, onChange }} placeholder={value ? undefined : placeholder} />
      : <TextInput {...link} readOnly value={options.find(([key]) => key === value)?.[1] ?? 'Chưa có'} />)}
  </Field>
);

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
      <section className={clsx(PANEL, FILL)} aria-label={`Thông tin ${noun}`}>
        {missing ? <Blank title={`Không tìm thấy ${noun}`} description="Thiết bị này đã bị xóa hoặc không còn trên hệ thống." /> : (
          <>
            <header className="flex min-h-[3.25rem] flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-2">
              <h2 className="text-base font-bold text-slate-900 dark:text-ioc-text">Thông tin {noun}</h2>
              {device && <Pill tone={CAMERA_TONE[device.status]}>{CAMERA_STATUS[device.status]}</Pill>}
            </header>
            {children}
          </>
        )}
      </section>
    </>
  );
}

export const DeviceBody = ({ formRef, onSubmit, editing, adding, dim, children }) => (
  <form ref={formRef} data-popover-frame noValidate onSubmit={onSubmit} className={FILL}>
    <div className="flex flex-col gap-4 px-5 py-5">{children}</div>
    {editing && (
      <footer className="mt-auto flex justify-end rounded-b-2xl border-t border-slate-200 bg-slate-50/80 px-5 py-3.5 dark:border-ioc-border dark:bg-ioc-panel2">
        <SubmitButton dim={dim}>{adding ? 'Thêm thiết bị' : 'Lưu thay đổi'}</SubmitButton>
      </footer>
    )}
  </form>
);
