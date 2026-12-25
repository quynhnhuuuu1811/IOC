import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { History, Upload, FileCheck2, Download, RefreshCw, Plus, RotateCcw, Radio, Pencil, Trash2, AlertTriangle, MapPin, Building2, Thermometer, Droplets, Activity } from 'lucide-react';
import { useApi, listOf, api } from '@/lib/api';
import { fmtDateTime } from '@/lib/format';
import { Btn, Sel, SearchBox, TableWrap, THead, TBody, TR, TD, TMessage, Dialog } from './components/ui';
import { DeviceFormDialog } from './components/DeviceFormDialog';
import { DEVICE_TYPES, devicePayload, parseDeviceCsv, flattenHierarchy, isCameraType, metricOf, normalizeDevice, thresholdText, timeAgo, typeLabel } from './iotMeta';

const COLUMNS = [
  { key: 'device_name', label: 'Tên & Mã thiết bị', sortable: true, className: 'min-w-[240px]' },
  { key: 'device_type', label: 'Loại thiết bị', sortable: true, className: 'min-w-[160px]' },
  { key: 'status', label: 'Trạng thái', sortable: true, className: 'min-w-[130px]' },
  { key: 'location', label: 'Vị trí lắp đặt', sortable: true, className: 'min-w-[200px]' },
  { key: 'telemetry', label: 'Thông số thiết bị', className: 'min-w-[220px]' },
  { key: 'thresholds', label: 'Ngưỡng cảnh báo', className: 'min-w-[150px]' },
  { key: 'last_seen_at', label: 'Phản hồi gần nhất', sortable: true, className: 'min-w-[140px]' },
  { key: 'actions', label: 'Thao tác', align: 'right', className: 'min-w-[150px]' },
];
const STATUS_OPTIONS = [
  { value: 'all', label: 'Tất cả trạng thái' }, { value: 'ONLINE', label: 'Đang hoạt động' },
  { value: 'OFFLINE', label: 'Mất kết nối' }, { value: 'DEGRADED', label: 'Cảnh báo' },
];

function StatusPill({ status }) {
  if (status === 'ONLINE') return <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300"><span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-emerald-500" />Đang hoạt động</span>;
  if (status === 'DEGRADED') return <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700 dark:border-amber-800/70 dark:bg-amber-950/50 dark:text-amber-300"><AlertTriangle size={12} className="shrink-0 text-amber-500" />Cảnh báo</span>;
  return <span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400"><span className="h-2 w-2 shrink-0 rounded-full bg-slate-400" />Mất kết nối</span>;
}

