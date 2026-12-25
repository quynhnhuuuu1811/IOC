import { useState } from 'react';
import { onlyErrors } from '../data/examStore';
import { notifyError } from './Toast';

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
