// Cấu hình các gói bản quyền (gói cơ bản mặc định + gói AI mẫu) — /admin/licenses.
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { Boxes, Plus, Trash2 } from 'lucide-react';
import { Btn, Dialog, FieldLabel, inputCls } from './AdminDevicesUi';
import { ModulePicker } from './AdminLicensesData';

const BASIC = 'BASIC_PERMANENT';

function formOf(code, catalog) {
  if (code === BASIC) {
    const b = catalog.basic;
    return { code: BASIC, name: b.name ?? 'Gói Cơ Bản Vĩnh Viễn (Mặc định)', description: b.description ?? '', max_cameras: b.max_cameras ?? 10, max_sites: b.max_sites ?? 1,
      iot_enabled: !!b.iot_enabled, max_retention_days: b.max_retention_days ?? 7, valid_days: 365, is_permanent: true, modules: b.ai_module_keys ?? [], apply: false };
  }
  const p = catalog.bundles.find((x) => x.code === code);
  if (!p) return { code: '', name: '', description: '', max_cameras: 15, max_sites: 2, iot_enabled: false, max_retention_days: 15, valid_days: 365, is_permanent: false, modules: [], apply: false };
  return { code: p.code, name: p.name ?? p.code, description: p.description ?? '', max_cameras: p.max_cameras ?? 15, max_sites: p.max_sites ?? 2, iot_enabled: !!p.iot_enabled,
    max_retention_days: p.max_retention_days ?? 15, valid_days: p.valid_days ?? 365, is_permanent: !!p.is_permanent, modules: p.modules ?? [], apply: false };
}

