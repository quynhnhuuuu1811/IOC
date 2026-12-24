// Hộp thoại Thêm / Chỉnh sửa vai trò (bản gốc: InitOrgRolesModal chunk, RoleModal "As").
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { AlertCircle, Building2, LayoutGrid, Layers, Loader2, Lock, Save, Search, Shield, WandSparkles, X } from 'lucide-react';
import { api } from '@/lib/api';
import { Button, Dialog, Input, Select, toast } from '../../components/ui';
import { errMsg, P } from '../../data';
import { SCOPE_OPTIONS } from '../../lib';
import { SUB_TAB_PAGES } from './subTabPages';
import {
  MATRIX_ACTIONS, MATRIX_GROUPS, RESOURCE_LABELS, ROLE_PRESETS, SUB_TAB_SECTIONS, AI_DOMAINS, AI_DOMAIN_OF, HIDDEN_SUB_TAB_PAGES,
  applicable, emptyMatrix, matrixFromPermissions, matrixFromGrants, fold,
} from './roleMeta';

const LABEL = 'text-xs font-bold text-slate-700 dark:text-[var(--color-text-secondary)]';
const SCOPES = SCOPE_OPTIONS.filter((o) => o.value !== 'area');
const STATUSES = [{ value: 'active', label: 'Hoạt động' }, { value: 'inactive', label: 'Không hoạt động' }];
const slugify = (s) => fold(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

const ALL_DASH = SUB_TAB_PAGES.dashboard.tabs.map(([id]) => id);
function initialSubTabs(role) {
  const st = role?.permissions?.sub_tabs || {};
  const out = {};
  Object.keys(SUB_TAB_PAGES).forEach((k) => {
    const saved = Array.isArray(st[k]) ? st[k] : Array.isArray(role?.permissions?.[`${k}_tabs`]) ? role.permissions[`${k}_tabs`] : null;
    if (role) out[k] = saved || (k === 'system' ? ['me'] : []);
    else out[k] = k === 'dashboard' ? ALL_DASH : k === 'system' ? ['me'] : [];
  });
  return out;
}

const SYSTEM_READ_RES = ['system', 'organizations', 'departments', 'users', 'roles', 'licenses', 'system_logs'];

export default function RoleFormModal({ open, role, organizations = [], orgId, onClose, onSaved }) {
  const editing = !!role?.id;
  const [form, setForm] = useState({});
  const [matrix, setMatrix] = useState(emptyMatrix);
  const [subTabs, setSubTabs] = useState({});
  const [preset, setPreset] = useState('');
  const [resQ, setResQ] = useState('');
  const [aiQ, setAiQ] = useState('');
  const [domain, setDomain] = useState('all');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const nameRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    setForm({
      code: role?.code || '', name: role?.name || '', scope: role?.scope === 'org' ? 'organization' : role?.scope || 'organization',
      status: role?.status || 'active', can_manage_subordinates: !!role?.can_manage_subordinates,
      organization_id: String(role?.organization_id ?? orgId ?? ''),
    });
    setMatrix(role ? matrixFromPermissions(role.permissions) : emptyMatrix());
    setSubTabs(initialSubTabs(role));
    setPreset(''); setResQ(''); setAiQ(''); setDomain('all'); setErrors({});
  }, [open, role, orgId]);

  const org = organizations.find((o) => String(o.id) === String(form.organization_id));
  const orgText = org ? `${org.name || org.code}${org.code && org.name ? ` (${org.code})` : ''}` : form.organization_id ? `Doanh nghiệp #${form.organization_id}` : 'Toàn hệ thống';

  const selectedCount = useMemo(() => Object.entries(matrix).reduce((n, [r, acts]) => n + MATRIX_ACTIONS.filter(([a]) => acts[a] && applicable(r, a)).length, 0), [matrix]);
  const rowApplicable = (r) => MATRIX_ACTIONS.filter(([a]) => applicable(r, a)).map(([a]) => a);
  const rowAll = (r) => { const a = rowApplicable(r); return a.length > 0 && a.every((x) => matrix[r]?.[x]); };
  const allResources = MATRIX_GROUPS.flatMap((g) => g.resources).filter((r) => rowApplicable(r).length > 0);
  const everything = allResources.every(rowAll);

  const setCell = (r, a, v) => setMatrix((m) => ({ ...m, [r]: { ...m[r], [a]: v } }));
  const setRow = (r, v) => setMatrix((m) => ({ ...m, [r]: { ...m[r], ...Object.fromEntries(rowApplicable(r).map((a) => [a, v])) } }));
  const setAll = (v) => setMatrix((m) => { const n = { ...m }; allResources.forEach((r) => { n[r] = { ...n[r], ...Object.fromEntries(rowApplicable(r).map((a) => [a, v])) }; }); return n; });

  const applyPreset = (p) => {
    setPreset(p.id);
    if (!editing) setForm((f) => ({ ...f, code: f.code.trim() ? f.code : p.code, name: f.name.trim() ? f.name : p.name, scope: p.id === 'leadership' ? 'organization' : 'site', can_manage_subordinates: p.id === 'leadership' }));
    setMatrix(matrixFromGrants(p.grants));
    setSubTabs((s) => ({ ...s, dashboard: p.dashboardTabs }));
  };

  const rq = fold(resQ);
  const groups = MATRIX_GROUPS.map((g) => (!rq || fold(g.label).includes(rq) ? g
    : { ...g, resources: g.resources.filter((r) => fold(`${RESOURCE_LABELS[r]} ${r}`).includes(rq)) })).filter((g) => g.resources.length > 0);

  // ---- tab con ----
  const pageResource = (k) => SUB_TAB_PAGES[k]?.resourceId;
  const pageEnabled = (k) => (k === 'system' ? SYSTEM_READ_RES.some((r) => matrix[r]?.read) : !!matrix[pageResource(k)]?.read);
  const ensureRead = (k) => { if (k === 'system') return; const r = pageResource(k); if (r && matrix[r] && !matrix[r].read) setCell(r, 'read', true); };
  const pageTabs = (k) => SUB_TAB_PAGES[k].tabs;
  const togglePage = (k, on) => {
    if (on) { ensureRead(k); setSubTabs((s) => ({ ...s, [k]: pageTabs(k).map(([id]) => id) })); } else setSubTabs((s) => ({ ...s, [k]: k === 'system' ? ['me'] : [] }));
  };
  const toggleTab = (k, id) => {
    if (k === 'system' && id === 'me') return;
    ensureRead(k);
    setSubTabs((s) => { const cur = pageEnabled(k) ? s[k] || [] : []; return { ...s, [k]: cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id] }; });
  };
  const visiblePages = Object.keys(SUB_TAB_PAGES).filter((k) => !HIDDEN_SUB_TAB_PAGES.has(k));

  const validate = () => {
    const e = {};
    if (!form.code?.trim()) e.code = 'Vui lòng nhập mã vai trò.';
    if (!form.name?.trim()) e.name = 'Vui lòng nhập tên vai trò.';
    if (selectedCount === 0) e.permissions = 'Vai trò phải có ít nhất 1 phân quyền, không được để trống phân quyền.';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = async (ev) => {
    ev.preventDefault();
    if (!validate()) return;
    setSaving(true);
    try {
      const permissions = {};
      Object.entries(matrix).forEach(([r, acts]) => {
        const list = MATRIX_ACTIONS.map(([a]) => a).filter((a) => acts[a] && applicable(r, a));
        if (list.length) permissions[r] = r === 'ptz' && list.some((a) => a !== 'read') ? [...list, 'operate'] : list;
      });
      const sub = {};
      visiblePages.forEach((k) => { sub[k] = pageEnabled(k) || k === 'system' ? subTabs[k] || [] : []; permissions[`${k}_tabs`] = sub[k]; });
      permissions.sub_tabs = sub;
      const body = {
        code: form.code.trim(), name: form.name.trim(), scope: form.scope, status: form.status,
        can_manage_subordinates: form.can_manage_subordinates, organization_id: form.organization_id ? Number(form.organization_id) : null, permissions,
      };
      if (editing) await api.put(`${P.roles}/${role.id}`, body); else await api.post(P.roles, body);
      toast(editing ? 'Cập nhật vai trò thành công' : 'Tạo vai trò thành công');
      onSaved?.();
    } catch (e) {
      setErrors({ general: errMsg(e, editing ? 'Cập nhật vai trò thất bại' : 'Tạo vai trò thất bại') });
    } finally { setSaving(false); }
  };

  if (!open) return null;
  return (
    <Dialog open onClose={onClose} size="xl" busy={saving} icon={<Shield size={20} />}
      title={editing ? 'Chỉnh Sửa Vai Trò' : 'Thêm vai trò'}
      description={editing ? 'Cập nhật thông tin và mã vai trò' : 'Tạo vai trò và phân quyền mới'}
      footer={<>
        <Button variant="secondary" onClick={onClose}>Hủy</Button>
        <Button type="submit" form="role-form" disabled={saving}>
          {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
          <span>{saving ? 'Đang lưu...' : editing ? 'Lưu' : 'Tạo vai trò'}</span>
        </Button>
      </>}>
      <form id="role-form" onSubmit={submit} className="flex flex-col gap-4">
        {errors.general && (
          <div className="p-2.5 rounded-lg bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-1.5">
            <AlertCircle size={14} className="shrink-0" /><span>{errors.general}</span>
          </div>
        )}
        <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
          <div className="flex flex-col gap-1.5">
            <label className={clsx(LABEL, 'flex items-center justify-start gap-1')}><span>Mã vai trò</span><span className="text-red-500 font-semibold">*</span></label>
            <div className="relative flex items-center">
              <Input placeholder="Nhập mã vai trò..." value={form.code || ''} maxLength={50} error={!!errors.code} className="pr-9"
                onChange={(e) => { setForm((f) => ({ ...f, code: e.target.value })); if (errors.code) setErrors((x) => ({ ...x, code: null })); }} />
              <button type="button" title="Tạo mã từ tên" aria-label="Tạo mã từ tên" disabled={saving}
                onClick={() => { const s = slugify(form.name).slice(0, 50); if (s) setForm((f) => ({ ...f, code: s })); else { toast('Vui lòng nhập tên trước', 'warning'); nameRef.current?.focus(); } }}
                className="absolute right-2 p-1 text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-md transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed">
                <WandSparkles size={15} />
              </button>
            </div>
            {errors.code && <FieldErr>{errors.code}</FieldErr>}
          </div>
          <div className="flex flex-col gap-1.5">
            <label className={clsx(LABEL, 'flex items-center justify-start gap-1')}><span>Tên vai trò</span><span className="text-red-500 font-semibold">*</span></label>
            <Input ref={nameRef} placeholder="Nhập tên vai trò..." value={form.name || ''} maxLength={100} error={!!errors.name}
              onChange={(e) => { setForm((f) => ({ ...f, name: e.target.value })); if (errors.name) setErrors((x) => ({ ...x, name: null })); }} />
            {errors.name && <FieldErr>{errors.name}</FieldErr>}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
          <div className="flex flex-col gap-1.5">
            <label className={LABEL}>Phạm vi</label>
            <Select value={form.scope} onChange={(v) => setForm((f) => ({ ...f, scope: v }))} options={SCOPES} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label className={LABEL}>Trạng thái</label>
            <Select value={form.status} onChange={(v) => setForm((f) => ({ ...f, status: v }))} options={STATUSES} />
          </div>
        </div>
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center justify-between">
            <label className={LABEL}>Áp dụng cho Doanh nghiệp</label>
            <span className="text-[11px] text-amber-600 dark:text-amber-400 font-medium flex items-center gap-1"><Lock size={11} />Cố định theo đơn vị</span>
          </div>
          <Select value={form.organization_id} onChange={() => {}} disabled className="opacity-85"
            options={organizations.map((o) => ({ value: String(o.id), label: `${o.name || o.code || `Doanh nghiệp #${o.id}`} ${o.code ? `(${o.code})` : ''}` }))} />
        </div>

        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center gap-1.5 pb-1">
            {ROLE_PRESETS.map((p) => (
              <button key={p.id} type="button" onClick={() => applyPreset(p)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all cursor-pointer flex items-center gap-1.5 ${preset === p.id ? 'bg-blue-600 text-white border-blue-600 shadow-xs' : 'bg-slate-50 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400'}`}>
                <LayoutGrid size={13} /><span>{p.label}</span>
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center flex-wrap gap-2">
              <label className={clsx(LABEL, 'flex items-center gap-1')}><span>Bảng phân quyền tài nguyên</span><span className="text-red-500 font-semibold">*</span></label>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                <Building2 size={11} />{orgText}
              </span>
              <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${selectedCount > 0 ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border-blue-200 dark:border-blue-800' : errors.permissions ? 'bg-red-50 text-red-700 dark:bg-red-950/60 dark:text-red-300 border-red-200 dark:border-red-800' : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300 border-amber-200 dark:border-amber-800'}`}>
                {selectedCount > 0 ? `Đã chọn: ${selectedCount} quyền` : 'Bắt buộc tối thiểu 1 quyền'}
              </span>
            </div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <div className="relative w-48 sm:w-56">
                <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input type="text" value={resQ} onChange={(e) => setResQ(e.target.value)} placeholder="Tìm tài nguyên..."
                  className="w-full pl-8 pr-7 py-1 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500" />
                {resQ && <button type="button" onClick={() => setResQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"><X size={13} /></button>}
              </div>
              <button type="button" onClick={() => setAll(!everything)} className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer flex items-center gap-1">
                {everything ? 'Bỏ chọn tất cả' : 'Chọn tất cả quyền'}
              </button>
            </div>
          </div>
          {errors.permissions && <FieldErr role="alert">{errors.permissions}</FieldErr>}
          <div className={`border rounded-xl overflow-hidden bg-white dark:bg-[#0f172a] shadow-xs ${errors.permissions ? 'border-red-500 ring-2 ring-red-500/20' : 'border-slate-200 dark:border-slate-800'}`}>
            <div className="max-h-[320px] overflow-y-auto overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 z-10">
                  <tr>
                    <th className="p-2.5 text-xs font-bold text-slate-500 dark:text-slate-400 w-[34%]">Tài nguyên</th>
                    {MATRIX_ACTIONS.map(([a, l]) => <th key={a} className="p-2.5 text-xs font-bold text-slate-500 dark:text-slate-400 text-center w-[9.5%]">{l}</th>)}
                    <th className="p-2.5 text-xs font-bold text-slate-500 dark:text-slate-400 text-center w-[9%]">Tất cả</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {groups.length === 0 ? (
                    <tr><td colSpan={MATRIX_ACTIONS.length + 2} className="py-6 text-center text-xs text-slate-500 dark:text-slate-400">Không tìm thấy tài nguyên phù hợp</td></tr>
                  ) : groups.map((g) => (
                    <Fragment key={g.id}>
                      <tr className="bg-slate-100/60 dark:bg-slate-850/40">
                        <td colSpan={MATRIX_ACTIONS.length + 2} className="px-3 py-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-450 dark:text-slate-550 bg-slate-100 dark:bg-slate-900/60">{g.label}</td>
                      </tr>
                      {g.resources.map((r) => (
                        <tr key={r} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40 transition-colors">
                          <td className="p-2.5 text-xs text-slate-700 dark:text-slate-200 font-medium">
                            {RESOURCE_LABELS[r]}<span className="block font-mono text-[9px] text-slate-400 mt-0.5">{r}</span>
                          </td>
                          {MATRIX_ACTIONS.map(([a]) => (applicable(r, a) ? (
                            <td key={a} className="p-2 text-center">
                              <input type="checkbox" checked={!!matrix[r]?.[a]} onChange={(e) => setCell(r, a, e.target.checked)} className="w-4 h-4 cursor-pointer" />
                            </td>
                          ) : <td key={a} className="p-2 text-center text-slate-300 dark:text-slate-700 select-none">—</td>))}
                          {rowApplicable(r).length > 0 ? (
                            <td className="p-2 text-center">
                              <input type="checkbox" checked={rowAll(r)} onChange={(e) => setRow(r, e.target.checked)} className="w-3.5 h-3.5 cursor-pointer opacity-75 hover:opacity-100 transition-opacity" />
                            </td>
                          ) : <td className="p-2 text-center text-slate-300 dark:text-slate-700 select-none">—</td>}
                        </tr>
                      ))}
                    </Fragment>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 pt-1">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div className="flex items-center gap-2">
              <Layers size={15} className="text-blue-600 dark:text-blue-400" />
              <label className="text-xs font-bold text-slate-800 dark:text-slate-200">Phân quyền các Tab & Phân hệ con (Sub-tab Permissions)</label>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 border border-blue-200 dark:border-blue-800">{visiblePages.length} trang</span>
            </div>
          </div>
          <div className="flex flex-col gap-5">
            {SUB_TAB_SECTIONS.map((sec) => {
              const pages = sec.pages.filter((k) => visiblePages.includes(k));
              if (pages.length === 0) return null;
              const isAi = sec.id === 'ai_modules';
              const h = isAi ? fold(aiQ) : '';
              const inDomain = (k) => domain === 'all' || (AI_DOMAIN_OF[k] || ['security']).includes(domain);
              const shown = isAi ? pages.filter((k) => inDomain(k) && (!h || fold(`${k} ${SUB_TAB_PAGES[k].label} ${SUB_TAB_PAGES[k].tabs.map((t) => t.join(' ')).join(' ')}`).includes(h))) : pages;
              const domains = isAi ? AI_DOMAINS.filter(([id]) => id === 'all' || pages.some((k) => (AI_DOMAIN_OF[k] || ['security']).includes(id))) : [];
              return (
                <div key={sec.id} className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between flex-wrap gap-2 pb-1 border-b border-slate-200 dark:border-slate-800">
                    <div className="flex items-center gap-2">
                      <Layers size={14} className="text-blue-500" />
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">{sec.title}</span>
                      <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">
                        {isAi && (h || domain !== 'all') ? `${shown.length}/${pages.length}` : pages.length} phân hệ
                      </span>
                    </div>
                    {isAi && shown.length > 0 && (
                      <div className="flex items-center gap-2">
                        <button type="button" onClick={() => shown.forEach((k) => togglePage(k, true))} className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">Chọn tất cả</button>
                        <span className="text-slate-300 dark:text-slate-700">|</span>
                        <button type="button" onClick={() => shown.forEach((k) => togglePage(k, false))} className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:underline cursor-pointer">Bỏ chọn tất cả</button>
                      </div>
                    )}
                  </div>
                  {isAi && (
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {domains.map(([id, l]) => (
                          <button key={id} type="button" onClick={() => setDomain(id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${domain === id ? 'bg-blue-600 text-white border-blue-600' : 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'}`}>{l}</button>
                        ))}
                      </div>
                      <div className="relative w-full sm:w-64">
                        <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                        <input type="text" value={aiQ} onChange={(e) => setAiQ(e.target.value)} placeholder="Tìm bài toán AI..."
                          className="w-full pl-8 pr-7 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 focus:outline-none focus:border-blue-500" />
                        {aiQ && <button type="button" onClick={() => setAiQ('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"><X size={13} /></button>}
                      </div>
                    </div>
                  )}
                  <div className={shown.length === 0 ? 'flex flex-col gap-3' : 'grid grid-cols-1 md:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pr-1'}>
                    {shown.length === 0 ? (
                      <div className="py-4 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">Không tìm thấy bài toán AI phù hợp</div>
                    ) : shown.map((k) => {
                      const page = SUB_TAB_PAGES[k];
                      const enabled = pageEnabled(k);
                      const sel = enabled ? subTabs[k] || [] : [];
                      const count = sel.filter((id) => page.tabs.some(([t]) => t === id)).length;
                      const active = enabled && count > 0;
                      return (
                        <div key={k} className={`flex flex-col gap-2 p-3 rounded-xl border transition-colors shadow-2xs ${active ? 'bg-slate-50 dark:bg-slate-900/70 border-blue-200 dark:border-blue-900/60' : 'bg-slate-50/60 dark:bg-slate-900/40 border-slate-200 dark:border-slate-800'}`}>
                          <div className="flex items-center justify-between flex-wrap gap-2">
                            <label className="flex items-center gap-2 cursor-pointer">
                              <input type="checkbox" checked={active} onChange={(e) => togglePage(k, e.target.checked)} className="w-4 h-4 cursor-pointer" />
                              <Layers size={15} className={active ? 'text-blue-500' : 'text-slate-400'} />
                              <span className="text-xs font-bold text-slate-800 dark:text-slate-200">{k === 'dashboard' ? 'Phân quyền các Tab trên Dashboard' : page.label}</span>
                              <span className="text-[10px] text-slate-400 dark:text-slate-500 font-mono">({count}/{page.tabs.length})</span>
                            </label>
                            <div className="flex items-center gap-2">
                              <button type="button" onClick={() => togglePage(k, true)} className="text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">Chọn tất cả</button>
                              <span className="text-slate-300 dark:text-slate-700">|</span>
                              <button type="button" onClick={() => togglePage(k, false)} className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 hover:underline cursor-pointer">Bỏ chọn tất cả</button>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-2 mt-1">
                            {page.tabs.map(([id, label]) => {
                              const on = sel.includes(id);
                              const locked = k === 'system' && id === 'me';
                              return (
                                <label key={id} className={`flex flex-col items-center justify-center p-2 rounded-lg border text-center transition-all ${locked ? 'cursor-not-allowed opacity-85' : 'cursor-pointer'} ${on ? 'bg-blue-50/80 dark:bg-blue-950/40 border-blue-400/80 dark:border-blue-700 text-blue-700 dark:text-blue-300 shadow-2xs' : 'bg-white dark:bg-slate-800/40 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 hover:border-slate-300'}`}>
                                  <div className="flex items-center gap-1.5 mb-1">
                                    <input type="checkbox" checked={on} disabled={locked} onChange={() => toggleTab(k, id)} className={`w-3.5 h-3.5 ${locked ? 'cursor-not-allowed' : 'cursor-pointer'}`} />
                                  </div>
                                  <span className="text-[11px] font-bold truncate max-w-full">{label}</span>
                                  <div className="flex items-center gap-1 mt-0.5">
                                    <span className="text-[9px] text-slate-400 dark:text-slate-500 font-mono">{id}</span>
                                    {locked && <span className="text-[8px] text-amber-600 dark:text-amber-400 font-semibold">(Mặc định)</span>}
                                  </div>
                                </label>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="pt-1">
          <label className="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 transition-colors text-xs text-slate-900 dark:text-slate-100 font-medium cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800">
            <input type="checkbox" className="w-4 h-4 cursor-pointer" checked={!!form.can_manage_subordinates} onChange={(e) => setForm((f) => ({ ...f, can_manage_subordinates: e.target.checked }))} />
            <span>Quản lý cấp dưới</span>
          </label>
        </div>
      </form>
    </Dialog>
  );
}

function FieldErr({ children, role }) {
  return (
    <span role={role} className="text-xs font-semibold text-red-500 dark:text-red-400 mt-1 flex items-center gap-1.5">
      <AlertCircle size={13} className="text-red-500 shrink-0" /><span>{children}</span>
    </span>
  );
}
