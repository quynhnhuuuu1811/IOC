// Vai trò mô phỏng (chọn ở màn đăng nhập). Không phải tài khoản thật.
const KEY = 'aioc_mirror_role';
/** Bản demo (API giả) đi qua trang chọn lĩnh vực; nối backend thật thì vào thẳng dashboard. */
export const IS_DEMO = import.meta.env.VITE_ENABLE_MOCKS !== 'false';
export const SECTOR_PICKER = '/chon-linh-vuc';
export const ROLES = {
  superadmin: { home: '/admin/overview', label: 'Superadmin', desc: 'Quản trị toàn hệ thống' },
  demo: { home: IS_DEMO ? SECTOR_PICKER : '/dashboard', label: 'Demo', desc: 'Bảng điều hành ATIN HCM' },
};
export const getRole = () => { const r = localStorage.getItem(KEY); return Object.hasOwn(ROLES, r ?? '') ? r : null; };
export const setRole = (r) => (r ? localStorage.setItem(KEY, r) : localStorage.removeItem(KEY));
