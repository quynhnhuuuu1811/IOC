import clsx from 'clsx';
import { INVALID } from './parts';

/** Khung chung của ô nhập trong form và hộp thoại. Chữ text-xs, bằng ô tìm và ô lọc, nhỏ hơn nhãn text-[13px]. compact: cao bằng nút và ô lọc, dùng cho ô đứng cạnh nút. */
export const fieldClass = ({ compact, invalid } = {}) => clsx('input !px-3 !text-xs shadow-2xs disabled:cursor-not-allowed disabled:bg-bg-muted disabled:text-ink-soft', compact ? '!h-9' : '!h-10', invalid && INVALID);

/** Ô nhập một dòng (chữ, số, ngày). aria-invalid là true thì viền đỏ; readOnly thì nền xám. action: nút biểu tượng (FieldButton) nằm trong ô, sát mép phải. */
export const TextInput = ({ compact, className, action, ...props }) => {
  const input = <input {...props} className={clsx(fieldClass({ compact, invalid: props['aria-invalid'] }), 'read-only:bg-bg-muted', className, action && '!pr-10')} />;
  return action ? <div className="relative">{input}<span className="absolute right-1.5 top-1/2 -translate-y-1/2">{action}</span></div> : input;
};

export const CheckBox = ({ className, ...props }) => <input {...props} type="checkbox" className={clsx('h-[1.29rem] w-[1.29rem] shrink-0 cursor-pointer accent-brand-primary', className)} />;

/** Ô chọn file ẩn, đặt trong thẻ label hoặc mở bằng nút. cover: phủ kín vùng kéo thả. onFiles nhận danh sách file, chọn lại đúng file cũ vẫn được. */
export const FileInput = ({ inputRef, cover, onFiles, ...props }) => (
  <input {...props} ref={inputRef} type="file" onChange={(e) => { onFiles([...e.target.files]); e.target.value = ''; }} className={cover ? 'absolute inset-0 h-full w-full cursor-pointer opacity-0' : 'sr-only'} />
);

/** Ô đính kèm một file, viền nét đứt. name: tên file đã chọn; preview: ảnh nhỏ thay cho biểu tượng. */
export const FileBox = ({ icon: Icon, name, placeholder, preview, invalid, ...props }) => (
  <label className={clsx('flex h-10 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg border border-dashed px-3 text-xs text-ink transition-colors focus-within:ring-2 focus-within:ring-brand/50 hover:border-brand hover:bg-bg-muted', invalid ? 'border-ioc-danger' : 'border-line-strong')}>
    {preview ?? <Icon size={15} className="shrink-0 text-ink-soft" aria-hidden />}
    <span className="min-w-0 truncate">{name ?? placeholder}</span>
    <FileInput {...props} aria-invalid={invalid || undefined} />
  </label>
);
