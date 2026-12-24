// Cây tổ chức (bản gốc: HierarchyPage chunk). Dùng chung cho /org/hierarchy và /admin/hierarchy.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle, Building2, Camera, ChevronDown, ChevronRight, CheckCircle2, Factory, Grid3x3, Layers, MapPinned,
  Maximize2, Network, Pen, Plus, Power, Search, Sparkles, Star, Trash2,
} from 'lucide-react';
import { api, listOf, useApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useToast } from '@/features/sop/components/Toast';
import { LiveViewModal } from '@/features/monitoring/components/LiveViewModal';
import {
  MAX_CODE, MAX_NAME, errorMessage, flattenTree, isDefaultSite, isInactive, isValidSlug, normalizeTree, slugify,
} from './hierarchyModel';
import { Btn, ConfirmDialog, Dialog, FormField, Spin, TBody, THead, TableWrap, Td, Th, TextInput, Tr } from './hierarchyUi';

const TREE_PATH = '/user-management/hierarchy/tree';

const TYPES = (() => {
  const organization = { label: 'Tổ chức', badge: 'Tổ chức', color: 'border-purple-300 text-purple-900 bg-purple-50 dark:border-purple-500/30 dark:text-purple-300 dark:bg-purple-500/10', badgeStyle: 'bg-purple-100 text-purple-900 border-purple-200 dark:bg-purple-500/20 dark:text-purple-300 dark:border-purple-500/30', icon: Building2, childType: 'site', childLabel: 'Cơ sở' };
  const site = { label: 'Cơ sở', badge: 'Cơ sở', color: 'border-blue-300 text-blue-900 bg-blue-50 dark:border-blue-500/30 dark:text-blue-300 dark:bg-blue-500/10', badgeStyle: 'bg-blue-100 text-blue-900 border-blue-200 dark:bg-blue-500/20 dark:text-blue-300 dark:border-blue-500/30', icon: Factory, childType: 'area', childLabel: 'Khu vực' };
  const area = { label: 'Khu vực', badge: 'Khu vực', color: 'border-emerald-300 text-emerald-900 bg-emerald-50 dark:border-emerald-500/30 dark:text-emerald-300 dark:bg-emerald-500/10', badgeStyle: 'bg-emerald-100 text-emerald-900 border-emerald-200 dark:bg-emerald-500/20 dark:text-emerald-300 dark:border-emerald-500/30', icon: MapPinned, childType: 'zone', childLabel: 'Phân vùng' };
  const zone = { label: 'Phân vùng', badge: 'Phân vùng', color: 'border-amber-300 text-amber-900 bg-amber-50 dark:border-amber-500/30 dark:text-amber-300 dark:bg-amber-500/10', badgeStyle: 'bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-500/20 dark:text-amber-300 dark:border-amber-500/30', icon: Grid3x3, childType: null, childLabel: null };
  return { organization, site, area, zone };
})();
const typeOf = (t) => TYPES[String(t || '').toLowerCase()] || TYPES.organization;

const NAME_PH = { site: 'Nhập tên cơ sở...', area: 'Nhập tên khu vực...', zone: 'Nhập tên phân khu...' };
const CODE_PH = { site: 'site-01', area: 'area-a', zone: 'zone-z01' };
const ENDPOINT = { organization: 'organizations', site: 'sites', area: 'areas', zone: 'zones' };

const BADGE = 'text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap shrink-0';
const ACTIVE_BADGE = 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/80 dark:text-emerald-300 dark:border-emerald-800';
const INACTIVE_BADGE = 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/80 dark:text-rose-400 dark:border-rose-800';
const DEFAULT_BADGE = 'text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-50 dark:bg-amber-950/80 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800 whitespace-nowrap shrink-0';
const CODE_CHIP = 'inline-block max-w-full truncate align-middle font-mono text-xs font-bold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded border border-slate-200 dark:border-slate-700';
const SELECT = 'h-8 px-2 py-1 text-xs font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer';
const GEN_BTN = 'absolute right-2 p-1 text-blue-600 hover:text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-md transition-colors cursor-pointer';
const CARD = 'bg-white dark:bg-bg-card border border-slate-200 dark:border-line rounded-2xl shadow-xs';

