// Modal của màn Vai trò & Phân quyền: thêm/sửa/xem ma trận quyền, nhân bản sang doanh nghiệp, khởi tạo từ mẫu.
import { Fragment, useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { Shield, ShieldPlus, Copy, Building2, Wand2, Search, Sparkles, Check } from 'lucide-react';
import { api } from '@/lib/api';
import { LModal, LButton, LInput, LSelect, FormRow, slugify } from './AdminUsersUi';

export const RESOURCE_GROUPS = [
  { label: 'Vận hành', items: [['dashboard', 'Dashboard (Bảng điều khiển)'], ['reports', 'Báo cáo thông minh'], ['live_monitoring', 'Giám Sát Trực Tiếp'], ['ptz', 'Điều khiển PTZ'], ['playback', 'Phát lại'], ['events', 'Quản lý sự kiện'], ['hierarchy', 'Cây tổ chức'], ['sites', 'Quản lý Cơ sở & Khu vực'], ['zones', 'Quản lý Phân vùng & Camera'], ['floorplans', 'Bản đồ mặt bằng'], ['devices', 'Quản Lý Camera'], ['sops', 'Quy trình SOP']] },
  { label: 'Dịch Vụ AI', items: [['ai_configurations', 'Hệ thống AI (Cấu hình AI)']] },
  { label: 'Cấu hình & Thiết bị', items: [['iot_devices', 'Quản lý thiết bị IoT'], ['ip_speakers', 'Loa thông báo IP & Đàm thoại'], ['iot_history', 'Lịch sử thiết bị IoT'], ['storage', 'Quản Lý Lưu Trữ'], ['areas', 'Khu Vực'], ['tools', 'Công Cụ']] },
  { label: 'Quản trị hệ thống', items: [['system', 'Quản Trị Hệ Thống'], ['organizations', 'Doanh nghiệp & Tổ chức'], ['departments', 'Phòng ban & Bộ phận'], ['users', 'Người dùng & Tài khoản'], ['roles', 'Vai trò & Quyền hạn'], ['licenses', 'Giấy phép'], ['features', 'Tính năng Doanh nghiệp (Entitlements)'], ['system_logs', 'Nhật ký hệ thống & Traffic API']] },
];
export const RESOURCE_LABEL = Object.fromEntries(RESOURCE_GROUPS.flatMap((g) => g.items));
const ACTIONS = [['read', 'Xem'], ['create', 'Thêm'], ['update', 'Sửa'], ['delete', 'Xóa'], ['import', 'Nhập'], ['export', 'Xuất']];
const EXTRA = { ptz: [['operate', 'Vận hành điều khiển']], events: [['ack', 'Tiếp nhận cảnh báo']] };
const SCOPES = [{ value: 'system', label: 'Hệ thống' }, { value: 'organization', label: 'Đơn vị' }, { value: 'department', label: 'Phòng ban' }, { value: 'zone', label: 'Phân vùng' }, { value: 'personal', label: 'Cá nhân' }];
const errMsg = (e, fb) => (typeof e?.body?.detail === 'string' ? e.body.detail : e?.message) || fb;

/** Thêm / sửa / xem vai trò kèm ma trận quyền (POST /roles, PUT /roles/:id). */
export function RoleFormModal({ open, role, readOnly, orgId, organizations, onClose, onSuccess }) {
  const editing = !!role?.id;
  const [f, setF] = useState({});
  const [perm, setPerm] = useState({});
  const [errs, setErrs] = useState({});
  const [busy, setBusy] = useState(false);
  const [q, setQ] = useState('');
  useEffect(() => {
    if (!open) return;
    setErrs({}); setQ('');
    setF({ name: role?.name || '', code: role?.code || '', scope: role?.scope || 'organization', status: role?.status || 'active', can_manage_subordinates: !!role?.can_manage_subordinates, organization_id: String(role?.organization_id ?? orgId ?? '') });
    const p = {};
    for (const [k, v] of Object.entries(role?.permissions || {})) if (Array.isArray(v) && !k.endsWith('_tabs') && k !== 'sub_tabs') p[k] = [...v];
    setPerm(p);
  }, [open, role, orgId]);
  const set = (k) => (v) => setF((p) => ({ ...p, [k]: v?.target ? v.target.value : v }));
  const has = (r, a) => perm[r]?.includes(a) || perm[r]?.includes('*');
  const toggle = (r, a) => !readOnly && setPerm((p) => { const cur = p[r] ?? []; return { ...p, [r]: cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a] }; });
  const toggleRow = (r, acts) => !readOnly && setPerm((p) => ({ ...p, [r]: acts.every(([a]) => p[r]?.includes(a)) ? [] : acts.map(([a]) => a) }));
  const groups = useMemo(() => RESOURCE_GROUPS.map((g) => ({ ...g, items: g.items.filter(([k, l]) => !q || `${k} ${l}`.toLowerCase().includes(q.toLowerCase())) })).filter((g) => g.items.length), [q]);

  const submit = async () => {
    const e = {};
    if (!f.name.trim()) e.name = 'Tên vai trò là bắt buộc'; else if (f.name.length > 100) e.name = 'Tên vai trò không được vượt quá 100 ký tự.';
    if (!f.code.trim()) e.code = 'Mã vai trò là bắt buộc'; else if (f.code.length > 50) e.code = 'Mã vai trò không được vượt quá 50 ký tự.';
    if (!Object.values(perm).some((v) => v.length)) e.permissions = 'Vai trò phải có ít nhất 1 phân quyền, không được để trống phân quyền.';
    setErrs(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const body = { code: f.code.trim(), name: f.name.trim(), permissions: { ...(role?.permissions || {}), ...perm }, scope: f.scope, can_manage_subordinates: f.can_manage_subordinates, status: f.status, organization_id: f.organization_id ? Number(f.organization_id) : null };
      if (editing) await api.put(`/user-management/roles/${role.id}`, body); else await api.post('/user-management/roles', body);
      onSuccess(editing ? 'Cập nhật vai trò thành công' : 'Tạo vai trò mới thành công');
    } catch (ex) { setErrs({ form: errMsg(ex, editing ? 'Cập nhật vai trò thất bại' : 'Không thể tạo vai trò mới') }); } finally { setBusy(false); }
  };

  const title = readOnly ? `Xem quyền vai trò: ${role?.name}` : editing ? 'Chỉnh Sửa Vai Trò' : 'Thêm vai trò';
  return (
    <LModal open={open} onClose={busy ? undefined : onClose} size="xl" icon={editing || readOnly ? Shield : ShieldPlus} title={title}
      footer={readOnly ? <LButton variant="secondary" onClick={onClose}>Đóng</LButton>
        : <><LButton variant="ghost" onClick={onClose} disabled={busy}>Hủy</LButton><LButton loading={busy} onClick={submit}>{editing ? 'Lưu thay đổi' : 'Tạo vai trò'}</LButton></>}>
      <div className="flex flex-col gap-4">
        {errs.form && <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400">{errs.form}</p>}
        {!readOnly && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormRow label="Tên vai trò" required error={errs.name}><LInput value={f.name ?? ''} onChange={set('name')} invalid={!!errs.name} placeholder="Nhập tên vai trò..." /></FormRow>
            <FormRow label="Mã vai trò" required error={errs.code}>
              <div className="relative flex items-center">
                <LInput value={f.code ?? ''} onChange={set('code')} invalid={!!errs.code} placeholder="Nhập mã vai trò..." className="pr-9" />
                <button type="button" title="Tạo mã từ tên" aria-label="Tạo mã từ tên" onClick={() => setF((p) => ({ ...p, code: slugify(p.name).slice(0, 50) }))} className="absolute right-2 rounded-md p-1 text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/60"><Wand2 size={15} /></button>
              </div>
            </FormRow>
            <FormRow label="Phạm vi Doanh nghiệp">
              <LSelect value={f.organization_id} onChange={set('organization_id')} options={[{ value: '', label: 'Toàn hệ thống' }, ...organizations.map((o) => ({ value: String(o.id), label: o.name }))]} />
            </FormRow>
            <FormRow label="Phạm vi"><LSelect value={f.scope} onChange={set('scope')} options={SCOPES} /></FormRow>
            <FormRow label="Trạng thái"><LSelect value={f.status} onChange={set('status')} options={[{ value: 'active', label: 'Hoạt động' }, { value: 'inactive', label: 'Không hoạt động' }]} /></FormRow>
            <label className="flex items-center gap-2 self-end pb-2 text-xs font-bold text-slate-600 dark:text-slate-300">
              <input type="checkbox" checked={!!f.can_manage_subordinates} onChange={(e) => set('can_manage_subordinates')(e.target.checked)} className="h-4 w-4 rounded border-slate-300 accent-blue-600" />Quản lý cấp dưới
            </label>
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">Bảng phân quyền tài nguyên</h3>
          <div className="relative w-full sm:w-80">
            <Search size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm tài nguyên, quyền hạn hoặc tab con..." className="h-8 w-full rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs outline-none focus:border-blue-600 dark:border-slate-700 dark:bg-slate-900" />
          </div>
        </div>
        {errs.permissions && <p className="text-xs font-semibold text-rose-700 dark:text-rose-300">{errs.permissions}</p>}
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[720px] text-left text-xs">
            <thead className="bg-slate-100/90 dark:bg-[#1e293b]">
              <tr>
                <th className="px-3 py-2.5 font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-100">Tài nguyên</th>
                {ACTIONS.map(([a, l]) => <th key={a} className="px-2 py-2.5 text-center font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-100">{l}</th>)}
                <th className="px-2 py-2.5 text-center font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-100">Khác</th>
              </tr>
            </thead>
            <tbody>
              {!groups.length && <tr><td colSpan={8} className="py-6 text-center italic text-slate-500 dark:text-slate-400">Không tìm thấy quyền phù hợp</td></tr>}
              {groups.map((g) => (
                <Fragment key={g.label}>
                  <tr className="bg-slate-50 dark:bg-slate-900/60"><td colSpan={8} className="px-3 py-1.5 text-2xs font-bold uppercase tracking-wider text-blue-700 dark:text-blue-400">{g.label}</td></tr>
                  {g.items.map(([r, label]) => (
                    <tr key={r} className="border-t border-slate-200/80 dark:border-slate-800">
                      <td className="px-3 py-2">
                        <button type="button" disabled={readOnly} onClick={() => toggleRow(r, ACTIONS)} className="text-left font-semibold text-slate-900 disabled:cursor-default dark:text-slate-100">{label}</button>
                        <code className="ml-1.5 text-2xs text-slate-500 dark:text-slate-400">{r}</code>
                      </td>
                      {ACTIONS.map(([a]) => <td key={a} className="px-2 py-2 text-center"><Cell on={has(r, a)} readOnly={readOnly} onClick={() => toggle(r, a)} label={`${label}: ${a}`} /></td>)}
                      <td className="px-2 py-2 text-center">
                        {(EXTRA[r] ?? []).map(([a, l]) => <span key={a} className="inline-flex items-center gap-1" title={l}><Cell on={has(r, a)} readOnly={readOnly} onClick={() => toggle(r, a)} label={l} /><span className="text-2xs text-slate-500 dark:text-slate-400">{l}</span></span>)}
                      </td>
                    </tr>
                  ))}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </LModal>
  );
}

const Cell = ({ on, onClick, readOnly, label }) => (
  <button type="button" aria-label={label} aria-pressed={on} disabled={readOnly} onClick={onClick}
    className={clsx('inline-grid h-5 w-5 place-items-center rounded border transition-colors disabled:cursor-default', on ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-300 bg-white dark:border-slate-600 dark:bg-slate-900')}>
    {on && <Check size={13} />}
  </button>
);

/** Nhân bản vai trò sang doanh nghiệp (POST /roles/:id/clone-to-org). */
export function CloneRoleModal({ role, organizations, defaultOrgId, onClose, onSuccess }) {
  const [org, setOrg] = useState('');
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const fill = (id) => {
    const o = organizations.find((x) => String(x.id) === String(id));
    const c = o?.code || (id ? `ORG${id}` : 'CLONE');
    setOrg(id); setCode(`${role.code}_${c}`.toUpperCase().replace(/[^A-Z0-9_]/g, '_').slice(0, 50));
    setName((o?.name ? `${role.name} (${o.name})` : `${role.name} (Bản sao)`).slice(0, 100));
  };
  useEffect(() => { if (role) fill(defaultOrgId || String(organizations[0]?.id ?? '')); }, [role]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = async () => {
    if (!org) return setErr('Vui lòng chọn Doanh nghiệp đích');
    if (!code.trim()) return setErr('Mã vai trò không được để trống');
    if (!name.trim()) return setErr('Tên vai trò không được để trống');
    setBusy(true);
    try { await api.post(`/user-management/roles/${role.id}/clone-to-org`, { target_organization_id: Number(org), new_code: code.trim(), new_name: name.trim() }); onSuccess('Nhân bản vai trò thành công sang Doanh nghiệp'); }
    catch (e) { setErr(errMsg(e, 'Nhân bản vai trò thất bại')); } finally { setBusy(false); }
  };
  return (
    <LModal open={!!role} onClose={onClose} title="Nhân bản vai trò sang Doanh nghiệp" description="Tạo bản sao vai trò riêng biệt để doanh nghiệp có thể tự quản lý và phân quyền" icon={Copy}
      footer={<><LButton variant="ghost" onClick={onClose} disabled={busy}>Hủy</LButton><LButton icon={Copy} loading={busy} onClick={submit}>Nhân bản ngay</LButton></>}>
      <div className="flex flex-col gap-4 py-1">
        <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-blue-200/60 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400"><Shield size={16} /></div>
            <div><span className="block text-xs text-slate-500 dark:text-slate-400">Vai trò nguồn (Mẫu):</span><span className="text-sm font-bold text-slate-900 dark:text-white">{role?.name}</span></div>
          </div>
          <code className="rounded bg-slate-200/70 px-2 py-0.5 font-mono text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">{role?.code}</code>
        </div>
        {err && <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400">{err}</p>}
        <FormRow label={<><Building2 size={14} className="text-blue-500" />Doanh nghiệp tiếp nhận</>} required hint="Vai trò sau khi nhân bản sẽ thuộc quyền sở hữu riêng của đơn vị này.">
          <LSelect value={org} onChange={fill} options={[{ value: '', label: 'Chọn Doanh nghiệp tiếp nhận' }, ...organizations.map((o) => ({ value: String(o.id), label: `${o.name}${o.code ? ` (${o.code})` : ''}` }))]} />
        </FormRow>
        <FormRow label="Mã vai trò mới" required><LInput value={code} onChange={(e) => setCode(e.target.value)} placeholder="Nhập mã vai trò..." /></FormRow>
        <FormRow label="Tên vai trò mới" required><LInput value={name} onChange={(e) => setName(e.target.value)} placeholder="Nhập tên vai trò..." /></FormRow>
      </div>
    </LModal>
  );
}

const CANONICAL = [['ORG_ADMIN', 'Quản trị viên Doanh nghiệp'], ['SITE_ADMIN', 'Quản trị Cơ sở'], ['ZONE_ADMIN', 'Quản trị Phân vùng'], ['STAFF', 'Nhân viên vận hành']];

/** Khởi tạo bộ vai trò chuẩn từ mẫu (POST /roles/init-templates-for-org). */
export function InitRolesModal({ open, organizations, defaultOrgId, onClose, onSuccess }) {
  const [org, setOrg] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { if (open) { setOrg(defaultOrgId || ''); setErr(''); } }, [open, defaultOrgId]);
  const submit = async () => {
    if (!org) return setErr('Vui lòng chọn Doanh nghiệp đích');
    setBusy(true);
    try {
      const r = await api.post(`/user-management/roles/init-templates-for-org?organization_id=${org}`, {});
      const name = organizations.find((o) => String(o.id) === String(org))?.name ?? org;
      onSuccess(`Khởi tạo thành công ${r?.created ?? r?.data?.created ?? CANONICAL.length} vai trò chuẩn cho ${name}.`);
    } catch (e) { setErr(errMsg(e, 'Khởi tạo vai trò từ mẫu thất bại')); } finally { setBusy(false); }
  };
  return (
    <LModal open={open} onClose={onClose} icon={Sparkles} iconClass="bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-400"
      title="Khởi tạo vai trò từ mẫu hệ thống" description="Dành riêng cho Super Admin: Khởi tạo toàn bộ bộ vai trò chuẩn cho Doanh nghiệp"
      footer={<><LButton variant="ghost" onClick={onClose} disabled={busy}>Hủy</LButton><LButton icon={Sparkles} loading={busy} onClick={submit}>{busy ? 'Đang khởi tạo...' : 'Khởi tạo vai trò chuẩn'}</LButton></>}>
      <div className="flex flex-col gap-4">
        {err && <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-400">{err}</p>}
        <FormRow label="Doanh nghiệp mục tiêu" required>
          <LSelect value={org} onChange={setOrg} options={[{ value: '', label: '-- Chọn Doanh nghiệp --' }, ...organizations.map((o) => ({ value: String(o.id), label: o.name }))]} />
        </FormRow>
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60">
          <p className="mb-2 text-xs font-bold text-slate-600 dark:text-slate-300">Bộ 4 vai trò chuẩn hệ thống:</p>
          <ul className="grid gap-1.5 sm:grid-cols-2">
            {CANONICAL.map(([c, n]) => <li key={c} className="flex items-center gap-2 text-xs"><code className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-2xs dark:bg-slate-800">{c}</code><span>{n}</span></li>)}
          </ul>
        </div>
        <p className="text-2xs text-slate-500 dark:text-slate-400">Tài khoản thuộc Doanh nghiệp này đang gán vai trò mẫu sẽ tự động được chuyển liên kết sang vai trò của đơn vị mình.</p>
      </div>
    </LModal>
  );
}
