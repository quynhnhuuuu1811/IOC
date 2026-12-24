import { useState } from 'react';
import { onlyErrors } from '../data/examStore';
import { notifyError } from './Toast';

/**
 * Lỗi theo từng ô của một form. required: giá trị hiện tại của các ô bắt buộc.
 * check(lỗi) trả về true khi không có lỗi; clear(...ô) gọi khi người dùng sửa ô đó.
 * mark(lỗi) chỉ báo lỗi tại ô, dùng cho việc phụ trong form (như tự sinh tên) còn thiếu dữ liệu.
 * incomplete: còn ô bắt buộc để trống hoặc còn lỗi chưa sửa, dùng để làm mờ nút lưu.
 */
export function useErrors(required = []) {
  const [errors, setErrors] = useState({});
  return {
    errors,
    incomplete: Object.keys(errors).length > 0 || required.some((value) => !String(value ?? '').trim()),
    clear: (...keys) => setErrors((old) => Object.fromEntries(Object.entries(old).filter(([key]) => !keys.includes(key)))),
    mark: (found) => setErrors((old) => ({ ...old, ...onlyErrors(found) })),
    check: (found) => {
      const real = onlyErrors(found);
      const count = Object.keys(real).length;
      setErrors(real);
      if (count) notifyError(`Chưa lưu được. Còn ${count} ô cần điền hoặc sửa lại.`);
      return !count;
    },
  };
}