const CAM_STATUS = {
  ONLINE: ['Trực tuyến', ACTIVE_BADGE],
  MAINTENANCE: ['Bảo trì', 'bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800'],
  OFFLINE: ['Ngoại tuyến', INACTIVE_BADGE],
  ERROR: ['Lỗi', INACTIVE_BADGE],
};
const camStatus = (s) => {
  const v = String(s || 'OFFLINE').toUpperCase();
  const k = ['ONLINE', 'ACTIVE', 'CONNECTED'].includes(v) ? 'ONLINE' : ['MAINTENANCE', 'DEGRADED'].includes(v) ? 'MAINTENANCE' : ['ERROR', 'FAULT', 'CRITICAL'].includes(v) ? 'ERROR' : 'OFFLINE';
  return CAM_STATUS[k];
};
const normCam = (c, i) => ({ ...c, id: c.id ?? c.camera_id ?? `cam-${i + 1}`, name: c.name || c.code || `Camera ${c.id || i + 1}`, code: c.code || `CAM_${c.id || i + 1}`, ip: c.ip_address || c.ip || c.mac_or_ip || '—', status: String(c.status || 'ONLINE').toUpperCase() });

/** Ô nhập mã có nút tạo mã từ tên */
function CodeInput({ value, onChange, onGenerate, error, placeholder }) {
  return (
    <div className="relative flex items-center">
      <TextInput placeholder={placeholder} value={value} onChange={onChange} error={error} inputClassName="pr-9" />
      <button type="button" onClick={onGenerate} title="Tạo mã từ tên" className={GEN_BTN}><Sparkles size={15} /></button>
    </div>
  );
}

const StatusBadge = ({ inactive, className = 'inline-block' }) => (
  <span className={`${className} ${BADGE} ${inactive ? INACTIVE_BADGE : ACTIVE_BADGE}`}>{inactive ? 'Ngừng hoạt động' : 'Đang hoạt động'}</span>
);

