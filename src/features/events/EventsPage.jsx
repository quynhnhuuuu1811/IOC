import { useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, UserCheck, Send, CheckCheck, Search, Filter, ChevronDown, ChevronUp, Download, RefreshCw,
  Bell, Building2, Layers, MapPin, Shield, Clock, Camera, Eye, Check, Loader2,
} from 'lucide-react';
import { useApi, listOf, totalOf, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { fmtDate, vnDay } from '@/lib/format';
import { EventsDropdown } from './EventsDropdown';
import { EventDetailModal } from './EventDetailModal';
import { EventsPagination } from './EventsPagination';
import {
  SEVERITY, STATUS, TYPE_LABEL, TYPE_COLOR, SEVERITY_OPTIONS, STATUS_OPTIONS,
  typeIcon, typeColor, typeText, procStatus, sevOf, statusLabel, shortName,
} from './eventMeta';

const fmt = (n) => Number(n || 0).toLocaleString('vi-VN');
const timeOf = (v) => (v ? new Intl.DateTimeFormat('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false }).format(new Date(v)) : '—');

const KPI = [
  { key: 'all', label: 'TỔNG SỰ KIỆN', stat: 'total', icon: Activity, labelCls: 'text-slate-500', valueCls: 'text-slate-900', iconCls: 'bg-sky-50 text-sky-600 border-sky-200', on: 'bg-sky-50/70 border-sky-400 ring-2 ring-sky-400/30', hover: 'hover:border-sky-300' },
  { key: 'NEW', label: 'MỚI', stat: 'new_count', icon: AlertTriangle, labelCls: 'text-rose-500', valueCls: 'text-rose-600', iconCls: 'bg-rose-50 text-rose-600 border-rose-200', on: 'bg-rose-50/70 border-rose-400 ring-2 ring-rose-400/30', hover: 'hover:border-rose-300' },
  { key: 'IN_PROGRESS', label: 'ĐANG XỬ LÝ', stat: 'in_progress_count', icon: UserCheck, labelCls: 'text-amber-500', valueCls: 'text-amber-600', iconCls: 'bg-amber-50 text-amber-600 border-amber-200', on: 'bg-amber-50/70 border-amber-400 ring-2 ring-amber-400/30', hover: 'hover:border-amber-300' },
  { key: 'DISPATCHED', label: 'ĐÃ ĐIỀU PHỐI', stat: 'dispatched_count', icon: Send, labelCls: 'text-sky-500', valueCls: 'text-sky-600', iconCls: 'bg-sky-50 text-sky-600 border-sky-200', on: 'bg-sky-50/70 border-sky-400 ring-2 ring-sky-400/30', hover: 'hover:border-sky-300' },
  { key: 'RESOLVED', label: 'HOÀN TẤT', stat: 'resolved_count', icon: CheckCheck, labelCls: 'text-emerald-500', valueCls: 'text-emerald-600', iconCls: 'bg-emerald-50 text-emerald-600 border-emerald-200', on: 'bg-emerald-50/70 border-emerald-400 ring-2 ring-emerald-400/30', hover: 'hover:border-emerald-300' },
];

const TOOL_BTN = 'inline-flex items-center justify-center border font-semibold transition-all duration-150 cursor-pointer select-none disabled:pointer-events-none disabled:opacity-50 shrink-0 bg-white border-slate-200 text-slate-700 hover:bg-slate-50 shadow-2xs h-9 px-3.5 rounded-lg text-xs font-bold';
const TH = 'py-3 px-4 text-sm font-semibold uppercase tracking-wider whitespace-nowrap text-slate-700 bg-slate-100/90 border-b border-slate-200 select-none transition-colors';
const TD = 'py-3.5 px-4 text-sm font-normal whitespace-nowrap text-slate-800';

function FilterField({ icon: Icon, label, children }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5"><Icon size={13} className="text-sky-500" /><span>{label}</span></label>
      {children}
    </div>
  );
}

function RowCheckbox({ checked, onChange }) {
  return (
    <span className="relative inline-flex w-4 h-4 align-middle">
      <input type="checkbox" checked={checked} onChange={onChange}
        className="peer appearance-none w-4 h-4 m-0 rounded border border-slate-300 bg-white cursor-pointer checked:bg-sky-600 checked:border-sky-600 focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-500/40" />
      <Check size={10} strokeWidth={3} className="pointer-events-none absolute inset-0 m-auto text-white hidden peer-checked:block" />
    </span>
  );
}

const csvCell = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
function exportCsv(rows) {
  const head = ['ID', 'Ngày', 'Thời gian', 'Loại cảnh báo', 'Camera & Thiết bị', 'Khu vực / Phân vùng', 'Mức độ nghiêm trọng', 'Trạng thái', 'Người xử lý'];
  const body = rows.map((e) => [e.id, fmtDate(e.event_time), timeOf(e.event_time), e.ai_module_name || e.event_type, e.camera_name, e.location_path,
    (SEVERITY[sevOf(e)] ?? SEVERITY.MEDIUM).label, statusLabel(e), shortName(e.assigned_to_name || e.assigned_department_name || e.ackBy)]);
  const csv = '\uFEFF' + [head, ...body].map((r) => r.map(csvCell).join(',')).join('\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = `su-kien-${vnDay()}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function EventsPage() {
  const { organizationId: org = 112 } = useAuth();
  const today = vnDay();
  const [fromDay, setFromDay] = useState(today);
  const [toDay, setToDay] = useState(today);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('');
  const [severity, setSeverity] = useState('');
  const [site, setSite] = useState('');
  const [area, setArea] = useState('');
  const [zone, setZone] = useState('');
  const [q, setQ] = useState('');
  const [desc, setDesc] = useState(true);
  const [auto, setAuto] = useState(false);
  const [mobileFilters, setMobileFilters] = useState(false);
  const [selected, setSelected] = useState([]);
  const [modal, setModal] = useState(null); // { event, tab }

  const range = { from: `${fromDay}T00:00:00+07:00`, to: `${toDay}T23:59:59.999+07:00` };
  const refetchInterval = auto ? 10000 : false;
  const statsQ = useApi('/events/stats', { alerts_only: true, organization_id: org, ...range }, { refetchInterval });
  const stats = unwrap(statsQ.data) ?? {};
  const listQ = useApi('/events', {
    organization_id: org, alerts_only: true, ...range, order: desc ? 'desc' : 'asc', limit: pageSize, offset: (page - 1) * pageSize,
    processing_status: status === 'all' ? '' : status, module_code: type, severity, site_id: site, area_id: area, zone_id: zone,
  }, { refetchInterval });
  const tree = listOf(useApi('/user-management/hierarchy/tree', { organization_id: org }).data);

  const sites = useMemo(() => tree.flatMap((o) => o.sites ?? []), [tree]);
  const areas = useMemo(() => sites.find((s) => String(s.site_id ?? s.id) === site)?.areas ?? [], [sites, site]);
  const zones = useMemo(() => areas.find((a) => String(a.area_id ?? a.id) === area)?.zones ?? [], [areas, area]);

  // Dữ liệu ghi sẵn không lọc theo tham số; lọc thêm phía trình duyệt để thao tác lọc có tác dụng.
  const rows = useMemo(() => {
    const k = q.trim().toLowerCase();
    const list = listOf(listQ.data).filter((e) =>
      (status === 'all' || procStatus(e) === status) &&
      (!type || [e.module_code, e.ai_module_code, e.event_type].map((x) => String(x || '').toUpperCase()).includes(type)) &&
      (!severity || sevOf(e) === severity) &&
      (!k || [e.plate_number, e.person_name, e.camera_name, e.location_path, e.ai_module_name].join(' ').toLowerCase().includes(k)));
    return desc ? list : list.slice().reverse();
  }, [listQ.data, status, type, severity, q, desc]);
  const total = totalOf(listQ.data);

  const typeOptions = [
    { value: '', label: 'Tất cả loại cảnh báo', color: '#38bdf8' },
    ...(stats.by_type ?? []).map((t) => ({ value: t.code, label: TYPE_LABEL[t.code] ?? t.name ?? t.code, color: TYPE_COLOR[t.code] ?? '#6b7280' })),
  ];
  const resetPage = (fn) => (v) => { fn(v); setPage(1); };
  const allChecked = rows.length > 0 && rows.every((r) => selected.includes(r.id));
  const toggle = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const open = (event, tab) => setModal({ event, tab });
  const refresh = () => { statsQ.refetch(); listQ.refetch(); };

  return (
    <div className="w-full max-w-full min-w-0 flex flex-col gap-4 pb-28 sm:pb-32 text-base leading-[1.6]">
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {KPI.map((c) => (
          <div key={c.key} role="button" tabIndex={0}
            onClick={() => { setStatus(c.key); setPage(1); }}
            onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { setStatus(c.key); setPage(1); } }}
            className={`p-4 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all duration-200 shadow-xs hover:shadow-md select-none ${status === c.key ? c.on : `bg-white border-slate-200 ${c.hover}`}`}>
            <div className="min-w-0">
              <div className={`text-[11px] font-bold uppercase tracking-wider truncate ${c.labelCls}`}>{c.label}</div>
              <div className={`text-xl sm:text-2xl font-black tabular-nums mt-0.5 ${c.valueCls}`}>{fmt(stats[c.stat])}</div>
            </div>
            <div className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${c.iconCls}`}><c.icon size={20} /></div>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-3.5 sm:p-4 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 flex-1 min-w-[200px] md:max-w-md">
            <div className="flex-1 min-w-0">
              <div className="relative w-full">
                <Search size={15} className="absolute left-[10px] top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm biển số, người, camera, khu vực..."
                  className="w-full font-medium bg-white border border-slate-200 text-slate-900 placeholder-slate-400 outline-none transition-all duration-150 shadow-xs hover:border-slate-300 focus:border-sky-400 focus:ring-2 focus:ring-sky-400/20 h-9 text-sm rounded-lg pl-[34px] pr-8" />
              </div>
            </div>
            <button type="button" onClick={() => setMobileFilters((v) => !v)}
              className={`flex md:hidden items-center gap-1.5 h-9 px-3 rounded-lg border text-xs font-bold shrink-0 transition-colors cursor-pointer ${mobileFilters ? 'border-sky-300 bg-sky-50 text-sky-700' : 'border-slate-200 bg-white text-slate-600'}`}>
              <Filter size={14} /><span>Lọc</span>
            </button>
          </div>
          <div className="flex items-center gap-2 shrink-0 ml-auto flex-wrap">
            <label title="Tự động cập nhật" className="inline-flex items-center justify-center border font-semibold transition-all duration-150 select-none shrink-0 shadow-2xs cursor-pointer h-9 px-3 text-xs gap-2 rounded-lg bg-white border-slate-200 text-slate-700 hover:bg-slate-50">
              <input type="checkbox" aria-label="Tự động cập nhật" checked={auto} onChange={(e) => setAuto(e.target.checked)} className="w-3.5 h-3.5 rounded accent-emerald-600 cursor-pointer shrink-0 m-0" />
              <span className="whitespace-nowrap">Tự động cập nhật</span>
            </label>
            <button type="button" className={`${TOOL_BTN} gap-1.5`} title={desc ? 'Mới nhất trước' : 'Cũ nhất trước'} onClick={() => setDesc((d) => !d)}>
              {desc ? <ChevronDown size={15} /> : <ChevronUp size={15} />}<span>{desc ? 'Mới nhất' : 'Cũ nhất'}</span>
            </button>
            <button type="button" className={`${TOOL_BTN} gap-2`} title="Xuất tệp CSV" onClick={() => exportCsv(rows)}>
              <Download size={15} /><span>Xuất dữ liệu</span>
            </button>
            <button type="button" className={`${TOOL_BTN} gap-2`} title="Làm mới" onClick={refresh}>
              <RefreshCw size={15} className={listQ.isFetching ? 'animate-spin' : ''} /><span>Làm mới</span>
            </button>
          </div>
        </div>
        <div className={`${mobileFilters ? 'grid' : 'hidden'} md:grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 items-end mt-3 pt-3 border-t border-slate-100`}>
          <FilterField icon={Bell} label="Loại cảnh báo">
            <EventsDropdown showDot value={type} onChange={resetPage(setType)} options={typeOptions} />
          </FilterField>
          <FilterField icon={Building2} label="Cơ sở / Site">
            <EventsDropdown value={site} onChange={(v) => { setSite(v); setArea(''); setZone(''); setPage(1); }}
              options={[{ value: '', label: 'Tất cả cơ sở' }, ...sites.map((s) => ({ value: String(s.site_id ?? s.id), label: s.name }))]} />
          </FilterField>
          <FilterField icon={Layers} label="Khu vực / Area">
            <EventsDropdown value={area} disabled={!site} placeholder="Chọn cơ sở trước" onChange={(v) => { setArea(v); setZone(''); setPage(1); }}
              options={[{ value: '', label: 'Tất cả khu vực' }, ...areas.map((a) => ({ value: String(a.area_id ?? a.id), label: a.name }))]} />
          </FilterField>
          <FilterField icon={MapPin} label="Phân khu / Zone">
            <EventsDropdown value={zone} disabled={!site || !area} placeholder={site ? 'Chọn khu vực trước' : 'Chọn cơ sở trước'} onChange={resetPage(setZone)}
              options={[{ value: '', label: 'Tất cả phân khu' }, ...zones.map((z) => ({ value: String(z.zone_id ?? z.id), label: z.name }))]} />
          </FilterField>
          <FilterField icon={Shield} label="Mức độ nghiêm trọng">
            <EventsDropdown value={severity} onChange={resetPage(setSeverity)} options={SEVERITY_OPTIONS} />
          </FilterField>
          <FilterField icon={Activity} label="Trạng thái xử lý">
            <EventsDropdown value={status === 'all' ? '' : status} onChange={(v) => { setStatus(v || 'all'); setPage(1); }} options={STATUS_OPTIONS} />
          </FilterField>
          <FilterField icon={Clock} label="Từ ngày">
            <input type="date" aria-label="Từ ngày" value={fromDay} max={toDay} onChange={(e) => { setFromDay(e.target.value); setPage(1); }}
              className="w-full h-9 px-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-800" />
          </FilterField>
          <FilterField icon={Clock} label="Đến ngày">
            <input type="date" aria-label="Đến ngày" value={toDay} min={fromDay} max={today} onChange={(e) => { setToDay(e.target.value); setPage(1); }}
              className="w-full h-9 px-2 text-xs rounded-lg border border-slate-200 bg-white text-slate-800" />
          </FilterField>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="hidden md:block">
          <div className="overflow-x-auto w-full max-w-full min-w-0 bg-white">
            <table className="w-full whitespace-nowrap border-collapse text-left text-sm text-slate-800 min-w-[1340px]">
              <thead className="bg-slate-100/90">
                <tr className="border-b border-slate-200/80">
                  <th className={`${TH} w-10 text-center`}>
                    <RowCheckbox checked={allChecked} onChange={() => setSelected(allChecked ? [] : rows.map((r) => r.id))} />
                  </th>
                  <th className={`${TH} min-w-[110px]`}>Ngày</th>
                  <th className={`${TH} min-w-[110px]`}>Thời gian</th>
                  <th className={`${TH} min-w-[190px]`}>Loại cảnh báo</th>
                  <th className={`${TH} min-w-[160px]`}>Camera &amp; Thiết bị</th>
                  <th className={`${TH} min-w-[180px]`}>Khu vực / Phân vùng</th>
                  <th className={`${TH} min-w-[120px] text-center`}>Mức độ nghiêm trọng</th>
                  <th className={`${TH} min-w-[130px] text-center`}>Trạng thái</th>
                  <th className={`${TH} min-w-[170px]`}>Người xử lý</th>
                  <th className={`${TH} min-w-[210px] w-[210px] sticky right-0 !bg-slate-50 z-10 text-center`}>Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/80">
                {listQ.isLoading ? (
                  <tr><td colSpan={10} className="py-16 text-center">
                    <div className="flex flex-col items-center justify-center text-slate-500 gap-3">
                      <Loader2 size={28} className="animate-spin text-sky-600" />
                      <span className="text-sm font-semibold">Đang tải danh sách sự kiện cảnh báo...</span>
                    </div>
                  </td></tr>
                ) : rows.length === 0 ? (
                  <tr><td colSpan={10} className="py-16 text-center">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <Activity size={44} className="text-slate-300" />
                      <p className="text-base font-bold text-slate-700 m-0">Chưa tìm thấy sự kiện cảnh báo nào phù hợp</p>
                      <span className="text-xs text-slate-500">Sự kiện sẽ xuất hiện khi phát sinh cảnh báo</span>
                    </div>
                  </td></tr>
                ) : rows.map((e) => {
                  const Icon = typeIcon(e);
                  const color = typeColor(e);
                  const sev = SEVERITY[sevOf(e)] ?? SEVERITY.MEDIUM;
                  const st = STATUS[procStatus(e)] ?? STATUS.NEW;
                  const handler = shortName(e.assigned_to_name || e.assigned_department_name || e.ackBy);
                  const canAck = !['RESOLVED', 'REJECTED', 'CLOSED'].includes(procStatus(e));
                  const isSel = selected.includes(e.id);
                  const active = modal?.event?.id === e.id;
                  return (
                    <tr key={e.id} onClick={() => open(e, 'detail')}
                      className={`border-b border-slate-200/80 hover:bg-slate-50 transition-colors cursor-pointer ${active ? 'bg-sky-50/60' : ''} ${isSel ? 'bg-slate-50' : ''}`}>
                      <td className={`${TD} text-center`} onClick={(ev) => ev.stopPropagation()}>
                        <RowCheckbox checked={isSel} onChange={() => toggle(e.id)} />
                      </td>
                      <td className={TD}><span className="font-mono text-xs sm:text-sm text-slate-800 tabular-nums">{fmtDate(e.event_time)}</span></td>
                      <td className={TD}><span className="font-mono text-xs sm:text-sm text-slate-800 tabular-nums">{timeOf(e.event_time)}</span></td>
                      <td className={TD}>
                        <div className="flex items-center gap-2.5 whitespace-nowrap">
                          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 shadow-2xs" style={{ backgroundColor: `${color}18`, color }}><Icon size={16} /></div>
                          <div className="flex flex-col min-w-0">
                            <span className="font-bold text-slate-900 text-xs sm:text-sm truncate whitespace-nowrap">{e.ai_module_name || e.ai_module_code || e.event_type || 'Sự kiện AI'}</span>
                            {typeText(e) && <span className="text-[11px] text-slate-500 truncate max-w-[200px] whitespace-nowrap">{typeText(e)}</span>}
                          </div>
                        </div>
                      </td>
                      <td className={TD}>
                        <div className="flex items-center gap-1.5 text-slate-800 whitespace-nowrap">
                          <Camera size={14} className="text-slate-400 shrink-0" />
                          <span className="truncate max-w-[180px] font-medium text-xs sm:text-sm whitespace-nowrap" title={e.camera_name}>{e.camera_name || e.camera_code || '—'}</span>
                        </div>
                      </td>
                      <td className={TD}>
                        <div className="flex items-center gap-1.5 text-slate-600 whitespace-nowrap">
                          <MapPin size={14} className="text-slate-400 shrink-0" />
                          <span className="truncate max-w-[200px] text-xs sm:text-sm font-medium whitespace-nowrap" title={e.location_path}>{e.location_path || e.zone_name || e.admin_area_name || '—'}</span>
                        </div>
                      </td>
                      <td className={`${TD} text-center`}>
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border whitespace-nowrap shrink-0 ${sev.bg} ${sev.text} ${sev.border}`}>
                          <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${sev.dot}`} /><span className="whitespace-nowrap">{sev.label}</span>
                        </span>
                      </td>
                      <td className={`${TD} text-center`}>
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap shrink-0 ${st.bg} ${st.text} ${st.border}`}>{statusLabel(e)}</span>
                      </td>
                      <td className={TD}>
                        <div className="flex items-center gap-1.5 text-xs whitespace-nowrap">
                          {handler ? (
                            <span className="font-semibold text-slate-800 flex items-center gap-1 whitespace-nowrap" title={handler}>
                              <UserCheck size={12} className="text-sky-500 shrink-0" /><span className="whitespace-nowrap">{handler}</span>
                            </span>
                          ) : <span className="text-slate-400 italic text-[11px] whitespace-nowrap">Chưa tiếp nhận</span>}
                        </div>
                      </td>
                      <td className={`${TD} text-center min-w-[210px] w-[210px] sticky right-0 bg-white z-10`} onClick={(ev) => ev.stopPropagation()}>
                        <div className="flex items-center justify-center gap-1.5 whitespace-nowrap">
                          {canAck && (
                            <button type="button" onClick={() => open(e, 'sop')} title="Tiếp nhận sự cố"
                              className="h-7 px-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 border border-amber-500/30 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap shrink-0 shadow-2xs">
                              <Check size={13} className="shrink-0" /><span className="whitespace-nowrap">Tiếp nhận</span>
                            </button>
                          )}
                          <button type="button" onClick={() => open(e, 'detail')} title="Xem chi tiết"
                            className="h-7 px-2.5 rounded-lg text-sky-600 bg-sky-50 hover:bg-sky-600 hover:text-white border border-sky-200 inline-flex items-center gap-1.5 transition-all duration-150 cursor-pointer font-semibold text-xs shadow-2xs whitespace-nowrap shrink-0">
                            <Eye size={13} className="shrink-0" /><span className="whitespace-nowrap">Xem chi tiết</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        <div className="block md:hidden p-3 space-y-2.5">
          {rows.map((e) => {
            const Icon = typeIcon(e);
            const color = typeColor(e);
            const st = STATUS[procStatus(e)] ?? STATUS.NEW;
            const canAck = !['RESOLVED', 'REJECTED', 'CLOSED'].includes(procStatus(e));
            return (
              <div key={e.id} onClick={() => open(e, 'detail')} className="p-3 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-2 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ backgroundColor: `${color}18`, color }}><Icon size={16} /></div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-slate-900 text-sm truncate">{e.ai_module_name || e.event_type}</div>
                    <div className="text-[11px] text-slate-500 tabular-nums">{timeOf(e.event_time)} · {fmtDate(e.event_time)}</div>
                  </div>
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold border ${st.bg} ${st.text} ${st.border}`}>{statusLabel(e)}</span>
                </div>
                <div className="text-xs text-slate-600 truncate">{e.camera_name} · {e.location_path}</div>
                <div className="flex items-center justify-end gap-1.5" onClick={(ev) => ev.stopPropagation()}>
                  {canAck && (
                    <button type="button" onClick={() => open(e, 'sop')} className="h-7 px-2.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-600 border border-amber-500/30 rounded-lg text-xs font-semibold inline-flex items-center gap-1 transition cursor-pointer whitespace-nowrap shrink-0 shadow-2xs">
                      <Check size={12} className="shrink-0" /><span>Tiếp nhận</span>
                    </button>
                  )}
                  <button type="button" onClick={() => open(e, 'detail')} className="px-3 py-1.5 rounded-lg text-xs font-bold text-sky-600 bg-sky-50 border border-sky-200 hover:bg-sky-600 hover:text-white transition-all duration-150 cursor-pointer inline-flex items-center gap-1 shadow-2xs whitespace-nowrap shrink-0">
                    <Eye size={13} className="shrink-0" /><span>Chi tiết</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        <EventsPagination page={page} pageSize={pageSize} total={total} onPage={setPage} onPageSize={(n) => { setPageSize(n); setPage(1); }} />
      </div>

      {modal && <EventDetailModal event={modal.event} initialTab={modal.tab} onClose={() => setModal(null)} />}
    </div>
  );
}
