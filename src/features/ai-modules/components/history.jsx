// Dùng chung cho các màn lịch sử: khung thời gian, camera lọc, tải dữ liệu, xuất CSV.
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Calendar } from 'lucide-react';
import { useApi, listOf, totalOf } from '@/lib/api';
import { AutoRefreshToggle, ExportButton, FilterLabel, RefreshButton, SHADOW_2XS } from './kit';

const TZ = 'Asia/Ho_Chi_Minh';
const pad = (n) => String(n).padStart(2, '0');
const localStamp = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;

export const PRESETS = [
  { id: 'today', label: 'Ngày' }, { id: 'week', label: 'Tuần' }, { id: 'month', label: 'Tháng' }, { id: 'custom', label: 'Khoảng thời gian' },
];

/** Khoảng thời gian theo nút chọn nhanh (giờ máy, dạng YYYY-MM-DDTHH:mm). */
export function presetRange(id) {
  const now = new Date();
  const start = new Date(now); start.setHours(0, 0, 0, 0);
  if (id === 'week') start.setDate(now.getDate() - 6);
  else if (id === 'month') start.setDate(now.getDate() - 29);
  else if (id !== 'today') return null;
  return { from: localStamp(start), to: localStamp(now) };
}

/** Giá trị gửi API: thêm giây và múi giờ +07:00. */
const toApi = (v, end) => (v ? `${v.length === 10 ? `${v}T${end ? '23:59' : '00:00'}` : v}:${end ? '59' : '00'}+07:00` : undefined);

/** Trạng thái khung thời gian. Mặc định "Ngày" như bản gốc; "Khoảng thời gian" để trống = toàn bộ dữ liệu. */
export function useTimeRange(initial = 'today') {
  const [preset, setPreset] = useState(initial);
  const [range, setRange] = useState(() => presetRange(initial) ?? { from: '', to: '' });
  const choose = (id) => { setPreset(id); const r = presetRange(id); if (r) setRange(r); };
  const api = { from: toApi(range.from), to: toApi(range.to, true) };
  const inRange = (t) => {
    if (!t) return true;
    const ms = new Date(t).getTime();
    if (range.from && ms < new Date(api.from).getTime()) return false;
    if (range.to && ms > new Date(api.to).getTime()) return false;
    return true;
  };
  return { preset, choose, range, setRange, api, inRange };
}

/** Nhóm nút Ngày / Tuần / Tháng / Khoảng thời gian (+ ô Từ/Đến khi chọn khoảng). */
/** hideActive: không tô nút đang chọn (màn Thống kê đếm lưu lượng của bản gốc truyền sai prop nên không có nút nào được tô). */
export function RangeTabs({ tr, className, hideActive }) {
  const { preset, choose, range, setRange } = tr;
  const invalid = range.from && range.to && range.from > range.to;
  return (
    <div className={clsx('flex flex-wrap items-center gap-2.5', className)}>
      <div role="tablist" className={clsx('inline-flex h-9 max-w-full shrink-0 items-center gap-0.5 overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden rounded-xl border border-slate-200/80 bg-slate-100 p-0.5 dark:border-slate-700/80 dark:bg-slate-800', SHADOW_2XS)}>
        {PRESETS.map((p) => (
          <button key={p.id} type="button" role="tab" aria-selected={preset === p.id && !hideActive} onClick={() => choose(p.id)}
            className={clsx('inline-flex h-full min-w-[64px] cursor-pointer items-center justify-center whitespace-nowrap rounded-lg border-0 px-3 text-xs font-bold transition-all duration-150',
              preset === p.id && !hideActive ? '!bg-brand !text-white hover:opacity-90 hover:shadow-sm' : 'text-slate-600 hover:bg-white hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700 dark:hover:text-white')}>{p.label}</button>
        ))}
      </div>
      {preset === 'custom' && (
        <div className="inline-flex flex-wrap items-center gap-2">
          {[['from', 'Từ'], ['to', 'Đến']].map(([k, l]) => (
            <div key={k} className="inline-flex h-9 shrink-0 items-center gap-1.5">
              <span className="shrink-0 select-none text-xs font-semibold text-slate-600 dark:text-slate-400">{l}</span>
              <input type="datetime-local" value={range[k]} aria-label={k === 'from' ? 'Từ ngày' : 'Đến ngày'}
                onChange={(e) => setRange((r) => ({ ...r, [k]: e.target.value }))}
                className={clsx('h-9 rounded-lg border bg-white px-2.5 text-xs font-semibold text-slate-800 shadow-sm outline-none focus:border-brand focus:ring-2 focus:ring-brand/15 dark:bg-slate-900 dark:text-slate-100',
                  invalid ? 'border-rose-500' : 'border-slate-200 dark:border-slate-700')} />
            </div>
          ))}
          {invalid && <span className="text-xs font-medium text-rose-500">Thời gian bắt đầu không được lớn hơn thời gian kết thúc</span>}
        </div>
      )}
    </div>
  );
}