const CHIPS = [
  { keys: ['temperature', 'TEMP', 'temp'], unit: '°C', icon: Thermometer, cls: 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700', ic: 'text-amber-700 dark:text-amber-300' },
  { keys: ['humidity', 'HUMIDITY'], unit: '%', icon: Droplets, cls: 'bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800', ic: 'text-blue-700 dark:text-blue-300' },
  { keys: ['ph', 'PH'], prefix: 'pH ', icon: Droplets, cls: 'bg-cyan-50 dark:bg-cyan-950/40 text-cyan-700 dark:text-cyan-300 border-cyan-200 dark:border-cyan-800', ic: 'text-cyan-500' },
  { keys: ['aqi', 'AQI'], prefix: 'AQI ', icon: Activity, cls: 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800', ic: 'text-emerald-700 dark:text-emerald-300' },
  { keys: ['pm2_5', 'pm25', 'PM25'], unit: ' µg/m³', icon: Activity, cls: 'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800', ic: 'text-rose-700 dark:text-rose-300' },
  { keys: ['noise', 'NOISE'], unit: ' dB', icon: Activity, cls: 'bg-violet-50 dark:bg-violet-950/40 text-violet-700 dark:text-violet-300 border-violet-200 dark:border-violet-800', ic: 'text-violet-700 dark:text-violet-300' },
  { keys: ['voltage', 'voltage_v', 'VOLTAGE'], unit: ' V', icon: Activity, cls: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800', ic: 'text-amber-700 dark:text-amber-300' },
  { keys: ['power', 'active_power_kw', 'POWER'], unit: ' kW', icon: Activity, cls: 'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800', ic: 'text-amber-700 dark:text-amber-300' },
];

function Telemetry({ t }) {
  const chips = CHIPS.map((c) => ({ ...c, v: c.keys.map((k) => t?.[k]).find((v) => v !== undefined && v !== null) })).filter((c) => c.v !== undefined);
  if (!chips.length) return <span className="text-xs text-slate-500 dark:text-slate-400">—</span>;
  return (
    <div className="flex items-center gap-1.5 whitespace-nowrap">
      {chips.map((c) => <span key={c.keys[0]} className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 font-mono text-xs ${c.cls}`}><c.icon size={12} className={`shrink-0 ${c.ic}`} /><span>{c.prefix}{c.v}{c.unit}</span></span>)}
    </div>
  );
}

export default function IotDevicesPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const devices = useApi('/devices', { limit: 500, exclude_cameras: true });
  const iot = useApi('/iot-devices', { limit: 500 });
  const tree = useApi('/user-management/hierarchy/tree');
  const hierarchy = useMemo(() => flattenHierarchy(tree.data), [tree.data]);
  const orgs = useMemo(() => (Array.isArray(tree.data) ? tree.data : []).map((o) => ({ id: o.organization_id, name: o.name })), [tree.data]);

  const [q, setQ] = useState('');
  const [type, setType] = useState('all');
  const [status, setStatus] = useState('all');
  const [org, setOrg] = useState('all');
  const [sort, setSort] = useState({ key: 'device_name', dir: 'asc' });
  const [form, setForm] = useState({ open: false, device: null, error: null });
  const [saving, setSaving] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const fileRef = useRef(null);
  const [importing, setImporting] = useState(false);
  const [importResult, setImportResult] = useState(null);

  const all = useMemo(() => {
    const seen = new Set();
    return [...listOf(devices.data), ...listOf(iot.data)].filter((d) => d && !isCameraType(d.device_type)).map(normalizeDevice)
      .filter((d) => { const k = d.id.toLowerCase(); if (seen.has(k)) return false; seen.add(k); return !isCameraType(d.device_type); });
  }, [devices.data, iot.data]);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    const r = all.filter((d) => (type === 'all' || d.device_type === type) && (status === 'all' || d.status === status)
      && (org === 'all' || String(d.organization_id) === org)
      && (!s || `${d.device_name} ${d.device_code} ${d.ip_address} ${d.mac_address} ${d.location}`.toLowerCase().includes(s)));
    const dir = sort.dir === 'asc' ? 1 : -1;
    return r.sort((a, b) => String(a[sort.key] ?? '').localeCompare(String(b[sort.key] ?? ''), 'vi') * dir);
  }, [all, q, type, status, org, sort]);

  const loading = devices.isLoading || iot.isLoading;
  const refresh = () => { devices.refetch(); iot.refetch(); };
  const invalidate = () => qc.invalidateQueries({ predicate: (x) => /^\/(devices|iot-devices)/.test(String(x.queryKey[0])) });
  const filtered = q.trim() || type !== 'all' || status !== 'all' || org !== 'all';

  const typeOptions = [{ value: 'all', label: 'Tất cả loại thiết bị' }, ...DEVICE_TYPES.map((t) => ({ value: t.value, label: t.label }))];
  const locationOf = (d) => {
    const site = hierarchy.sites.find((s) => String(s.id) === String(d.site_id));
    const area = hierarchy.areas.find((a) => String(a.id) === String(d.area_id));
    return d.location || (area ? `${area.name}${site ? ` · ${site.name}` : ''}` : site?.name || '—');
  };

  const save = async (f) => {
    setSaving(true);
    try {
      const body = devicePayload(f);
      if (form.device) await api.patch(`/devices/${form.device.id}`, body);
      else await api.post('/devices', body);
      setForm({ open: false, device: null, error: null });
      invalidate();
    } catch (e) {
      setForm((p) => ({ ...p, error: e?.message || 'Không thể lưu thiết bị IoT' }));
    } finally { setSaving(false); }
  };
  const remove = async () => {
    try { await api.del(`/devices/${confirm.id}`); } finally { setConfirm(null); invalidate(); }
  };
  const importCsv = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!/\.csv$/i.test(file.name)) { setImportResult({ created: 0, skipped: 0, errors: ['Chỉ hỗ trợ file .csv (mở file Excel rồi "Lưu thành" CSV UTF-8).'] }); return; }
    setImporting(true);
    try {
      const { items, errors } = parseDeviceCsv(await file.text());
      const existing = new Set(all.map((d) => String(d.device_code).toLowerCase()));
      let created = 0; let skipped = 0;
      for (const { line, form: f } of items) {
        if (existing.has(f.device_code.toLowerCase())) { skipped += 1; continue; }
        try { await api.post('/devices', devicePayload(f)); existing.add(f.device_code.toLowerCase()); created += 1; } catch (err) { errors.push(`Dòng ${line}: ${err?.message || 'không tạo được thiết bị'}`); }
      }
      setImportResult({ created, skipped, errors });
      if (created) invalidate();
    } finally { setImporting(false); }
  };
  const exportCsv = () => {
    const head = ['Mã thiết bị', 'Tên thiết bị', 'Loại thiết bị', 'Trạng thái', 'Địa chỉ IP', 'Địa chỉ MAC', 'Vị trí lắp đặt', 'Phản hồi gần nhất'];
    const lines = rows.map((d) => [d.device_code, d.device_name, typeLabel(d.device_type), d.status, d.ip_address, d.mac_address, locationOf(d), d.last_seen_at ? fmtDateTime(d.last_seen_at) : '']);
    const csv = '\uFEFF' + [head, ...lines].map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
    a.download = `danh-sach-thiet-bi-iot-${Date.now()}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div className="box-border flex min-h-0 w-full min-w-0 flex-col gap-4 bg-transparent">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-line dark:bg-bg-card sm:p-4">
        <div className="flex min-w-[240px] flex-1 flex-wrap items-center gap-2.5">
          <div className="w-full shrink-0 sm:w-64 lg:w-72"><SearchBox value={q} onChange={setQ} placeholder="Tìm theo tên, mã, IP/MAC, vị trí..." /></div>
          <Sel value={type} onChange={setType} options={typeOptions} className="sm:!w-44" title="Loại thiết bị" />
          <Sel value={status} onChange={setStatus} options={STATUS_OPTIONS} className="sm:!w-36" title="Trạng thái" />
          {orgs.length > 0 && <Sel value={org} onChange={setOrg} options={[{ value: 'all', label: 'Tất cả đơn vị' }, ...orgs.map((o) => ({ value: String(o.id), label: o.name }))]} className="sm:!w-44" title="Đơn vị quản lý" />}
          {filtered && <Btn variant="secondary" onClick={() => { setQ(''); setType('all'); setStatus('all'); setOrg('all'); }} className="gap-1.5 text-slate-600 dark:text-slate-100"><RotateCcw size={14} /><span>Đặt lại</span></Btn>}
        </div>
        <div className="ml-auto flex shrink-0 flex-wrap items-center gap-2">
          <Btn variant="secondary" onClick={() => navigate('/iot-history')} className="gap-2 text-slate-600 dark:text-slate-100" title="Lịch sử thiết bị IoT"><History size={16} className="text-blue-500" /><span>Lịch sử thiết bị IoT</span></Btn>
          <input ref={fileRef} type="file" accept=".csv,text/csv" className="hidden" onChange={importCsv} />
          <Btn variant="secondary" onClick={() => fileRef.current?.click()} disabled={importing} className="gap-2 text-slate-600 dark:text-slate-100" title="Nhập danh sách thiết bị IoT từ file CSV (cùng cột với file Xuất Excel)"><Upload size={16} className={importing ? 'animate-pulse text-emerald-600' : 'text-emerald-600 dark:text-emerald-400'} /><span>{importing ? 'Đang nhập...' : 'Nhập Excel'}</span></Btn>
          <Btn variant="secondary" onClick={exportCsv} disabled={!rows.length} className="gap-2 text-slate-600 dark:text-slate-100" title="Xuất Excel"><Download size={16} className="text-blue-600 dark:text-blue-400" /><span>Xuất Excel</span></Btn>
          <Btn variant="secondary" onClick={refresh} className="!px-3 text-slate-600 dark:text-slate-100" title="Làm mới" aria-label="Làm mới"><RefreshCw size={16} className={loading ? 'animate-spin' : ''} /></Btn>
          <Btn variant="brand" onClick={() => setForm({ open: true, device: null, error: null })} className="gap-2"><Plus size={16} /><span>Thêm thiết bị IoT</span></Btn>
        </div>
      </div>

      <TableWrap>
        <THead columns={COLUMNS} sortKey={sort.key} sortDir={sort.dir} onSort={(key, dir) => setSort({ key, dir })} />
        <TBody>
          {loading ? <TMessage colSpan={8}>Đang tải dữ liệu...</TMessage> : rows.length === 0 ? (
            <tr><td colSpan={8} className="px-4 py-8">
              <div className="flex flex-col items-center justify-center gap-2 px-4 py-8 text-center">
                <Radio size={36} className="mb-1 text-slate-300 dark:text-slate-400" />
                <span className="text-sm font-bold italic text-slate-600 dark:text-slate-300">Không tìm thấy thiết bị IoT nào</span>
                <span className="max-w-sm text-xs italic text-slate-500 dark:text-slate-400">Thử thay đổi bộ lọc tìm kiếm hoặc thêm thiết bị mới vào hệ thống.</span>
              </div>
            </td></tr>
          ) : rows.map((d) => {
            const m = d.meta || {};
            const zone = hierarchy.zones.find((z) => String(z.id) === String(d.zone_id));
            const orgName = orgs.find((o) => String(o.id) === String(d.organization_id))?.name;
            return (
              <TR key={d.id} onClick={() => setForm({ open: true, device: d, error: null })} className="group whitespace-nowrap">
                <TD>
                  <div className="flex items-center gap-2.5">
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-blue-200 bg-blue-50 dark:border-blue-800/80 dark:bg-blue-950/50"><Radio size={16} className="text-blue-600 dark:text-blue-400" /></div>
                    <span className="font-semibold text-slate-900 transition-colors group-hover:text-blue-700 dark:text-slate-100 dark:group-hover:text-blue-400">{d.device_name}</span>
                    <span className="rounded border border-slate-200/80 bg-slate-100 px-1.5 py-0.5 font-mono text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-400">{d.device_code}</span>
                    {d.ip_address && <span className="rounded border border-blue-200/60 bg-blue-50/80 px-1.5 py-0.5 font-mono text-2xs text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/50 dark:text-blue-400">{d.ip_address}</span>}
                    {d.mac_address && <span className="rounded border border-indigo-200/60 bg-indigo-50/80 px-1.5 py-0.5 font-mono text-2xs text-indigo-700 dark:border-indigo-800/60 dark:bg-indigo-950/50 dark:text-indigo-400">{d.mac_address}</span>}
                  </div>
                </TD>
                <TD><span className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700 dark:border-blue-800 dark:bg-blue-950/40 dark:text-blue-300">{typeLabel(d.device_type)}</span></TD>
                <TD><StatusPill status={d.status} /></TD>
                <TD>
                  <div className="flex items-center gap-2">
                    {zone && <span className="inline-flex max-w-[180px] items-center gap-1 rounded-md border border-blue-200/60 bg-blue-50 px-2 py-0.5 text-2xs font-bold text-blue-700 dark:border-blue-800/60 dark:bg-blue-950/50 dark:text-blue-400"><MapPin size={11} className="shrink-0" /><span className="truncate">{zone.name}</span></span>}
                    <span className="inline-block max-w-[220px] truncate align-middle text-xs font-medium text-slate-600 dark:text-slate-300">{locationOf(d)}</span>
                    {orgName && <span className="inline-flex items-center gap-1 rounded-md border border-slate-200/60 bg-slate-100/80 px-2 py-0.5 text-2xs text-slate-600 dark:border-slate-700/60 dark:bg-slate-800/60 dark:text-slate-400"><Building2 size={11} className="shrink-0 text-slate-500 dark:text-slate-400" /><span>{orgName}</span></span>}
                  </div>
                </TD>
                <TD><Telemetry t={d.telemetry} /></TD>
                <TD><span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">{m.metric ? `${metricOf(m.metric)?.label ?? m.metric}: ` : ''}{thresholdText(m.min_value, m.max_value, m.unit)}</span></TD>
                <TD><span className="text-xs text-slate-600 dark:text-slate-300" title={d.last_seen_at ? fmtDateTime(d.last_seen_at) : undefined}>{timeAgo(d.last_seen_at)}</span></TD>
                <TD align="right">
                  <div className="flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                    <Btn variant="ghost" size="sm" onClick={() => setForm({ open: true, device: d, error: null })} className="h-7 w-7 !p-0 text-slate-500 dark:text-slate-400 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-blue-950/40" title="Sửa" aria-label="Sửa"><Pencil size={14} /></Btn>
                    <Btn variant="ghost" size="sm" onClick={() => setConfirm(d)} className="h-7 w-7 !p-0 text-slate-500 dark:text-slate-400 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40" title="Xóa" aria-label="Xóa"><Trash2 size={14} /></Btn>
                  </div>
                </TD>
              </TR>
            );
          })}
        </TBody>
      </TableWrap>

      <DeviceFormDialog open={form.open} device={form.device} error={form.error} hierarchy={hierarchy} saving={saving}
        onClose={() => setForm({ open: false, device: null, error: null })} onSubmit={save} />
      <Dialog open={!!confirm} onClose={() => setConfirm(null)} size="sm" title="Xóa thiết bị IoT"
        icon={<div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-400"><Trash2 size={18} /></div>}
        footer={<><Btn variant="secondary" onClick={() => setConfirm(null)}>Hủy</Btn><Btn variant="danger" onClick={remove}>Xóa</Btn></>}>
        <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">Bạn có chắc chắn muốn xóa thiết bị IoT này không?{confirm && <><br /><b>{confirm.device_name}</b> ({confirm.device_code})</>}</p>
      </Dialog>
      <Dialog open={!!importResult} onClose={() => setImportResult(null)} size="sm" title="Kết quả nhập thiết bị IoT"
        icon={<div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400"><FileCheck2 size={18} /></div>}
        footer={<Btn variant="brand" onClick={() => setImportResult(null)}>Đóng</Btn>}>
        {importResult && (
          <div className="space-y-3 text-sm text-slate-600 dark:text-slate-300">
            <p>Đã thêm <b className="text-emerald-700 dark:text-emerald-400">{importResult.created}</b> thiết bị{importResult.skipped > 0 && <>, bỏ qua <b>{importResult.skipped}</b> thiết bị đã có mã trùng</>}.</p>
            {importResult.errors.length > 0 && (
              <ul className="max-h-48 list-disc space-y-1 overflow-y-auto rounded-lg border border-rose-200 bg-rose-50 py-2 pl-6 pr-3 text-xs text-rose-700 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-300">
                {importResult.errors.map((m) => <li key={m}>{m}</li>)}
              </ul>
            )}
          </div>
        )}
      </Dialog>
    </div>
  );
}