export function PackagesModal({ open, catalog, saving, onClose, onSave, onDelete, onError }) {
  const [sel, setSel] = useState(BASIC);
  const [v, setV] = useState(() => formOf(BASIC, catalog));
  useEffect(() => { if (open) setV(formOf(sel, catalog)); }, [open, sel, catalog]);
  const set = (k) => (val) => setV((p) => ({ ...p, [k]: val?.target ? (val.target.type === 'checkbox' ? val.target.checked : val.target.value) : val }));
  const isBasic = sel === BASIC;
  const isNew = sel === '__new__';

  const submit = () => {
    if (!v.name.trim()) return onError('Vui lòng nhập tên gói bản quyền');
    if (isBasic) {
      return onSave('PUT', '/admin/licenses/basic-template', { name: v.name.trim(), description: v.description.trim(), max_cameras: Math.max(1, +v.max_cameras || 10), max_sites: Math.max(1, +v.max_sites || 1),
        iot_enabled: !!v.iot_enabled, max_retention_days: Math.max(1, +v.max_retention_days || 7), ai_module_keys: v.modules, apply_to_existing_orgs: !!v.apply }, v.name.trim(), true);
    }
    return onSave('POST', '/admin/licenses/packages', { code: v.code.trim() || undefined, name: v.name.trim(), description: v.description.trim(), modules: v.modules, max_cameras: Math.max(1, +v.max_cameras || 15),
      max_sites: Math.max(0, +v.max_sites || 0), iot_enabled: !!v.iot_enabled, max_retention_days: Math.max(1, +v.max_retention_days || 15), valid_days: v.is_permanent ? null : Math.max(1, +v.valid_days || 365),
      is_permanent: !!v.is_permanent, apply_to_assigned_orgs: !!v.apply }, v.name.trim(), false);
  };

  const items = [{ code: BASIC, name: catalog.basic.name ?? 'Gói Cơ Bản Vĩnh Viễn (Mặc định)', count: (catalog.basic.ai_module_keys ?? []).length, basic: true },
    ...catalog.bundles.map((b) => ({ code: b.code, name: b.name, count: (b.modules ?? []).length }))];

  return (
    <Dialog open={open} onClose={onClose} icon={Boxes} size="xl" title="Cấu hình các gói bản quyền (Gói cơ bản & Gói AI mẫu)" subtitle="Quản lý gói cơ bản mặc định, các gói AI chuyên ngành và tạo gói tùy chỉnh"
      footer={<div className="flex w-full justify-between gap-2">
        {!isBasic && !isNew ? <Btn icon={Trash2} className="border-rose-200 text-rose-700 dark:text-rose-300 hover:bg-rose-50" onClick={() => onDelete(v.code, v.name)}>Xóa gói mẫu</Btn> : <span />}
        <div className="flex gap-2"><Btn onClick={onClose}>Hủy bỏ</Btn><Btn variant="primary" loading={saving} onClick={submit}>{isNew ? 'Tạo & lưu gói mới' : 'Lưu cấu hình gói'}</Btn></div>
      </div>}>
      <div className="grid gap-4 md:grid-cols-[240px_1fr]">
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">Chọn gói bản quyền cần cấu hình</p>
          {items.map((it) => (
            <button key={it.code} type="button" onClick={() => setSel(it.code)}
              className={clsx('rounded-xl border p-2.5 text-left text-xs', sel === it.code ? 'border-blue-500 bg-blue-500/10 ring-1 ring-blue-500/20' : 'border-slate-200 hover:border-slate-300 dark:border-slate-700')}>
              <span className="block font-bold text-slate-900 dark:text-white">{it.name}</span>
              <span className="font-mono text-2xs text-slate-500 dark:text-slate-400">{it.code} · {it.count} module</span>
              {it.basic && <span className="ml-1 rounded bg-emerald-500/15 px-1 text-2xs font-bold text-emerald-700 dark:text-emerald-300">Gói cơ bản</span>}
            </button>
          ))}
          <Btn icon={Plus} variant="soft" onClick={() => setSel('__new__')} className={clsx(isNew && 'ring-1 ring-blue-500/30')}>Thêm gói mới</Btn>
        </div>
        <div className="grid content-start gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <FieldLabel label="Tên gói bản quyền *"><input className={inputCls} value={v.name} onChange={set('name')} placeholder="VD: Gói AI Bán Hàng (Retail), Gói AI Cơ Bản..." /></FieldLabel>
            <FieldLabel label="Mã gói (Plan Code)"><input className={inputCls} value={v.code} onChange={set('code')} placeholder="Tự sinh nếu để trống" disabled={!isNew} /></FieldLabel>
          </div>
          <FieldLabel label="Mô tả ngắn"><input className={inputCls} value={v.description} onChange={set('description')} placeholder="Mô tả phạm vi áp dụng của gói..." /></FieldLabel>
          <div className="grid gap-3 sm:grid-cols-3">
            <FieldLabel label="Số camera tối đa *"><input type="number" className={inputCls} value={v.max_cameras} onChange={set('max_cameras')} /></FieldLabel>
            <FieldLabel label="Số cơ sở mặc định *"><input type="number" className={inputCls} value={v.max_sites} onChange={set('max_sites')} /></FieldLabel>
            <FieldLabel label="Ghi hình lưu trữ (ngày) *"><input type="number" className={inputCls} value={v.max_retention_days} onChange={set('max_retention_days')} /></FieldLabel>
          </div>
          {!isBasic && (
            <div className="flex items-end gap-2">
              <FieldLabel label="Thời hạn mặc định" className="flex-1"><input type="number" className={inputCls} value={v.is_permanent ? '' : v.valid_days} placeholder={v.is_permanent ? 'Vĩnh viễn' : ''} disabled={v.is_permanent} onChange={set('valid_days')} /></FieldLabel>
              <Btn onClick={() => set('is_permanent')(!v.is_permanent)}>{v.is_permanent ? 'Đổi sang có hạn' : 'Đặt Vĩnh viễn'}</Btn>
            </div>
          )}
          <label className="flex cursor-pointer items-center justify-between gap-2 rounded-lg border border-slate-200 p-2.5 text-xs font-medium dark:border-slate-700">
            <span>Bao gồm chức năng IoT (Thiết bị & Lịch sử cảm biến)<span className="ml-2 text-2xs text-slate-500 dark:text-slate-400">{v.iot_enabled ? 'Đang bật trong gói này' : 'Không bao gồm IoT'}</span></span>
            <input type="checkbox" checked={v.iot_enabled} onChange={set('iot_enabled')} />
          </label>
          <FieldLabel label={isBasic ? 'Danh sách module AI trong gói cơ bản' : 'Danh sách module AI thuộc gói này'}>
            <ModulePicker modules={catalog.aiModules} value={v.modules} onChange={set('modules')} />
          </FieldLabel>
          <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-amber-300 bg-amber-50/60 p-2.5 text-xs font-medium text-amber-800 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-300">
            <input type="checkbox" checked={v.apply} onChange={set('apply')} className="mt-0.5" />
            {isBasic ? 'Áp dụng & đồng bộ ngay gói cơ bản này cho toàn bộ doanh nghiệp hiện có' : 'Đồng bộ ngay hạn mức & danh sách module AI cho các doanh nghiệp đang dùng gói này'}
          </label>
        </div>
      </div>
    </Dialog>
  );
}
