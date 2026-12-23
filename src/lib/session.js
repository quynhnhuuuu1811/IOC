// Vai trò mô phỏng (chọn ở màn đăng nhập). Không phải tài khoản thật.
const KEY = "aioc_mirror_role";
export const ROLES = {
  superadmin: {
    home: "/admin/overview",
    label: "Superadmin",
    desc: "Quản trị toàn hệ thống",
  },
  demo: { home: "/dashboard", label: "Demo", desc: "Bảng điều hành ATIN HCM" },
};
export const getRole = () => {
  const r = sessionStorage.getItem(KEY);
  return Object.hasOwn(ROLES, r ?? "") ? r : null;
};
export const setRole = (r) =>
  r ? sessionStorage.setItem(KEY, r) : sessionStorage.removeItem(KEY);
