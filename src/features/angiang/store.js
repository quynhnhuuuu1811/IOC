import { useSyncExternalStore } from 'react';
import { seed } from './data';

/** Kho dữ liệu giả của module An Giang: chỉ nằm trong bộ nhớ, tải lại trang là về như ban đầu. */
let state = seed();
const subs = new Set();
const subscribe = (f) => { subs.add(f); return () => subs.delete(f); };

export const getDb = () => state;
export const useDb = () => useSyncExternalStore(subscribe, getDb);
export function setDb(patch) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  subs.forEach((f) => f());
}

let seq = 1000;
export const uid = (p = 'id') => `${p}-${++seq}`;

/** Ghi một dòng vào Nhật ký hệ thống (phiên đang mở). */
export function log(group, resource, text, method = 'POST', path = '/api/v1') {
  setDb((s) => ({ logs: [{ id: uid('log'), session: s.sessions[0].id, t: Date.now(), group, resource, text, method, path }, ...s.logs] }));
}
/** Sửa / thêm / xóa trong một danh sách rồi ghi nhật ký. */
export function save(key, item, opts = {}) {
  setDb((s) => ({ [key]: s[key].some((x) => x.id === item.id) ? s[key].map((x) => (x.id === item.id ? { ...x, ...item } : x)) : key === 'nodes' ? [...s.nodes, item] : [item, ...s[key]] }));
  if (opts.text) log('config', opts.res ?? key, opts.text, opts.method ?? 'PUT', opts.path ?? `/api/v1/${key}`);
}
export function remove(key, id, opts = {}) {
  setDb((s) => ({ [key]: s[key].filter((x) => x.id !== id) }));
  if (opts.text) log('config', opts.res ?? key, opts.text, 'DELETE', opts.path ?? `/api/v1/${key}/${id}`);
}