/** Hàng dưới của bộ lọc: Khung thời gian bên trái, Tự động cập nhật / Xuất / Làm mới bên phải. */
export function TimeBar({ tr, auto, setAuto, onExport, onRefresh, loading, exportable = true }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-3">
      <div className="flex min-w-0 flex-col">
        <FilterLabel icon={Calendar}>Khung thời gian</FilterLabel>
        <RangeTabs tr={tr} />
      </div>
      <div className="ml-auto flex flex-wrap items-center gap-2.5">
        <AutoRefreshToggle checked={auto} onChange={setAuto} />
        {exportable && <ExportButton onClick={onExport} disabled={loading} />}
        <RefreshButton onClick={onRefresh} loading={loading} />
      </div>
    </div>
  );
}

/**
 * Tải trang lịch sử từ API (limit/offset), lọc thêm phía trình duyệt (dữ liệu ghi không đổi theo tham số).
 * match(row, q) → boolean cho ô tìm kiếm; filter(row) → điều kiện khác.
 */
export function useHistory(path, { tr, q, cameraId, extra, match, filter, auto, timeField = 'event_time', dateKeys = ['from', 'to'] }) {
  const [page, setPage] = useState({ limit: 20, offset: 0 });
  const params = { limit: page.limit, offset: page.offset, ...extra };
  if (q?.trim()) params.q = q.trim();
  if (cameraId && cameraId !== 'all') params.camera_id = cameraId;
  if (tr.api.from) { params[dateKeys[0]] = tr.api.from; if (dateKeys[2]) params[dateKeys[2]] = tr.api.from; }
  if (tr.api.to) { params[dateKeys[1]] = tr.api.to; if (dateKeys[3]) params[dateKeys[3]] = tr.api.to; }
  const query = useApi(path, params, { refetchInterval: auto ? 15000 : false });
  const all = useMemo(() => listOf(query.data), [query.data]);
  const s = (q || '').trim().toLowerCase();
  const rows = useMemo(() => all.filter((r) =>
    tr.inRange(r[timeField] ?? r.created_at) &&
    (!cameraId || cameraId === 'all' || String(r.camera_id) === String(cameraId)) &&
    (!s || (match ? match(r, s) : JSON.stringify(r).toLowerCase().includes(s))) &&
    (!filter || filter(r))), [all, s, cameraId, tr, match, filter, timeField]); // eslint-disable-line react-hooks/exhaustive-deps
  const filtered = rows.length !== all.length;
  return {
    query, all, rows, page, setPage,
    total: filtered ? rows.length : Math.max(totalOf(query.data) || 0, rows.length),
    reset: () => setPage((p) => ({ ...p, offset: 0 })),
  };
}

/** Danh sách camera để lọc: camera bật dịch vụ + camera theo mã dịch vụ + camera xuất hiện trong dữ liệu. */
export function useCameraOptions(code, rows = []) {
  const a = useApi(code ? `/ai-modules/by-code/${code}/cameras` : null, { enabled_only: true });
  const b = useApi(code ? '/cameras' : null, { limit: 500, ai_module_code: code });
  return useMemo(() => {
    const m = new Map();
    for (const c of [...listOf(a.data), ...listOf(b.data)]) if (c?.id != null && !c.deleted_at && !m.has(String(c.id))) m.set(String(c.id), { id: String(c.id), code: c.code || '', label: c.name || c.code || String(c.id) });
    for (const r of rows) if (r?.camera_id != null && !m.has(String(r.camera_id))) m.set(String(r.camera_id), { id: String(r.camera_id), code: r.camera_code || '', label: r.camera_name || r.camera_code || String(r.camera_id) });
    return [...m.values()].sort((x, y) => x.label.localeCompare(y.label, 'vi'))
      .map((c) => ({ value: c.id, label: c.code && c.code !== c.label ? `${c.label} (${c.code})` : c.label }));
  }, [a.data, b.data, rows]);
}

/** Ngày / giờ theo giờ Việt Nam như bản gốc. */
const dfmt = new Intl.DateTimeFormat('vi-VN', { timeZone: TZ, day: '2-digit', month: '2-digit', year: 'numeric' });
const tfmt = new Intl.DateTimeFormat('vi-VN', { timeZone: TZ, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
const ok = (v) => v && !Number.isNaN(new Date(v).getTime());
export const dDate = (v) => (ok(v) ? dfmt.format(new Date(v)) : '—');
export const dTime = (v) => (ok(v) ? tfmt.format(new Date(v)) : '—');

/** Xuất CSV các dòng đang hiển thị (bản gốc xuất Excel từ máy chủ). */
export function exportCsv(fileBase, headers, rows) {
  const esc = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const csv = '\ufeff' + [headers, ...rows].map((r) => r.map(esc).join(',')).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = `${fileBase}_${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(a); a.click(); a.remove(); URL.revokeObjectURL(url);
}
