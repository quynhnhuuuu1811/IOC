// Hằng số, nhãn và lớp Tailwind dùng chung cho màn SOP (lấy từ chunk SopListPage của bản gốc).
import { Flame, Shield, Car, Leaf, Wrench, Layers, FlaskConical } from 'lucide-react';

/** Chuẩn hóa bản ghi quy trình như workflowStorage gốc (ma/ten/nhomSuCo/trangThai/ghiChu). */
export const normalizeWf = (w) => ({
  ...w,
  ma: w.ma || w.code,
  ten: w.ten || w.name,
  nhomSuCo: w.nhomSuCo || w.incident_group,
  trangThai: w.trangThai || w.status || 'draft',
  ghiChu: w.ghiChu ?? w.description,
});

/** Nhóm sự cố dùng ở bảng danh mục quy trình. Nhóm không có trong danh sách hiện mã gốc, nền xám. */
export const WF_GROUPS = [
  { id: 'ALL', label: 'Tất cả nhóm sự cố' },
  { id: 'PCCC', label: 'PCCC & Cháy nổ', cls: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40' },
  { id: 'SECURITY', label: 'An ninh trật tự', cls: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/40 dark:text-sky-300 dark:border-sky-800/40' },
  { id: 'TRAFFIC', label: 'Giao thông & Barrier', cls: 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40' },
  { id: 'ENVIRONMENT', label: 'Môi trường & Xả thải', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40' },
  { id: 'TECHNICAL', label: 'Hạ tầng kỹ thuật', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/40 dark:text-indigo-300 dark:border-indigo-800/40' },
];
export const groupOf = (id) => WF_GROUPS.find((g) => g.id === id && id !== 'ALL') ?? {
  id, label: id || 'Chung', cls: 'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-100 dark:border-slate-700',
};

export const WF_STATUSES = [
  { id: 'ALL', label: 'Tất cả trạng thái' },
  { id: 'published', label: 'Đã ban hành' },
  { id: 'draft', label: 'Bản nháp' },
  { id: 'suspended', label: 'Tạm dừng' },
];
export const wfStatusCls = (s) => s === 'published'
  ? 'text-emerald-700 bg-emerald-50 border-emerald-200 dark:text-emerald-400 dark:bg-emerald-950/40 dark:border-emerald-800/40'
  : s === 'draft'
    ? 'text-amber-700 bg-amber-50 border-amber-200 dark:text-amber-400 dark:bg-amber-950/40 dark:border-amber-800/40'
    : 'text-slate-600 bg-slate-100 border-slate-200 dark:text-slate-400 dark:bg-slate-800 dark:border-slate-700';
export const wfStatusLabel = (s) => WF_STATUSES.find((x) => x.id === s)?.label ?? 'Tạm dừng';

/** Bộ lọc loại sự cố ở tab lịch sử chạy. */
export const RUN_GROUPS = [
  { id: 'ALL', label: 'Tất cả loại sự cố', icon: Layers, color: '', active: 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900' },
  { id: 'PCCC', label: 'PCCC & Cháy nổ', icon: Flame, color: 'text-rose-700 dark:text-rose-400', active: 'bg-rose-500 text-white' },
  { id: 'SECURITY', label: 'An ninh trật tự', icon: Shield, color: 'text-sky-700 dark:text-sky-400', active: 'bg-sky-500 text-white' },
  { id: 'TRAFFIC', label: 'Giao thông & Barrier', icon: Car, color: 'text-amber-700 dark:text-amber-400', active: 'bg-amber-500 text-white' },
  { id: 'ENVIRONMENT', label: 'Môi trường & Xả thải', icon: Leaf, color: 'text-emerald-700 dark:text-emerald-400', active: 'bg-emerald-500 text-white' },
  { id: 'TECHNICAL', label: 'Hạ tầng kỹ thuật', icon: Wrench, color: 'text-indigo-700 dark:text-indigo-400', active: 'bg-indigo-500 text-white' },
  { id: 'SIMULATION', label: 'Chạy thử nghiệm', icon: FlaskConical, color: 'text-purple-700 dark:text-purple-400', active: 'bg-purple-500 text-white' },
];
export const RUN_STATUSES = [
  { id: 'ALL', label: 'Tất cả trạng thái' },
  { id: 'NEW', label: 'Mới kích hoạt' },
  { id: 'IN_PROGRESS', label: 'Đang xử lý' },
  { id: 'RESOLVED', label: 'Đã hoàn thành' },
  { id: 'REJECTED', label: 'Đã bác bỏ / Huỷ' },
];

/** Lớp nút dùng chung (lấy nguyên từ bản gốc, ioc-* đổi sang slate/sky). */
export const BTN = {
  base: 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-600 shadow-sm transition-all hover:bg-slate-50 active:scale-95 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700',
  soft: 'inline-flex items-center justify-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 shadow-sm transition-all hover:brightness-105 active:scale-95 disabled:opacity-50 dark:border-sky-400/30 dark:bg-sky-900/30 dark:text-sky-400',
  primary: 'inline-flex items-center justify-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md transition-all hover:brightness-110 active:scale-95 disabled:opacity-50 dark:bg-sky-400 dark:text-slate-900',
  icon: 'rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100',
};
export const PANEL = 'rounded-xl border border-slate-200 bg-slate-50/80 shadow-sm dark:border-slate-800 dark:bg-slate-800/60';
export const SELECT = 'cursor-pointer rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-600 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';
export const SEARCH = 'w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-xs text-slate-900 placeholder-slate-500 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder-slate-500';

export function downloadJson(data, name) {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}

export const fmtVnDateTime = (v) => {
  if (!v) return '';
  if (/^\d{2}\/\d{2}\/\d{4}/.test(v)) return v;
  const d = new Date(v);
  if (Number.isNaN(d.getTime())) return String(v);
  const p = (n) => String(n).padStart(2, '0');
  return `${p(d.getDate())}/${p(d.getMonth() + 1)}/${d.getFullYear()} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
