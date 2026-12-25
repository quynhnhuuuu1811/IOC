// Quản lý camera — dựng lại theo chunk gốc Devices (bộ lọc, thanh công cụ, bảng camera, các modal).
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import {
  Activity, Brain, Camera, CheckCircle, ChevronLeft, ChevronRight, Compass, Copy, Download, Eye, EyeOff, Fingerprint, Layers, MapPin,
  Plus, RotateCcw, Search, SquarePen, Trash2, Upload, Video, XCircle, AlertCircle,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { api, listOf, useApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Btn, ConfirmDialog, Dropdown, SearchInput } from './components/ui';
import CameraFormModal from './components/CameraFormModal';
import CameraLiveViewModal from './components/CameraLiveViewModal';
import DeletedCamerasModal, { deletedStore } from './components/DeletedCamerasModal';
import FaceIdTab from './components/FaceIdTab';
import { assignableModules, filterModules, parseHierarchy, snapshotUrl, STATUS_LABEL, statusOf } from './cameraMeta';
import './devices.css';

const PAGE_SIZE = 20;
const FILTER_LABEL = 'text-xs font-bold text-slate-600 dark:text-slate-400 uppercase tracking-wider pl-0.5 flex items-center gap-1.5';
const TOOL_BTN = 'flex-1 sm:flex-initial text-sm';
const ACT_BTN = 'p-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] transition-all shrink-0';
const PG_BTN = 'w-8 h-8 flex items-center justify-center rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-tertiary)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card-hover)] hover:border-[var(--color-border-light)] transition-colors disabled:opacity-40 disabled:border-[var(--color-border)] disabled:bg-[var(--color-bg-primary)] disabled:text-[var(--color-text-muted)] disabled:cursor-not-allowed shadow-2xs cursor-pointer';
const MASK_TITLE = 'Thông tin nhạy cảm đang được ẩn để bảo vệ tài khoản và địa chỉ camera';

const STATUS_BADGE = {
  ONLINE: ['bg-emerald-500/10 text-emerald-700 dark:text-emerald-400 border border-emerald-500/20', CheckCircle],
  OFFLINE: ['bg-rose-500/10 text-rose-700 dark:text-rose-400 border border-rose-500/20', XCircle],
  MAINTENANCE: ['bg-amber-500/10 text-amber-700 dark:text-amber-400 border border-amber-500/20', AlertCircle],
};

const maskPartialRtsp = (u) => {
  if (!u) return '-';
  return String(u).replace(/(:\/\/[^:@/]+):[^@]+@/, '$1:***@');
};

function HrmStreamCell({ value, label, onCopy }) {
  if (!value) return <span className="font-mono text-xs text-slate-500 dark:text-slate-400">-</span>;
  const shown = maskPartialRtsp(value);
  return (
    <div className="flex items-center gap-1.5 min-w-[180px] max-w-[230px] whitespace-nowrap">
      <span className="font-mono text-xs truncate flex-1 min-w-0 text-slate-600 dark:text-slate-300" title={shown}>{shown}</span>
      <button type="button" onClick={() => onCopy(value, label)} title={`Sao chép ${label}`} aria-label={`Sao chép ${label}`}
        className="p-1 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 dark:text-slate-400 hover:text-sky-700 hover:border-[#0284c7] transition-colors shrink-0 bg-white dark:bg-slate-900 cursor-pointer">
        <Copy size={13} />
      </button>
    </div>
  );
}

const maskUrl = (u) => { const m = /^([a-z][a-z0-9+.-]*:\/\/)/i.exec(u || ''); return `${m ? m[1] : ''}••••••••`; };

function StatusCell({ camera }) {
  const st = statusOf(camera);
  const [cls, Icon] = STATUS_BADGE[st] ?? ['bg-slate-500/10 text-slate-500 border border-slate-500/20', AlertCircle];
  const offline = st === 'OFFLINE';
  const rec = camera.recording_config;
  const recLabel = offline ? 'Ngoại tuyến' : rec ? (rec.enabled === false ? 'Đã tắt ghi hình' : 'Đang ghi hình') : 'Chưa cấu hình';
  const recTitle = offline ? 'Camera đang ngoại tuyến' : rec ? 'Cấu hình ghi hình' : 'Camera chưa được cấu hình ghi hình';
  return (
    <div className="flex flex-col items-start gap-1.5 whitespace-nowrap">
      <span className={clsx('inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-semibold whitespace-nowrap shrink-0', cls)}>
        <Icon size={12} className="shrink-0" /><span className="whitespace-nowrap">{STATUS_LABEL[st] ?? st}</span>
      </span>
      <span title={recTitle}
        className={clsx('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-2xs font-medium whitespace-nowrap shrink-0',
          rec && !offline && rec.enabled !== false ? 'bg-blue-500/10 text-blue-700 dark:text-blue-400 border border-blue-500/20' : 'bg-slate-500/10 text-slate-500 dark:text-slate-400 border border-slate-500/20')}>
        <Video size={12} className="shrink-0" /><span className="whitespace-nowrap">{recLabel}</span>
      </span>
    </div>
  );
}

function StreamCell({ value, field, label, revealed, onToggle, onCopy }) {
  if (!value) {
    return (
      <div className="flex items-center gap-1.5 min-w-[180px] max-w-[240px] whitespace-nowrap">
        <span className="font-mono text-xs truncate flex-1 min-w-0 whitespace-nowrap text-[var(--color-text-secondary)]">-</span>
      </div>
    );
  }
  return (
    <div className="flex items-center gap-1.5 min-w-[180px] max-w-[240px] whitespace-nowrap">
      {revealed ? (
        <span data-testid={`camera-${field}-revealed`} className="font-mono text-xs truncate flex-1 min-w-0 whitespace-nowrap text-[var(--color-text-secondary)]" title={value}>{value}</span>
      ) : (
        <span data-testid={`camera-${field}-masked`} className="font-mono text-xs truncate flex-1 min-w-0 whitespace-nowrap text-[var(--color-text-muted)] tracking-wider select-none" title={MASK_TITLE}>{maskUrl(value)}</span>
      )}
      {onToggle && (
        <button type="button" data-testid={`camera-${field}-toggle-btn`} onClick={onToggle}
          title={revealed ? 'Ẩn thông tin nhạy cảm của camera này' : 'Hiện thông tin nhạy cảm của camera này'}
          aria-label={revealed ? 'Ẩn thông tin nhạy cảm của camera này' : 'Hiện thông tin nhạy cảm của camera này'}
          className={clsx('p-1 rounded-md border border-[var(--color-border)] transition-colors shrink-0',
            revealed ? 'bg-amber-500/10 text-amber-700 dark:text-amber-400 border-amber-500/30 hover:bg-amber-500/20'
              : 'bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-blue-500')}>
          {revealed ? <EyeOff size={14} /> : <Eye size={14} />}
        </button>
      )}
      {revealed && (
        <button type="button" onClick={() => onCopy(value, label)} title={`Sao chép ${label}`} aria-label={`Sao chép ${label}`}
          className="p-1 rounded-md border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-primary)] hover:border-blue-500 transition-colors shrink-0 bg-[var(--color-bg-primary)]">
          <Copy size={14} />
        </button>
      )}
    </div>
  );
}

function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div role="status" className={clsx('fixed bottom-6 right-24 z-[220000] max-w-sm rounded-xl border px-4 py-3 text-sm font-semibold shadow-xl',
      toast.type === 'error' ? 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/80 dark:text-rose-300'
        : 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900/60 dark:bg-emerald-950/80 dark:text-emerald-300')}>
      {toast.text}
    </div>
  );
}

export default function DevicesPage() {
  const qc = useQueryClient();
  const { user, isHrm } = useAuth();
  const [sp, setSp] = useSearchParams();
  const deviceTab = sp.get('tab') === 'faceid' ? 'faceid' : 'cameras';
  const setDeviceTab = (next) => {
    const n = new URLSearchParams(sp);
    if (next === 'faceid') n.set('tab', 'faceid');
    else n.delete('tab');
    setSp(n, { replace: true });
  };
  const cams = useApi('/cameras', { limit: 500 });
  const tree = useApi('/user-management/hierarchy/tree');
  const mods = useApi('/ai-modules', { include_categories: true, limit: 500 });

  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [site, setSite] = useState('all');
  const [area, setArea] = useState('all');
  const [zone, setZone] = useState('all');
  const [aiModule, setAiModule] = useState('all');
  const [page, setPage] = useState(1);
  const [showSensitive, setShowSensitive] = useState(false);
  const [revealed, setRevealed] = useState(() => new Set());

  const [form, setForm] = useState(null); // { camera, tab }
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [live, setLive] = useState(null);
  const [showDeleted, setShowDeleted] = useState(false);
  const [restoringId, setRestoringId] = useState(null);
  const [toast, setToast] = useState(null);

  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(null), 3000); return () => clearTimeout(t); }, [toast]);
  const notify = (text, type = 'success') => setToast({ text, type, at: Date.now() });

  const hierarchy = useMemo(() => parseHierarchy(tree.data), [tree.data]);
  const allCams = useMemo(() => listOf(cams.data), [cams.data]);
  const modulesForFilter = useMemo(() => filterModules(mods.data), [mods.data]);
  const modulesForCamera = useMemo(() => assignableModules(mods.data), [mods.data]);

  const counts = useMemo(() => {
    const c = { all: allCams.length, ONLINE: 0, OFFLINE: 0, MAINTENANCE: 0 };
    for (const x of allCams) { const s = statusOf(x); if (s in c) c[s]++; }
    return c;
  }, [allCams]);

  const rows = useMemo(() => {
    const kw = q.trim().toLowerCase();
    return allCams.filter((c) => (status === 'all' || statusOf(c) === status.toUpperCase())
      && (site === 'all' || String(c.site_id) === site)
      && (area === 'all' || String(c.area_id) === area)
      && (zone === 'all' || String(c.zone_id) === zone)
      && (aiModule === 'all' || (c.ai_modules ?? []).includes(aiModule))
      && (!kw || `${c.name} ${c.code}`.toLowerCase().includes(kw)));
  }, [allCams, q, status, site, area, zone, aiModule]);

  useEffect(() => { setPage(1); }, [q, status, site, area, zone, aiModule]);
  const pages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const pageRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const statusOpts = [
    { value: 'all', label: `Tất cả (${counts.all})` },
    { value: 'online', label: `Trực tuyến (${counts.ONLINE})` },
    { value: 'offline', label: `Ngoại tuyến (${counts.OFFLINE})` },
    { value: 'maintenance', label: `Bảo trì (${counts.MAINTENANCE})` },
  ];
  const siteOpts = [{ value: 'all', label: 'Tất cả địa điểm' }, ...hierarchy.sites.map((s) => ({ value: String(s.id), label: s.name }))];
  const areaOpts = [{ value: 'all', label: 'Tất cả khu vực' }, ...hierarchy.areas.filter((a) => site === 'all' || String(a.siteId) === site).map((a) => ({ value: String(a.id), label: a.name }))];
  const zoneOpts = [{ value: 'all', label: 'Tất cả phân khu' }, ...hierarchy.zones
    .filter((z) => (site === 'all' || String(z.siteId) === site) && (area === 'all' || String(z.areaId) === area)).map((z) => ({ value: String(z.id), label: z.name }))];
  const aiOpts = [{ value: 'all', label: 'Tất Cả Module AI' }, ...modulesForFilter.map((m) => ({ value: m.code, label: m.name }))];

  const resetFilters = () => {
    setQ(''); setStatus('all'); setSite('all'); setArea('all'); setZone('all'); setAiModule('all');
    qc.invalidateQueries({ predicate: (x) => String(x.queryKey[0]).startsWith('/cameras') });
  };
  const refreshCameras = () => qc.invalidateQueries({ predicate: (x) => String(x.queryKey[0]).startsWith('/cameras') });

  const toggleReveal = (id) => setRevealed((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const copy = async (value, label) => {
    try { await navigator.clipboard.writeText(value); notify(`Đã sao chép ${label}`); } catch { notify('Không thể sao chép', 'error'); }
  };

  const exportCsv = () => {
    const head = ['Tên camera', 'Mã', 'Trạng thái', 'Cơ sở', 'Phân khu', 'Zone', 'Module AI', 'Địa chỉ IP'];
    const lines = rows.map((c) => [c.name, c.code, STATUS_LABEL[statusOf(c)] ?? c.status, c.site_name, c.area_name, c.zone_name, (c.ai_modules ?? []).join(', '), c.ip_address]
      .map((v) => `"${String(v ?? '').replace(/"/g, '""')}"`).join(','));
    const blob = new Blob([`\ufeff${[head.join(','), ...lines].join('\n')}`], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'danh-sach-camera.csv'; a.click();
    URL.revokeObjectURL(a.href);
    notify('Đã xuất danh sách camera ra file Excel thành công');
  };

  const save = async (data) => {
    setSaving(true);
    try {
      if (form?.camera) {
        await api.put(`/cameras/${form.camera.id}`, data);
        notify('Đã cập nhật camera thành công!');
      } else {
        await api.post('/cameras', { ...data, organization_id: hierarchy.orgs[0]?.organization_id, device_type: 'CAMERA_IP', is_deleted: false });
        notify('Đã tạo Camera thành công!');
      }
      setForm(null);
      refreshCameras();
    } catch (e) {
      notify(e?.message || 'Không thể lưu camera', 'error');
    } finally { setSaving(false); }
  };

  const remove = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.del(`/cameras/${toDelete.id}`);
      deletedStore.add(toDelete, user?.full_name || user?.keycloak_username || null);
      notify(`Đã xóa camera "${toDelete.name}"`);
      setToDelete(null);
      refreshCameras();
    } catch (e) {
      notify(e?.message || 'Không thể xóa camera', 'error');
    } finally { setDeleting(false); }
  };

  const restore = async (cam) => {
    setRestoringId(cam.id);
    try {
      const { is_deleted: _d, deleted_at: _a, deleted_by: _b, ...rest } = cam;
      await api.post('/cameras', rest);
      deletedStore.remove(cam.id);
      notify('Đã khôi phục camera');
      refreshCameras();
    } catch (e) {
      notify(e?.message || 'Không thể khôi phục camera', 'error');
    } finally { setRestoringId(null); }
  };

  const loading = cams.isLoading;
  const orgName = hierarchy.orgs[0]?.name;

  return (
    <div className="devices-scope flex w-full min-w-0 min-h-0 flex-col gap-4 bg-transparent box-border devices-page">
      <div className="relative z-10 w-full max-w-full min-w-0 bg-[var(--color-bg-card)] border border-[var(--color-border)] rounded-xl flex flex-col overflow-visible shadow-sm p-4">
        {/* Tab Camera / FaceID (theo hrm.atin.vn/devices) */}
        <div role="tablist" aria-label="Loại thiết bị" className="mb-3 flex items-center gap-1.5 border-b border-slate-200 pb-3 dark:border-slate-800">
          {[
            ['cameras', 'Camera', Camera, 'devices-tab-cameras'],
            ['faceid', 'FaceID', Fingerprint, 'devices-tab-faceid'],
          ].map(([k, label, Icon, tid]) => {
            const on = deviceTab === k;
            return (
              <button key={k} type="button" role="tab" aria-selected={on} data-testid={tid} onClick={() => setDeviceTab(k)}
                className={clsx(
                  'inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all sm:text-sm',
                  on
                    ? 'bg-[#0284c7] text-white shadow-xs'
                    : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800',
                )}>
                <Icon size={15} aria-hidden />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {deviceTab === 'faceid' ? (
          <FaceIdTab notify={notify} />
        ) : (
          <>
        {/* Bộ lọc + thanh công cụ */}
        <div className={clsx('relative z-30 flex flex-col gap-3 p-0 rounded-none overflow-visible xl:flex-row xl:items-end xl:justify-between', !isHrm && 'pb-3 border-b border-[var(--color-border)]')}>
          <div className="flex flex-wrap items-end gap-3 min-w-0 flex-1">
            <div className="flex min-w-[200px] max-w-full flex-col gap-1 flex-1 sm:flex-[1.5]">
              <span className={FILTER_LABEL}><Search size={13} className="text-blue-500" /><span>Tìm kiếm</span></span>
              <SearchInput value={q} onChange={setQ} placeholder="Tìm kiếm theo tên hoặc mã camera..." className="devices-filter-search w-full min-w-0" />
            </div>
            {!isHrm && (
              <>
                <div className="flex min-w-[150px] flex-col gap-1 flex-1 sm:flex-[0.9]">
                  <span className={FILTER_LABEL}><Activity size={13} className="text-emerald-500" /><span>Trạng thái</span></span>
                  <Dropdown value={status} onChange={setStatus} options={statusOpts} ariaLabel="Trạng thái" />
                </div>
                <div className="flex min-w-[140px] flex-col gap-1 flex-1 sm:flex-[1]">
                  <span className={FILTER_LABEL}><Compass size={13} className="text-cyan-500" /><span>Cơ sở / Site</span></span>
                  <Dropdown value={site} onChange={(v) => { setSite(v); setArea('all'); setZone('all'); }} options={siteOpts} ariaLabel="Cơ sở / Site" />
                </div>
                <div className="flex min-w-[140px] flex-col gap-1 flex-1 sm:flex-[1]">
                  <span className={FILTER_LABEL}><MapPin size={13} className="text-amber-500" /><span>Phân khu / Area</span></span>
                  <Dropdown value={area} onChange={(v) => { setArea(v); setZone('all'); }} options={areaOpts} ariaLabel="Phân khu / Area" />
                </div>
                <div className="flex min-w-[140px] flex-col gap-1 flex-1 sm:flex-[1]">
                  <span className={FILTER_LABEL}><Layers size={13} className="text-emerald-500" /><span>Zone quản lý</span></span>
                  <Dropdown value={zone} onChange={setZone} options={zoneOpts} ariaLabel="Zone quản lý" />
                </div>
                <div className="flex min-w-[160px] flex-col gap-1 flex-1 sm:flex-[1]">
                  <span className={FILTER_LABEL}><Brain size={13} className="text-blue-500 dark:text-blue-400" /><span>Dịch vụ AI</span></span>
                  <Dropdown value={aiModule} onChange={setAiModule} options={aiOpts} ariaLabel="Dịch vụ AI" />
                </div>
              </>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto xl:self-end xl:mb-[1px]">
            {!isHrm && (
              <Btn data-testid="devices-toggle-sensitive-btn" aria-pressed={showSensitive} onClick={() => setShowSensitive((s) => !s)}
                title={showSensitive ? 'Ẩn đường dẫn RTSP và thông tin mạng nhạy cảm để bảo mật' : 'Hiện đường dẫn RTSP và thông tin mạng nhạy cảm của camera'}
                className={clsx(TOOL_BTN, showSensitive && 'border-amber-500/40 bg-amber-500/10 text-amber-700 dark:text-amber-300 hover:bg-amber-500/15')}>
                {showSensitive ? <EyeOff size={16} className="text-amber-600 dark:text-amber-400" /> : <Eye size={16} className="text-slate-600 dark:text-slate-300" />}
                <span>{showSensitive ? 'Ẩn thông tin nhạy cảm' : 'Hiện thông tin nhạy cảm'}</span>
              </Btn>
            )}
            <Btn data-testid="camera-reset-filters-btn" onClick={resetFilters} className={clsx(TOOL_BTN, 'sm:min-w-[105px]')}>
              <RotateCcw size={16} className="text-slate-600 dark:text-slate-300" /><span>Làm mới</span>
            </Btn>
            <Btn title="Nhập camera từ Excel/CSV" onClick={() => notify('Bản mirror chưa hỗ trợ nhập camera từ Excel', 'error')} className={clsx(TOOL_BTN, 'sm:min-w-[110px]')}>
              <Upload size={16} className="text-emerald-600 dark:text-emerald-400" /><span>Nhập Excel</span>
            </Btn>
            <Btn title="Xuất danh sách camera hiện tại ra Excel" onClick={exportCsv} className={clsx(TOOL_BTN, 'sm:min-w-[110px]')}>
              <Download size={16} className="text-blue-600 dark:text-blue-400" /><span>Xuất Excel</span>
            </Btn>
            {!isHrm && (
              <Btn data-testid="devices-deleted-cameras-btn" aria-haspopup="dialog" onClick={() => setShowDeleted(true)}>
                <Trash2 size={16} /><span>Camera đã xóa</span>
              </Btn>
            )}
            <Btn variant="primary" data-testid="devices-add-camera-btn" onClick={() => setForm({ camera: null, tab: 'basic' })} className={clsx(TOOL_BTN, 'sm:min-w-[130px] !bg-[#0284c7] hover:!bg-[#0369a1]')}>
              <Plus size={16} /><span>Thêm Camera</span>
            </Btn>
          </div>
        </div>

        {/* Bảng camera */}
        <div className="w-full overflow-x-auto border border-[var(--color-border)] rounded-t-xl bg-[var(--color-bg-primary)] mt-3">
          <table className={clsx('w-full text-left text-sm border-collapse', isHrm ? 'min-w-[900px]' : 'min-w-[1200px]')}>
            <thead>
              <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-tertiary)] text-[var(--color-text-secondary)] text-xs font-semibold uppercase tracking-wider whitespace-nowrap">
                <th className="p-3 px-4 whitespace-nowrap min-w-[220px]">Tên camera</th>
                <th className="p-3 px-4 whitespace-nowrap min-w-[120px]">Mã</th>
                {!isHrm && <th className="p-3 px-4 whitespace-nowrap min-w-[160px]">Khu vực</th>}
                <th className="p-3 px-4 whitespace-nowrap min-w-[160px]">Trạng thái</th>
                {!isHrm && <th className="p-3 px-4 whitespace-nowrap min-w-[140px]">Module AI</th>}
                <th className="p-3 px-4 whitespace-nowrap min-w-[190px]">Luồng chính</th>
                <th className="p-3 px-4 whitespace-nowrap min-w-[190px]">Luồng phụ</th>
                <th className="p-3 px-4 whitespace-nowrap min-w-[130px]">Hành động</th>
              </tr>
            </thead>
            <tbody>
              {loading && (
                <tr><td colSpan={isHrm ? 6 : 8} className="p-8 text-center text-sm text-[var(--color-text-secondary)]">Đang tải danh sách camera...</td></tr>
              )}
              {cams.error && !loading && (
                <tr><td colSpan={isHrm ? 6 : 8} className="p-8 text-center text-sm text-rose-700 dark:text-rose-400">Không thể tải danh sách camera</td></tr>
              )}
              {!loading && !cams.error && pageRows.length === 0 && (
                <tr><td colSpan={isHrm ? 6 : 8} className="p-8 text-center text-sm text-[var(--color-text-secondary)]">Không có camera nào</td></tr>
              )}
              {pageRows.map((c) => {
                const mc = (c.ai_modules ?? []).length;
                const show = showSensitive || revealed.has(c.id);
                return (
                  <tr key={c.id} className="border-b border-[var(--color-border)] hover:bg-[var(--color-bg-card-hover)] transition-colors">
                    <td className="p-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-3 min-w-0 whitespace-nowrap">
                        <div role="button" tabIndex={0} onClick={() => setLive(c)} onKeyDown={(e) => e.key === 'Enter' && setLive(c)}
                          className="relative w-14 h-9 flex-shrink-0 rounded-md overflow-hidden bg-slate-900 border border-[var(--color-border)] cursor-pointer hover:scale-105 transition-transform hover:border-blue-500" title="Nhấp để xem trực tiếp">
                          <img src={snapshotUrl(c)} alt={c.name} loading="lazy" decoding="async" className="w-full h-full object-cover block" />
                        </div>
                        <span className="font-semibold text-xs sm:text-sm text-[var(--color-text-primary)] truncate max-w-[240px] whitespace-nowrap" title={c.name}>{c.name}</span>
                      </div>
                    </td>
                    <td className="p-3 px-4 whitespace-nowrap">
                      <code className="font-mono text-xs px-2 py-0.5 rounded-md bg-[var(--color-bg-tertiary)] text-[var(--color-text-secondary)] border border-[var(--color-border)] font-medium inline-block whitespace-nowrap">{c.code}</code>
                    </td>
                    {!isHrm && (
                      <td className="p-3 px-4 whitespace-nowrap">
                        <div className="flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)] whitespace-nowrap">
                          {c.zone_name ? (
                            <>
                              <MapPin size={14} className="text-blue-500 shrink-0" />
                              <span className="font-semibold text-[var(--color-text-primary)] whitespace-nowrap">{c.zone_name}</span>
                            </>
                          ) : (
                            <>
                              <MapPin size={14} className="text-slate-500 dark:text-slate-400 shrink-0" />
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md text-2xs font-medium bg-[var(--color-bg-tertiary)] text-[var(--color-text-muted)] border border-[var(--color-border)] whitespace-nowrap">Chưa gán khu vực</span>
                            </>
                          )}
                        </div>
                      </td>
                    )}
                    <td className="p-3 px-4 whitespace-nowrap"><StatusCell camera={c} /></td>
                    {!isHrm && (
                      <td className="p-3 px-4 whitespace-nowrap">
                        <button type="button" title="Bấm để xem và chọn nhanh các Module AI" onClick={() => setForm({ camera: c, tab: 'modules' })}
                          className={clsx('inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all duration-150 cursor-pointer whitespace-nowrap shrink-0',
                            mc > 0 ? 'bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/30 hover:bg-blue-500/25 hover:border-blue-400/60 shadow-2xs'
                              : 'bg-[var(--color-bg-tertiary)] text-[var(--color-text-secondary)] border-[var(--color-border)] hover:bg-[var(--color-bg-card-hover)] hover:text-[var(--color-text-primary)] hover:border-[var(--color-border-light)]')}>
                          <Brain size={13} className={clsx('shrink-0', mc > 0 ? 'text-blue-500 dark:text-blue-400' : 'text-[var(--color-text-muted)]')} />
                          <span className="whitespace-nowrap">{mc} Module AI</span>
                        </button>
                      </td>
                    )}
                    <td className="p-3 px-4 whitespace-nowrap">
                      {isHrm ? (
                        <HrmStreamCell value={c.main_stream} label="luồng chính" onCopy={copy} />
                      ) : (
                        <StreamCell value={c.main_stream} field="main_stream" label="luồng chính" revealed={show}
                          onToggle={showSensitive ? null : () => toggleReveal(c.id)} onCopy={copy} />
                      )}
                    </td>
                    <td className="p-3 px-4 whitespace-nowrap">
                      {isHrm ? (
                        <HrmStreamCell value={c.sub_stream} label="luồng phụ" onCopy={copy} />
                      ) : (
                        <StreamCell value={c.sub_stream} field="sub_stream" label="luồng phụ" revealed={show}
                          onToggle={showSensitive ? null : () => toggleReveal(c.id)} onCopy={copy} />
                      )}
                    </td>
                    <td className="p-3 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5 whitespace-nowrap">
                        <button type="button" data-testid="camera-recording-btn" title="Cấu hình ghi hình" aria-label="Cấu hình ghi hình" onClick={() => setLive(c)}
                          className={clsx(ACT_BTN, 'hover:text-blue-700 hover:bg-[var(--color-bg-tertiary)] hover:border-blue-500')}>
                          <Video size={16} />
                        </button>
                        <button type="button" data-testid="camera-edit-btn" title="Chỉnh sửa" aria-label="Chỉnh sửa" onClick={() => setForm({ camera: c, tab: 'basic' })}
                          className={clsx(ACT_BTN, 'hover:text-blue-700 hover:bg-[var(--color-bg-tertiary)] hover:border-blue-500')}>
                          <SquarePen size={16} />
                        </button>
                        <button type="button" data-testid="camera-delete-btn" title="Xóa" aria-label="Xóa" onClick={() => setToDelete(c)}
                          className={clsx(ACT_BTN, 'hover:text-rose-700 hover:bg-rose-500/10 hover:border-rose-500/30')}>
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-x border-b border-[var(--color-border)] bg-[var(--color-bg-card)] rounded-b-xl">
          <span className="text-xs text-[var(--color-text-secondary)] font-medium">Tổng số : {rows.length} camera</span>
          <div className="flex items-center gap-1.5 sm:pr-12">
            <button type="button" className={PG_BTN} disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Trang trước" title="Trang trước"><ChevronLeft size={16} className="shrink-0" /></button>
            {Array.from({ length: pages }, (_, i) => i + 1).map((n) => (
              <button key={n} type="button" onClick={() => setPage(n)}
                className={clsx('min-w-[32px] h-8 px-2 flex items-center justify-center text-xs font-bold rounded-lg transition-colors cursor-pointer border',
                  n === page ? 'border-[#0284c7] bg-[#0284c7] text-white shadow-xs' : 'border-[var(--color-border)] bg-[var(--color-bg-tertiary)] text-[var(--color-text-primary)] hover:bg-[var(--color-bg-card-hover)] shadow-2xs')}>
                {n}
              </button>
            ))}
            <button type="button" className={PG_BTN} disabled={page >= pages} onClick={() => setPage(page + 1)} aria-label="Trang sau" title="Trang sau"><ChevronRight size={16} className="shrink-0" /></button>
          </div>
        </div>
          </>
        )}
      </div>

      {form && (
        <CameraFormModal open key={`${form.camera?.id ?? 'new'}-${form.tab}`} camera={form.camera} initialTab={form.tab}
          hierarchy={hierarchy} modules={modulesForCamera} saving={saving} onClose={() => !saving && setForm(null)} onSubmit={save} />
      )}
      <ConfirmDialog open={!!toDelete} title="Xác nhận xóa camera" loading={deleting}
        message={toDelete ? `Bạn có chắc muốn xóa camera "${toDelete.name}" không?` : ''}
        confirmLabel="Xóa camera" onConfirm={remove} onClose={() => !deleting && setToDelete(null)} />
      {live && <CameraLiveViewModal camera={live} onClose={() => setLive(null)} />}
      <DeletedCamerasModal open={showDeleted} onClose={() => setShowDeleted(false)} orgName={orgName} onRestore={restore} restoringId={restoringId} />
      <Toast toast={toast} />
    </div>
  );
}