export default function HierarchyPage() {
  const { organizationId } = useAuth();
  const qc = useQueryClient();
  const [toast, toastNode] = useToast();
  const orgId = organizationId != null && Number(organizationId) !== 0 ? Number(organizationId) : undefined;

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [aiFilter, setAiFilter] = useState('all');
  const [selectedKey, setSelectedKey] = useState(null);
  const [expanded, setExpanded] = useState(() => new Set());
  const [childForm, setChildForm] = useState({ code: '', name: '' });
  const [childErr, setChildErr] = useState({});
  const [editing, setEditing] = useState(null);
  const [editForm, setEditForm] = useState({ code: '', name: '' });
  const [editErr, setEditErr] = useState({});
  const [deleting, setDeleting] = useState(null);
  const [creating, setCreating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [liveCam, setLiveCam] = useState(null);

  const treeQ = useApi(TREE_PATH, { organization_id: orgId });
  const camsQ = useApi('/cameras', aiFilter !== 'all' ? { limit: 500, ai_module_code: aiFilter } : { limit: 500 });
  const modulesQ = useApi('/ai-modules', { include_categories: true, limit: 500, organization_id: orgId });

  const aiModules = useMemo(() => listOf(modulesQ.data)
    .filter((d) => d && d.code && d.is_active !== false && d.enabled !== false && String(d.module_type || '').toLowerCase() !== 'category')
    .map((d) => ({ code: String(d.code).trim().toUpperCase(), name: d.name || d.display_name || d.code })), [modulesQ.data]);

  const tree = useMemo(() => normalizeTree(treeQ.data?.data ?? treeQ.data), [treeQ.data]);
  const flat = useMemo(() => flattenTree(tree), [tree]);
  const byKey = useMemo(() => new Map(flat.map((n) => [n.key, n])), [flat]);
  const cameras = useMemo(() => listOf(camsQ.data).map(normCam), [camsQ.data]);
  const camsPerZone = useMemo(() => {
    const m = new Map();
    for (const c of cameras) if (c.zone_id != null && String(c.zone_id) !== '') m.set(String(c.zone_id), (m.get(String(c.zone_id)) || 0) + 1);
    return m;
  }, [cameras]);

  // Lần đầu có cây: mở sẵn tổ chức + cơ sở, chọn nút đầu tiên
  const initRef = useRef(false);
  useEffect(() => {
    if (!flat.length) return;
    if (!initRef.current) {
      initRef.current = true;
      setExpanded(new Set(flat.map((n) => n.key).filter((k) => k.startsWith('org-') || k.startsWith('site-'))));
    }
    setSelectedKey((k) => (k && byKey.has(k) ? k : flat[0]?.key ?? null));
  }, [flat, byKey]);

  const filtered = useMemo(() => {
    let list = flat;
    if (aiFilter !== 'all') {
      const keep = new Set();
      for (const n of flat) {
        if (n.type !== 'zone' || !(camsPerZone.get(String(n.id)) > 0)) continue;
        keep.add(n.key);
        for (let p = n.parentKey; p; p = byKey.get(p)?.parentKey) keep.add(p);
      }
      list = list.filter((n) => keep.has(n.key));
    }
    if (statusFilter !== 'all') list = list.filter((n) => (statusFilter === 'inactive' ? isInactive(n) : !isInactive(n)));
    const q = search.toLowerCase().trim();
    if (!q) return list;
    return list.filter((n) => String(n.name || '').toLowerCase().includes(q) || String(n.code || '').toLowerCase().includes(q));
  }, [flat, byKey, aiFilter, statusFilter, search, camsPerZone]);

  const filtering = !!search.trim() || statusFilter !== 'all' || aiFilter !== 'all';
  const visible = useMemo(() => (filtering ? filtered : flat.filter((n) => {
    for (let p = n.parentKey; p; p = byKey.get(p)?.parentKey) if (!expanded.has(p)) return false;
    return true;
  })), [filtering, filtered, flat, byKey, expanded]);

  const selected = statusFilter !== 'all' || aiFilter !== 'all'
    ? filtered.find((n) => n.key === selectedKey) || filtered[0] || null
    : byKey.get(selectedKey) || null;
  const meta = selected ? typeOf(selected.type) : null;
  const children = useMemo(() => (selected ? flat.filter((n) => n.parentKey === selected.key) : []), [flat, selected]);
  const zoneCams = useMemo(() => {
    if (!selected || selected.type !== 'zone') return [];
    const own = cameras.filter((c) => c.zone_id != null && String(c.zone_id) === String(selected.id));
    if (own.length || aiFilter !== 'all') return own;
    return Array.isArray(selected.cameras) ? selected.cameras.map(normCam) : [];
  }, [selected, cameras, aiFilter]);

  // Đổi nút đang chọn → xóa nháp form tạo con
  useEffect(() => { setChildForm({ code: '', name: '' }); setChildErr({}); }, [selectedKey]);

  const canToggle = (n) => !!n && ['site', 'area', 'zone'].includes(n.type);
  const busy = creating || saving;

  const reload = useCallback(() => qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith(TREE_PATH) }), [qc]);

  const toggleExpand = (key) => setExpanded((s) => { const n = new Set(s); if (n.has(key)) n.delete(key); else n.add(key); return n; });

  // ---- Tạo cấp con ----
  const validate = (form, { maxCode, dupCode, dupName }) => {
    const e = {};
    const code = (form.code || '').trim().toLowerCase();
    const name = (form.name || '').trim();
    if (!name) e.name = 'Vui lòng nhập tên.';
    else if (name.length > MAX_NAME) e.name = `Tên không được vượt quá ${MAX_NAME} ký tự.`;
    else if (dupName) e.name = 'Tên tổ chức đã tồn tại trên hệ thống.';
    if (!code) e.code = 'Vui lòng nhập mã định danh.';
    else if (code.length > maxCode) e.code = `Mã không được vượt quá ${maxCode} ký tự.`;
    else if (!isValidSlug(code)) e.code = 'Định dạng không hợp lệ';
    else if (dupCode) e.code = 'Mã đã tồn tại';
    return e;
  };
  const codeTaken = (code, exceptKey) => !!code && flat.some((n) => n.key !== exceptKey && String(n.code || '').trim().toLowerCase() === code);

  const submitChild = async (ev) => {
    ev.preventDefault();
    if (!selected || !meta?.childType) return;
    const code = childForm.code.trim().toLowerCase();
    const name = childForm.name.trim();
    const e = validate(childForm, {
      maxCode: MAX_CODE,
      dupCode: codeTaken(code),
      dupName: !!name && children.some((n) => String(n.name || '').trim().toLowerCase() === name.toLowerCase()),
    });
    setChildErr(e);
    if (e.name || e.code) { toast(e.name || e.code, 'error'); return; }
    setCreating(true);
    try {
      if (meta.childType === 'site') await api.post('/user-management/sites', { organization_id: selected.id, code, name });
      else if (meta.childType === 'area') await api.post('/user-management/areas', { site_id: selected.id, code, name });
      else await api.post('/user-management/zones', { area_id: selected.id, code, name });
      setChildForm({ code: '', name: '' });
      toast(`Đã tạo ${meta.childLabel} "${name}"`, 'success');
      await reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setCreating(false);
    }
  };

  const generateCode = (form, setForm, setErr) => {
    const full = slugify(form.name);
    const code = full.slice(0, MAX_CODE).replace(/-+$/g, '');
    if (!code) { toast('Vui lòng nhập tên trước', 'error'); return; }
    setForm((f) => ({ ...f, code }));
    setErr((x) => ({ ...x, code: null }));
    if (full.length > MAX_CODE) toast(`Mã tự động đã được giới hạn ở mức tối đa ${MAX_CODE} ký tự.`, 'info');
  };

  // ---- Bật / tắt hoạt động ----
  const toggleActive = async (n) => {
    if (!canToggle(n)) return;
    const activate = isInactive(n);
    if (activate && n._parentInactive) { toast('Không thể bật hoạt động khi cấp cha đang dừng hoạt động', 'error'); return; }
    setSaving(true);
    try {
      await api.patch(`/user-management/${ENDPOINT[n.type]}/${n.id}`, { is_active: activate });
      toast(activate ? `Đã kích hoạt "${n.name}"` : `Đã dừng hoạt động "${n.name}"`, 'success');
      await reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const setDefaultSite = async (n) => {
    if (!n || n.type !== 'site' || isDefaultSite(n)) return;
    setSaving(true);
    try {
      await api.patch(`/user-management/sites/${n.id}`, { meta: { ...(n.meta || {}), is_default: true } });
      toast(`Đã đặt ${n.name} làm cơ sở mặc định khi vào dashboard`, 'success');
      await reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  // ---- Sửa ----
  const openEdit = (n) => { setEditing(n); setEditErr({}); setEditForm({ code: n.code || '', name: n.name || '', is_active: !isInactive(n) }); };
  const submitEdit = async (ev) => {
    ev.preventDefault();
    if (!editing) return;
    const code = editForm.code.trim().toLowerCase();
    const name = editForm.name.trim();
    const maxCode = editing.type === 'organization' ? 50 : MAX_CODE;
    const e = validate(editForm, {
      maxCode,
      dupCode: codeTaken(code, editing.key),
      dupName: !!name && flat.some((n) => n.key !== editing.key && n.parentKey === editing.parentKey && n.type === editing.type && String(n.name || '').trim().toLowerCase() === name.toLowerCase()),
    });
    setEditErr(e);
    if (e.name || e.code) { toast(e.name || e.code, 'error'); return; }
    const body = { code, name };
    if (canToggle(editing)) {
      if (editForm.is_active && editing._parentInactive && isInactive(editing)) { toast('Không thể bật hoạt động khi cấp cha đang dừng hoạt động', 'error'); return; }
      body.is_active = editForm.is_active;
    }
    setSaving(true);
    try {
      await api.patch(`/user-management/${ENDPOINT[editing.type]}/${editing.id}`, body);
      toast(`Đã cập nhật ${name} (${code}) thành công`, 'success');
      setEditing(null);
      await reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  // ---- Xóa ----
  const askDelete = (n) => {
    if (!n) return;
    if (n.type === 'organization') { toast('Hệ thống không hỗ trợ xóa tổ chức. Vui lòng dừng hoạt động đơn vị.', 'error'); return; }
    const kids = flat.filter((x) => x.parentKey === n.key).length;
    if (kids > 0) { toast(`Không được phép xóa ${typeOf(n.type).label.toLowerCase()} [${n.name}] vì đang chứa ${kids} cấp con! Chỉ cho phép xóa khi không còn cấp con.`, 'error'); return; }
    setDeleting(n);
  };
  const confirmDelete = async () => {
    if (!deleting) return;
    setCreating(true);
    try {
      await api.del(`/user-management/${ENDPOINT[deleting.type]}/${deleting.id}`);
      toast(`Đã xóa thành công ${deleting.name}`, 'success');
      setSelectedKey(deleting.parentKey || null);
      setDeleting(null);
      await reload();
    } catch (err) {
      toast(errorMessage(err), 'error');
    } finally {
      setCreating(false);
    }
  };

  const TREE_BTN = 'px-2 py-0.5 rounded text-xs font-bold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200 dark:hover:bg-slate-800 transition cursor-pointer';

  return (
    <div className="flex-1 flex flex-col gap-4 w-full min-h-full">
      {/* lg:flex-none: khung org không có chiều cao xác định nên flex-1 (basis 0) sẽ bỏ qua lg:h-[…] */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 lg:flex-none items-stretch min-h-0 min-w-0 lg:h-[calc(100vh-130px)] lg:max-h-[calc(100vh-130px)]">
        {/* ---- Cây bên trái ---- */}
        <div className={`lg:col-span-3 min-w-0 flex flex-col overflow-hidden max-h-[60vh] lg:max-h-full lg:h-full min-h-[360px] ${CARD}`}>
          <div className="p-3 border-b border-slate-200 dark:border-line space-y-2.5 bg-white dark:bg-bg-card">
            <div className="flex items-center justify-between flex-wrap gap-1">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-300 flex items-center gap-1.5">
                <Network size={14} className="text-blue-600 dark:text-blue-400" />Cây sơ đồ tổ chức
              </span>
              <div className="flex items-center gap-1">
                <button type="button" onClick={() => setExpanded(new Set(flat.map((n) => n.key)))} className={TREE_BTN} title="Mở tất cả">Mở tất cả</button>
                <span className="text-slate-300 dark:text-slate-700 text-xs">|</span>
                <button type="button" onClick={() => setExpanded(new Set())} className={TREE_BTN} title="Thu gọn">Thu gọn</button>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                <input type="text" placeholder="Tìm kiếm cơ sở, khu vực, phân khu..." value={search} onChange={(e) => setSearch(e.target.value)}
                  className="w-full pl-8 pr-2.5 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-blue-500" />
              </div>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} title="Lọc theo trạng thái" className={`${SELECT} shrink-0`}>
                <option value="all">Tất cả trạng thái</option>
                <option value="active">🟢 Đang hoạt động</option>
                <option value="inactive">🔴 Ngừng hoạt động</option>
              </select>
            </div>
            {aiModules.length > 0 && (
              <div className="flex items-center gap-2">
                <select value={aiFilter} onChange={(e) => setAiFilter(e.target.value)} title="Lọc phân vùng theo camera đang áp dụng dịch vụ AI" className={`w-full px-2.5 ${SELECT}`}>
                  <option value="all">Tất cả dịch vụ AI</option>
                  {aiModules.map((m) => <option key={m.code} value={m.code}>AI: {m.name} ({m.code})</option>)}
                </select>
              </div>
            )}
          </div>
          <div className="p-2 flex-1 overflow-y-auto min-h-0 space-y-1 bg-white dark:bg-bg-card">
            {treeQ.isLoading ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-700 dark:text-slate-300 gap-2">
                <Spin size={20} className="text-blue-600 dark:text-blue-400" />
                <span className="text-sm font-bold">Đang tải cây cấu trúc...</span>
              </div>
            ) : flat.length === 0 ? (
              <div className="flex flex-col items-center justify-center p-6 text-center text-sm text-slate-700 dark:text-slate-300 space-y-3">
                <AlertCircle className="text-amber-500" size={28} />
                <span className="font-bold">Chưa có Cấu trúc nào</span>
                <p className="text-xs text-slate-600 dark:text-slate-400 max-w-[200px] font-medium">Doanh nghiệp của bạn chưa tạo Tổ chức gốc. Hãy tạo Tổ chức gốc để bắt đầu phân cấp Cơ sở, Khu vực và Phân vùng.</p>
              </div>
            ) : visible.map((n) => {
              const t = typeOf(n.type);
              const Icon = t.icon;
              const isSel = n.key === selected?.key;
              const hasKids = flat.some((x) => x.parentKey === n.key);
              const open = expanded.has(n.key);
              return (
                <div key={n.key} onClick={() => setSelectedKey(n.key)} style={{ paddingLeft: `${n.depth * 16 + 8}px` }}
                  className={`flex items-center gap-2 py-2 pr-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer select-none group border min-w-0 ${isSel ? 'bg-blue-50 text-blue-900 border-blue-200 dark:bg-blue-950/60 dark:text-blue-200 dark:border-blue-800/80 shadow-2xs font-extrabold' : 'text-slate-800 dark:text-slate-200 border-transparent hover:bg-slate-100/80 dark:hover:bg-slate-800/60'}`}>
                  {hasKids ? (
                    <button type="button" onClick={(e) => { e.stopPropagation(); toggleExpand(n.key); }} aria-label={open ? 'Thu gọn' : 'Mở rộng'}
                      className="w-5 h-5 rounded flex items-center justify-center text-slate-700 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white transition cursor-pointer shrink-0">
                      {open ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                    </button>
                  ) : <span className="w-5 shrink-0" />}
                  <div className={`p-1.5 rounded-lg border shrink-0 ${t.color}`}><Icon size={15} /></div>
                  <span className="truncate flex-1 min-w-0 font-bold text-sm text-slate-900 dark:text-white" title={n.name}>{n.name}</span>
                  {n.type === 'site' && isDefaultSite(n) && <span className={DEFAULT_BADGE}>Mặc định</span>}
                  {n.type === 'zone' && aiFilter !== 'all' && (
                    <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 whitespace-nowrap shrink-0">{camsPerZone.get(String(n.id)) || 0} cam AI</span>
                  )}
                  {isInactive(n) && <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-rose-50 dark:bg-rose-950/80 text-rose-700 dark:text-rose-400 border border-rose-200 dark:border-rose-800 whitespace-nowrap shrink-0">Ngừng hoạt động</span>}
                </div>
              );
            })}
          </div>
        </div>

        {/* ---- Chi tiết bên phải ---- */}
        <div className="lg:col-span-9 min-w-0 flex flex-col h-full">
          {selected ? (
            <div className={`${CARD} p-5 space-y-6 flex-1 flex flex-col h-full min-w-0 overflow-hidden`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-200 dark:border-slate-800 min-w-0">
                <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
                  <div className={`p-3 rounded-xl border ${meta.color} shadow-xs shrink-0`}><meta.icon size={22} /></div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap min-w-0">
                      <h2 className="text-base font-bold text-slate-900 dark:text-white m-0 min-w-0 break-all" title={selected.name}>{selected.name}</h2>
                      <span className={`${BADGE} ${meta.badgeStyle}`}>{meta.badge}</span>
                      <StatusBadge inactive={isInactive(selected)} className="" />
                      {selected.type === 'site' && isDefaultSite(selected) && <span className={`${BADGE} bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/80 dark:text-amber-300 dark:border-amber-800`}>Mặc định</span>}
                    </div>
                    <div className="flex items-center gap-3 flex-wrap mt-1 text-xs font-mono text-slate-700 dark:text-slate-300 font-bold min-w-0">
                      <span className="min-w-0 break-all" title={selected.code}>Mã: <strong className="text-slate-900 dark:text-white font-bold break-all">{selected.code}</strong></span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-2 flex-wrap whitespace-nowrap shrink-0">
                  {selected.type === 'site' && !isDefaultSite(selected) && (
                    <Btn variant="secondary" size="sm" onClick={() => setDefaultSite(selected)} disabled={busy}><Star size={14} /> Đặt làm mặc định</Btn>
                  )}
                  {canToggle(selected) && (
                    <Btn variant="secondary" size="sm" onClick={() => toggleActive(selected)} disabled={busy}>
                      <Power size={14} className={isInactive(selected) ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'} />
                      {isInactive(selected) ? 'Bật hoạt động' : 'Tắt hoạt động'}
                    </Btn>
                  )}
                  <Btn variant="secondary" size="sm" onClick={() => openEdit(selected)} disabled={busy}><Pen size={14} /> Sửa</Btn>
                  {selected.type !== 'organization' && (
                    <Btn variant="danger" size="sm" onClick={() => askDelete(selected)} disabled={busy}><Trash2 size={14} /> Xóa</Btn>
                  )}
                </div>
              </div>

              {meta.childType && (
                <div className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-4">
                  <div className="flex items-center justify-between gap-3 flex-wrap min-w-0">
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2 shrink-0">
                      <Plus size={16} className="text-blue-600 dark:text-blue-400 shrink-0" />Tạo thêm {meta.childLabel} trực thuộc
                    </h3>
                    <span className="text-xs font-bold text-slate-700 dark:text-slate-400 flex items-center gap-1 min-w-0 max-w-full">
                      <span className="whitespace-nowrap shrink-0">Trực thuộc:</span>
                      <strong className="text-slate-900 dark:text-slate-200 truncate min-w-0 max-w-[260px]" title={selected.name}>{selected.name}</strong>
                    </span>
                  </div>
                  <form onSubmit={submitChild} className="grid grid-cols-1 sm:grid-cols-12 gap-4">
                    <div className="sm:col-span-6">
                      <FormField label="Tên (Name)" required error={childErr.name}>
                        <TextInput placeholder={NAME_PH[meta.childType]} value={childForm.name} error={!!childErr.name}
                          onChange={(e) => { const v = e.target.value; setChildForm((f) => ({ ...f, name: v })); if (childErr.name) setChildErr((x) => ({ ...x, name: null })); }} />
                      </FormField>
                    </div>
                    <div className="sm:col-span-4">
                      <FormField label="Mã (Code)" required error={childErr.code}>
                        <CodeInput placeholder={CODE_PH[meta.childType]} value={childForm.code} error={!!childErr.code}
                          onChange={(e) => {
                            const v = e.target.value.toLowerCase();
                            setChildForm((f) => ({ ...f, code: v }));
                            setChildErr((x) => ({ ...x, code: v.trim() && !isValidSlug(v) ? 'Định dạng không hợp lệ' : null }));
                          }}
                          onGenerate={() => generateCode(childForm, setChildForm, setChildErr)} />
                      </FormField>
                    </div>
                    <div className="sm:col-span-2 flex items-end">
                      <Btn variant="primary" size="md" className="w-full" type="submit" disabled={creating}>
                        {creating ? <Spin size={16} /> : <Plus size={16} />}Tạo mới
                      </Btn>
                    </div>
                  </form>
                </div>
              )}

              {selected.type === 'zone' ? (
                <div className="space-y-3 pt-2 flex-1 flex flex-col min-h-0">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-300 flex items-center gap-1.5">
                    <Camera size={14} className="text-blue-600 dark:text-blue-400" />
                    <span>Danh sách Camera trực thuộc ({zoneCams.length})</span>
                  </h4>
                  {zoneCams.length === 0 ? (
                    <div className="p-6 text-center text-xs font-bold text-slate-700 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800 rounded-xl flex flex-col items-center gap-2">
                      <Camera size={24} className="text-slate-400 dark:text-slate-600" />
                      <span>Chưa có camera nào thuộc phân vùng này.</span>
                    </div>
                  ) : (
                    <TableWrap>
                      <THead>
                        <Th>Mã</Th><Th>Tên</Th><Th className="whitespace-nowrap">Địa chỉ IP</Th><Th className="whitespace-nowrap">Trạng thái</Th><Th align="right" className="whitespace-nowrap">Hành động</Th>
                      </THead>
                      <TBody>
                        {zoneCams.map((c, i) => {
                          const [label, cls] = camStatus(c.status);
                          return (
                            <Tr key={c.id || `zone-cam-${i}`} onClick={() => setLiveCam(c)}>
                              <Td className="max-w-[180px] sm:max-w-[220px] min-w-0"><span className={CODE_CHIP} title={c.code}>{c.code}</span></Td>
                              <Td className="max-w-[200px] sm:max-w-[280px] min-w-0">
                                <div className="flex items-center gap-2 min-w-0">
                                  <div className="p-1.5 rounded-lg border border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-500/30 dark:bg-blue-500/10 dark:text-blue-300 shrink-0"><Camera size={14} /></div>
                                  <span className="font-bold text-slate-900 dark:text-white truncate min-w-0" title={c.name}>{c.name}</span>
                                </div>
                              </Td>
                              <Td className="whitespace-nowrap"><span className="font-mono text-xs text-slate-700 dark:text-slate-300 whitespace-nowrap">{c.ip}</span></Td>
                              <Td className="whitespace-nowrap"><span className={`inline-block ${BADGE} ${cls}`}>{label}</span></Td>
                              <Td align="right" className="whitespace-nowrap">
                                <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap shrink-0">
                                  <Btn variant="secondary" size="sm" onClick={(e) => { e.stopPropagation(); setLiveCam(c); }}>
                                    <Maximize2 size={14} className="text-blue-600 dark:text-blue-400" />Xem Phóng To
                                  </Btn>
                                </div>
                              </Td>
                            </Tr>
                          );
                        })}
                      </TBody>
                    </TableWrap>
                  )}
                </div>
              ) : (
                <div className="space-y-3 pt-2 flex-1 flex flex-col min-h-0">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-300">
                    Danh sách {meta.childLabel || 'phân cấp'} trực thuộc ({children.length})
                  </h4>
                  {children.length === 0 ? (
                    <div className="p-6 text-center text-xs font-bold text-slate-700 dark:text-slate-400 bg-slate-50 dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800 rounded-xl">
                      Chưa có {meta.childLabel ? meta.childLabel.toLowerCase() : 'phân cấp'} nào trực thuộc.
                    </div>
                  ) : (
                    <div className="min-h-0 overflow-y-auto">
                      <TableWrap>
                        <THead>
                          <Th className="whitespace-nowrap">Loại cấp</Th><Th>Mã</Th><Th>Tên</Th><Th className="whitespace-nowrap">Trạng thái</Th><Th align="right" className="whitespace-nowrap">Hành động</Th>
                        </THead>
                        <TBody>
                          {children.map((c) => {
                            const ct = typeOf(c.type);
                            const off = isInactive(c);
                            return (
                              <Tr key={c.key} onClick={() => setSelectedKey(c.key)}>
                                <Td className="whitespace-nowrap">
                                  <div className="flex items-center gap-2 whitespace-nowrap shrink-0">
                                    <div className={`p-1.5 rounded-lg border shrink-0 ${ct.color}`}><ct.icon size={14} /></div>
                                    <span className={`${BADGE} ${ct.badgeStyle}`}>{ct.badge}</span>
                                  </div>
                                </Td>
                                <Td className="max-w-[180px] sm:max-w-[220px] min-w-0"><span className={CODE_CHIP} title={c.code}>{c.code}</span></Td>
                                <Td className="max-w-[200px] sm:max-w-[280px] min-w-0">
                                  <div className="flex items-center gap-2 min-w-0">
                                    <span className="font-bold text-slate-900 dark:text-white truncate min-w-0" title={c.name}>{c.name}</span>
                                    {c.type === 'site' && isDefaultSite(c) && <span className={DEFAULT_BADGE}>Mặc định</span>}
                                  </div>
                                </Td>
                                <Td className="whitespace-nowrap"><StatusBadge inactive={off} /></Td>
                                <Td align="right" className="whitespace-nowrap">
                                  <div className="inline-flex items-center justify-end gap-1.5 whitespace-nowrap shrink-0">
                                    {canToggle(c) && (
                                      <Btn variant="secondary" size="sm" disabled={busy} onClick={(e) => { e.stopPropagation(); toggleActive(c); }}>
                                        <Power size={13} className={off ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'} />
                                        {off ? 'Bật hoạt động' : 'Tắt hoạt động'}
                                      </Btn>
                                    )}
                                    <Btn variant="secondary" size="sm" onClick={(e) => { e.stopPropagation(); setSelectedKey(c.key); }}>
                                      Chi tiết <ChevronRight size={14} />
                                    </Btn>
                                  </div>
                                </Td>
                              </Tr>
                            );
                          })}
                        </TBody>
                      </TableWrap>
                    </div>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className={`${CARD} p-12 text-center text-slate-700 dark:text-slate-300 flex flex-col items-center justify-center flex-1 h-full min-h-[400px] space-y-3`}>
              <Layers size={40} className="text-slate-400 dark:text-slate-600" />
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">Vui lòng chọn một vị trí phân cấp từ Cây sơ đồ bên trái</div>
              <p className="text-xs text-slate-600 dark:text-slate-400 max-w-sm font-medium">Chọn phân cấp để xem thông tin chi tiết, quản lý danh sách phân vùng / khu vực trực thuộc hoặc thực hiện phân quyền.</p>
            </div>
          )}
        </div>
      </div>

      {/* ---- Sửa ---- */}
      <Dialog open={!!editing} onClose={() => setEditing(null)} busy={saving} title={editing ? `Chỉnh sửa ${typeOf(editing.type).label}` : ''}>
        {editing && (
          <form onSubmit={submitEdit} className="space-y-4 pt-2">
            <div className="flex items-center gap-2 text-xs font-mono text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800/60 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700">
              <span>Cấp: <strong className="text-slate-900 dark:text-white uppercase font-bold">{editing.type}</strong></span>
            </div>
            <FormField label="Tên (Name)" required error={editErr.name}>
              <TextInput placeholder="Nhập tên phân cấp..." value={editForm.name} error={!!editErr.name}
                onChange={(e) => { const v = e.target.value; setEditForm((f) => ({ ...f, name: v })); if (editErr.name) setEditErr((x) => ({ ...x, name: null })); }} />
            </FormField>
            <FormField label="Mã (Code)" required error={editErr.code}>
              <CodeInput placeholder="Nhập mã định danh..." value={editForm.code} error={!!editErr.code}
                onChange={(e) => { const v = e.target.value.toLowerCase(); setEditForm((f) => ({ ...f, code: v })); if (editErr.code) setEditErr((x) => ({ ...x, code: null })); }}
                onGenerate={() => generateCode(editForm, setEditForm, setEditErr)} />
            </FormField>
            {canToggle(editing) && (
              <FormField label="Trạng thái">
                <select value={editForm.is_active === false ? 'inactive' : 'active'} onChange={(e) => setEditForm((f) => ({ ...f, is_active: e.target.value === 'active' }))}
                  className="w-full h-10 px-3 py-2 text-sm font-semibold rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-blue-500 cursor-pointer">
                  <option value="active">🟢 Đang hoạt động</option>
                  <option value="inactive">🔴 Ngừng hoạt động</option>
                </select>
              </FormField>
            )}
            <div className="flex justify-end gap-2 pt-4">
              <Btn variant="secondary" onClick={() => setEditing(null)}>Hủy</Btn>
              <Btn variant="primary" type="submit" disabled={saving}>{saving ? <Spin size={16} /> : <CheckCircle2 size={16} />}Lưu</Btn>
            </div>
          </form>
        )}
      </Dialog>

      {/* ---- Xóa ---- */}
      <ConfirmDialog open={!!deleting} loading={creating}
        title={deleting ? `Xác nhận xóa ${typeOf(deleting.type).label}` : ''}
        description={deleting ? `Bạn có chắc chắn muốn xóa "${deleting.name}" (${deleting.code})? Chỉ được xóa khi không còn phân cấp con trực thuộc (xóa từ dưới lên: Phân vùng → Khu vực → Cơ sở).` : ''}
        confirmLabel="Xóa" onConfirm={confirmDelete} onCancel={() => setDeleting(null)} />

      {liveCam && <LiveViewModal camera={liveCam} onClose={() => setLiveCam(null)} />}
      {toastNode}
    </div>
  );
}
