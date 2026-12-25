// Dữ liệu & tiện ích dùng chung cho màn Quản trị bản quyền (/admin/licenses).
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { useApi, listOf } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { AlertTriangle, CheckCircle2, Clock, XCircle } from 'lucide-react';
import { SearchBox as SearchInput } from './AdminDevicesUi';
import { objOf } from './AdminKit';

export const STATUS_FILTERS = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'ACTIVE', label: 'Đang kích hoạt' },
  { id: 'EXPIRING_SOON', label: 'Sắp hết hạn (<30 ngày)' },
  { id: 'UNUSED', label: 'Chưa kích hoạt' },
  { id: 'EXPIRED', label: 'Hết hạn' },
  { id: 'REVOKED', label: 'Đã thu hồi' },
];

const STATUS_META = {
  ACTIVE: ['border-emerald-500/20 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400', 'Đang hoạt động', CheckCircle2],
  UNUSED: ['border-blue-500/20 bg-blue-500/10 text-blue-700 dark:text-blue-400', 'Chưa kích hoạt', Clock],
  REVOKED: ['border-rose-500/20 bg-rose-500/10 text-rose-700 dark:text-rose-400', 'Đã thu hồi', XCircle],
  EXPIRED: ['border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-400', 'Hết hạn', AlertTriangle],
};
export function LicenseStatus({ status }) {
  const [cls, label, Icon] = STATUS_META[String(status || 'UNUSED').toUpperCase()] ?? STATUS_META.UNUSED;
  return <span className={clsx('inline-flex items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-semibold', cls)}><Icon className="h-3 w-3 shrink-0" />{label}</span>;
}

export const validityText = (l) => (l.is_permanent || !l.valid_to ? 'Vĩnh viễn' : `Hết hạn: ${fmtDate(l.valid_to)}`);

/** Bỏ các mã module không phải AI thật (nhóm danh mục) */
const HIDDEN = new Set(['ANOMALY', 'RETAIL']);
export const aiModulesOf = (list) => list.filter((m) => m.code && !HIDDEN.has(String(m.code).toUpperCase()) && String(m.module_type || 'AI').toUpperCase() !== 'CATEGORY');

/**
 * Danh sách bản quyền: gọi /admin/licenses như bản gốc. Khi không có dữ liệu (bản ghi không có endpoint admin),
 * lấy các bản quyền đã ghi của tổ chức qua /licenses/my-entitlements để màn không trống.
 */
export function useLicenses() {
  const admin = useApi('/admin/licenses', { limit: 200, offset: 0 });
  const ent = useApi('/licenses/my-entitlements');
  const orgs = useOrganizations();
  const rows = useMemo(() => {
    const own = listOf(admin.data);
    if (own.length) return own;
    const body = ent.data ?? {};
    const orgName = (id) => orgs.find((o) => String(o.id) === String(id))?.name;
    return listOf(body).map((l) => ({
      ...l,
      id: l.license_id ?? l.id,
      company_id: l.company_id ?? body.company_id,
      company_name: l.company_name ?? orgName(body.company_id),
      subject_display: l.subject_display ?? l.metadata?.bundle_name ?? l.subject_key_display,
      max_sites: l.max_sites ?? l.limits?.max_sites ?? l.metadata?.max_sites,
      max_retention_days: l.max_retention_days ?? l.limits?.max_retention_days ?? l.metadata?.max_retention_days,
      iot_enabled: l.iot_enabled ?? l.limits?.iot_enabled ?? l.metadata?.iot_enabled,
      ai_module_keys: l.metadata?.ai_module_keys ?? [],
      note: l.metadata?.note,
    }));
  }, [admin.data, ent.data, orgs]);
  return { rows, isLoading: admin.isLoading || ent.isLoading, error: admin.error, refetch: () => { admin.refetch(); ent.refetch(); } };
}

export function useOrganizations() {
  const q = useApi('/user-management/organizations', { page: 1, page_size: 100 });
  return useMemo(() => listOf(q.data), [q.data]);
}

/** Danh mục: tổ chức, module AI, gói mẫu. /admin/licenses/catalog → bổ sung từ API đã ghi. */
export function useCatalog(licenses = []) {
  const cat = objOf(useApi('/admin/licenses/catalog').data);
  const orgs = useOrganizations();
  const mods = useApi('/ai-modules', { include_categories: true, include_disabled: true, limit: 500 });
  return useMemo(() => {
    const ai = aiModulesOf(cat.ai_modules?.length ? cat.ai_modules : listOf(mods.data));
    let bundles = Array.isArray(cat.bundles) ? cat.bundles : [];
    if (!bundles.length) {
      const seen = new Map();
      for (const l of licenses) {
        const code = l.metadata?.bundle_code ?? l.plan_code;
        if (!code || l.is_basic_package || seen.has(code)) continue;
        seen.set(code, { code, name: l.metadata?.bundle_name ?? code, modules: l.ai_module_keys ?? [], max_cameras: l.max_cameras, max_sites: l.max_sites, max_retention_days: l.max_retention_days, is_permanent: l.is_permanent });
      }
      bundles = [...seen.values()];
    }
    const basicLic = licenses.find((l) => l.is_basic_package);
    const basic = cat.basic_template ?? (basicLic ? {
      name: basicLic.metadata?.bundle_name ?? 'Gói Cơ Bản Vĩnh Viễn (Mặc định)', description: basicLic.note, max_cameras: basicLic.max_cameras,
      max_sites: basicLic.max_sites, max_retention_days: basicLic.max_retention_days, iot_enabled: !!basicLic.iot_enabled, ai_module_keys: basicLic.ai_module_keys,
    } : { name: 'Gói Cơ Bản Vĩnh Viễn (Mặc định)', max_cameras: 10, max_sites: 1, max_retention_days: 7, iot_enabled: false, ai_module_keys: [] });
    return { organizations: cat.organizations?.length ? cat.organizations : orgs, aiModules: ai, bundles, basic };
  }, [cat, orgs, mods.data, licenses]);
}

