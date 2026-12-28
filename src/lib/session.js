// Vai trò mô phỏng (chọn ở màn đăng nhập). Không phải tài khoản thật.
const KEY = 'aioc_mirror_role';
const HRM_KEY = 'aioc_hrm_role';

export const ROLES = {
  superadmin: { home: '/admin/overview', label: 'Superadmin', desc: 'Quản trị toàn hệ thống' },
  demo: { home: '/dashboard', label: 'Demo', desc: 'Bảng điều hành ATIN HCM' },
  angiang: { home: '/an-giang/dashboard', label: 'An Giang', desc: 'Màn hình điều hành IOC An Giang' },
  hrm: { home: '/chon-vai-tro', label: 'Quản lý nhân sự', desc: 'Chấm công, đơn từ, phân quyền theo vai trò' },
};

export const getRole = () => { const r = localStorage.getItem(KEY); return Object.hasOwn(ROLES, r ?? '') ? r : null; };
export const setRole = (r) => {
  if (r) localStorage.setItem(KEY, r);
  else {
    localStorage.removeItem(KEY);
    localStorage.removeItem(HRM_KEY);
  }
};