/** Chọn nhiều module AI: tìm kiếm, lọc Đã chọn/Chưa chọn, chọn tất cả. value = mảng mã module */
export function ModulePicker({ modules, value, onChange, single }) {
  const [q, setQ] = useState('');
  const [f, setF] = useState('ALL');
  const set = new Set(value);
  const shown = modules.filter((m) => (!q || `${m.code} ${m.name}`.toLowerCase().includes(q.toLowerCase()))
    && (f === 'ALL' || (f === 'ON' ? set.has(m.code) : !set.has(m.code))));
  const toggle = (code) => {
    if (single) return onChange([code]);
    const n = new Set(set); n.has(code) ? n.delete(code) : n.add(code); onChange([...n]);
  };
  return (
    <div className="rounded-lg border border-line">
      <div className="flex flex-wrap items-center gap-2 border-b border-line p-2">
        <SearchInput value={q} onChange={setQ} placeholder="Tìm module AI, bài toán con..." className="min-w-[180px] flex-1" />
        {!single && (
          <>
            {[['ALL', 'Tất cả'], ['ON', 'Đã chọn'], ['OFF', 'Chưa chọn']].map(([k, l]) => (
              <button key={k} type="button" onClick={() => setF(k)} className={clsx('rounded-md px-2 py-1 text-xs font-medium', f === k ? 'bg-brand text-white' : 'text-ink-soft hover:bg-bg-muted')}>{l}</button>
            ))}
            <button type="button" className="text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline" onClick={() => onChange(modules.map((m) => m.code))}>Chọn tất cả</button>
            <button type="button" className="text-xs font-semibold text-ink-soft hover:underline" onClick={() => onChange([])}>Bỏ chọn</button>
            <span className="text-xs text-ink-mute">Đã chọn {set.size}/{modules.length}</span>
          </>
        )}
      </div>
      <div className="grid max-h-56 gap-1 overflow-y-auto p-2 sm:grid-cols-2">
        {shown.map((m) => (
          <label key={m.code} className={clsx('flex cursor-pointer items-start gap-2 rounded-md border px-2 py-1.5 text-xs', set.has(m.code) ? 'border-brand/50 bg-sky-50 dark:bg-sky-900/20' : 'border-transparent hover:bg-bg-muted')}>
            <input type={single ? 'radio' : 'checkbox'} checked={set.has(m.code)} onChange={() => toggle(m.code)} className="mt-0.5" />
            <span className="min-w-0"><span className="block truncate font-medium text-ink">{m.name}</span><span className="font-mono text-2xs text-ink-mute">{m.code}</span></span>
          </label>
        ))}
        {!shown.length && <p className="col-span-full py-4 text-center text-xs text-ink-mute">Không tìm thấy module AI phù hợp</p>}
      </div>
    </div>
  );
}

/** Văn bản tóm tắt để sao chép (giống bản gốc) */
export function summaryText(l) {
  const until = l.valid_to && !l.is_permanent ? ` (Đến ${fmtDate(l.valid_to)})` : '';
  return [
    '=== THÔNG TIN BẢN QUYỀN VMS ===',
    `Tổ chức: ${l.company_name || 'Chưa gán tổ chức'}`,
    `Loại bản quyền: ${l.subject_display || l.subject_type}`,
    `Gói (Plan): ${l.plan_code}`,
    `Module áp dụng: ${(l.ai_module_keys ?? []).join(', ') || '—'}`,
    `Hạn mức Camera: ${l.used_cameras ?? 0}/${l.max_cameras ?? 'Không giới hạn'} camera`,
    `Lưu trữ tối đa: ${l.max_retention_days ?? '—'} ngày`,
    `Thời hạn: ${l.is_permanent ? 'Vĩnh viễn' : `${l.days_remaining ?? '—'} ngày`}${until}`,
    `Trạng thái: ${l.status}`,
    `Mã License Key: ${l.license_key ?? l.license_key_prefix ?? ''}`,
  ].join('\n');
}

export const copy = (text) => navigator.clipboard?.writeText(text).catch(() => {});
