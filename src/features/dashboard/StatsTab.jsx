// Tab "Số liệu" của PublicSecurityDashboard (dashboard_type "xa_phuong"):
// Thanh lọc thời gian / khu vực / chuyên đề, 4 KPI tổng hợp, 6 thẻ chuyên đề,
// biểu đồ miền Diễn biến theo thời gian + Bảng số liệu, biểu đồ tròn Cơ cấu theo chuyên đề,
// Điểm nóng / Hạ tầng Camera theo Thôn / Khu phố và danh sách Cảnh báo mới nhất.
import { useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Calendar, Camera, CheckCircle2,
  Filter, MapPin, Minus, PieChart as PieIcon, RefreshCw, ShieldAlert, Table2,
} from 'lucide-react';
import {
  Area, AreaChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { AlertList, CATEGORY_META, Skeleton } from './PsShared';
import {
  CATEGORY_COLORS, CATEGORY_KEYS, CATEGORY_SHORT, FLOW_KEYS, SECURITY_KEYS,
  areaHealth, computeMetrics, executiveSummary,
} from './psUtils';

const TIME_TABS = [
  { id: 'today', label: 'Ngày' },
  { id: 'week', label: 'Tuần' },
  { id: 'month', label: 'Tháng' },
  { id: 'custom', label: 'Khoảng thời gian' },
];

// Thứ tự 6 thẻ chuyên đề & hàng bảng khớp bản staging (4 ANTT + 2 Lưu lượng)
const CARD_ORDER = [
  { key: 'violations', group: 'An ninh trật tự', unit: 'vụ', selectLabel: 'Vi phạm trật tự' },
  { key: 'restrictedZones', group: 'An ninh trật tự', unit: 'vụ', selectLabel: 'Xâm nhập vùng cấm' },
  { key: 'fights', group: 'An ninh trật tự', unit: 'vụ', selectLabel: 'Ẩu đả & Gây rối' },
  { key: 'crowds', group: 'An ninh trật tự', unit: 'vụ', selectLabel: 'Tụ tập đông người' },
  { key: 'vehicles', group: 'Lưu lượng & Nhận diện', unit: 'lượt', selectLabel: 'Phương tiện & Biển số' },
  { key: 'faces', group: 'Lưu lượng & Nhận diện', unit: 'lượt', selectLabel: 'Khuôn mặt & Đối tượng' },
];

// Thứ tự legend biểu đồ tròn khớp bản staging
const DONUT_ORDER = ['vehicles', 'violations', 'faces', 'restrictedZones', 'fights', 'crowds'];

const CARD_SHELL = 'rounded-2xl border border-slate-200/90 dark:border-ioc-border bg-white dark:bg-ioc-panel shadow-xs';
const SEG_WRAP = 'inline-flex items-center p-0.5 rounded-xl bg-slate-100/90 dark:bg-ioc-panel2 border border-slate-200/70 dark:border-ioc-border';
const SEG_BTN = (on) => `px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
  on ? 'bg-white dark:bg-ioc-panel text-blue-600 dark:text-ioc-accent font-bold shadow-xs'
    : 'text-slate-500 dark:text-ioc-muted hover:text-slate-900 dark:hover:text-ioc-text'
}`;

function DeltaBadge({ percent = 0, diff = 0, invertGood = false }) {
  if (!diff && !percent) {
    return (
      <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-nano font-bold bg-slate-100 dark:bg-ioc-panel2 text-slate-500 dark:text-ioc-muted tabular-nums shrink-0">
        <Minus size={10} /><span>0%</span>
      </span>
    );
  }
  const up = diff > 0;
  const good = invertGood ? !up : up;
  const cls = good
    ? 'bg-emerald-50 dark:bg-ioc-ok-bg text-emerald-700 dark:text-emerald-300'
    : 'bg-rose-50 dark:bg-ioc-danger-bg text-rose-600 dark:text-rose-300';
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={`inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full text-nano font-bold tabular-nums shrink-0 ${cls}`}>
      <Icon size={11} /><span>{up ? `+${Math.abs(percent)}%` : `-${Math.abs(percent)}%`}</span>
    </span>
  );
}

/** Chia sự kiện theo khung giờ (Ngày: 6 mốc 02:00..22:00) hoặc theo ngày (Tuần/Tháng/Khoảng thời gian). */
function buildTimeSeries(events = [], windowInfo) {
  const pad = (n) => String(n).padStart(2, '0');
  const startMs = windowInfo.currentStartMs;
  const endMs = windowInfo.currentEndMs;
  const inWin = events.filter((e) => Number.isFinite(e.timestampMs) && e.timestampMs >= startMs && e.timestampMs <= endMs + 6e4);

  const emptyRow = (label) => {
    const row = { label, total: 0 };
    CATEGORY_KEYS.forEach((k) => { row[k] = 0; });
    return row;
  };

  if (windowInfo.durationDays <= 1) {
    const labels = ['02:00', '06:00', '10:00', '14:00', '18:00', '22:00'];
    const rows = labels.map(emptyRow);
    inWin.forEach((ev) => {
      const h = new Date(ev.timestampMs).getHours();
      const idx = Math.min(5, Math.max(0, Math.floor(h / 4)));
      if (rows[idx] && ev.category in rows[idx]) {
        rows[idx][ev.category] += 1;
        rows[idx].total += 1;
      }
    });
    return rows;
  }

  const bucketCount = windowInfo.durationDays <= 7 ? windowInfo.durationDays : Math.min(10, windowInfo.durationDays);
  const span = Math.max(1, endMs - startMs);
  const step = span / bucketCount;
  const rows = Array.from({ length: bucketCount }, (_, i) => {
    const d = new Date(startMs + step * (i + 0.5));
    return emptyRow(`${pad(d.getDate())}/${pad(d.getMonth() + 1)}`);
  });
  inWin.forEach((ev) => {
    const idx = Math.min(bucketCount - 1, Math.max(0, Math.floor((ev.timestampMs - startMs) / step)));
    if (rows[idx] && ev.category in rows[idx]) {
      rows[idx][ev.category] += 1;
      rows[idx].total += 1;
    }
  });
  return rows;
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const nonZero = payload.filter((p) => Number(p.value) > 0);
  const items = nonZero.length ? nonZero : payload;
  return (
    <div className="rounded-xl border border-slate-200 dark:border-ioc-border2 bg-white/95 dark:bg-ioc-panel/95 backdrop-blur-md px-3 py-2 shadow-lg text-xs">
      <div className="font-bold text-slate-900 dark:text-ioc-text mb-1.5 pb-1 border-b border-slate-100 dark:border-ioc-border">{label}</div>
      <div className="space-y-1">
        {items.map((it) => (
          <div key={it.dataKey} className="flex items-center justify-between gap-4">
            <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-ioc-muted">
              <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: it.color }} />
              <span>{CATEGORY_SHORT[it.dataKey] || it.name}</span>
            </span>
            <span className="font-bold tabular-nums text-slate-900 dark:text-ioc-text">{it.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function StatsTab({
  commune, areas = [], cameras = [], events = [], cameraLookup = null,
  loadingEvents = false, refreshing = false, nowMs,
  onRefresh, onSelectCamera, onSelectEvent, canViewEventsPage = true,
}) {
  const [range, setRange] = useState('today');
  const [customStart, setCustomStart] = useState(() => {
    const d = new Date((nowMs || Date.now()) - 6 * 864e5);
    return d.toISOString().slice(0, 10);
  });
  const [customEnd, setCustomEnd] = useState(() => new Date(nowMs || Date.now()).toISOString().slice(0, 10));
  const [areaId, setAreaId] = useState('all');
  const [category, setCategory] = useState('all');
  const [chartScope, setChartScope] = useState('all'); // all | security | flow
  const [showTable, setShowTable] = useState(true);
  const [donutScope, setDonutScope] = useState('all'); // all | security
  const [areaTab, setAreaTab] = useState('hotspots'); // hotspots | cameras

  const siteNum = useMemo(() => { const n = Number(commune?.siteId ?? commune?.id); return Number.isFinite(n) ? n : null; }, [commune]);
  const siteAreas = useMemo(() => (siteNum == null ? areas : areas.filter((a) => Number(a.site_id ?? a.parent_id) === siteNum)), [areas, siteNum]);

  const scopedCams = useMemo(() => cameras.filter((c) => {
    if (siteNum != null && c.site_id != null && Number(c.site_id) !== siteNum) return false;
    if (areaId !== 'all' && String(c.area_id ?? '') !== String(areaId)) return false;
    return true;
  }), [cameras, siteNum, areaId]);

  const areaEvents = useMemo(() => {
    if (areaId === 'all') return events;
    const ids = new Set(scopedCams.map((c) => String(c.id)));
    const codes = new Set(scopedCams.map((c) => String(c.code || '').toLowerCase()).filter(Boolean));
    return events.filter((e) => String(e.areaId ?? '') === String(areaId) || ids.has(String(e.camera_id || '')) || codes.has(String(e.camera_code || '').toLowerCase()));
  }, [events, areaId, scopedCams]);

  const filteredEvents = useMemo(() => (category === 'all' ? areaEvents : areaEvents.filter((e) => e.category === category)), [areaEvents, category]);

  // Metrics toàn bộ chuyên đề (để 6 thẻ chuyên đề luôn hiển thị đủ số liệu khi lọc)
  const { metrics: allMetrics, windowInfo } = useMemo(() => {
    // Dùng computeMetrics với mốc nowMs (đã neo theo dữ liệu mirror nếu capture cũ)
    const now = nowMs || Date.now();
    const res = computeMetrics(areaEvents, range, customStart, customEnd);
    if (Math.abs(now - Date.now()) < 6e4) return res;
    // Tính lại cửa sổ với nowMs neo
    const D = 864e5;
    let w;
    if (range === 'week') w = { currentStartMs: now - 7 * D, currentEndMs: now, prevStartMs: now - 14 * D, prevEndMs: now - 7 * D, durationDays: 7, mode: '7days' };
    else if (range === 'month') w = { currentStartMs: now - 30 * D, currentEndMs: now, prevStartMs: now - 60 * D, prevEndMs: now - 30 * D, durationDays: 30, mode: '30days' };
    else if (range === 'custom' && customStart && customEnd) {
      const s = new Date(`${customStart}T00:00:00`).getTime();
      const e = new Date(`${customEnd}T23:59:59.999`).getTime();
      const len = Math.max(D, e - s + 1);
      w = { currentStartMs: s, currentEndMs: e, prevStartMs: s - len, prevEndMs: s - 1, durationDays: Math.max(1, Math.round(len / D)), mode: 'custom' };
    } else w = { currentStartMs: now - D, currentEndMs: now, prevStartMs: now - 2 * D, prevEndMs: now - D, durationDays: 1, mode: 'today' };
    const cmpLabel = range === 'week' ? '7 ngày trước' : range === 'month' ? '30 ngày trước' : range === 'custom' ? 'Kỳ trước' : 'Hôm qua';
    const m = {};
    CATEGORY_KEYS.forEach((k) => {
      const list = areaEvents.filter((e) => e.category === k);
      const current = list.filter((e) => e.timestampMs >= w.currentStartMs && e.timestampMs <= w.currentEndMs + 6e4).length;
      const previous = list.filter((e) => e.timestampMs >= w.prevStartMs && e.timestampMs < w.currentStartMs).length;
      m[k] = { current, previous, diff: current - previous, percent: previous > 0 ? Math.round(((current - previous) / previous) * 100) : current > 0 ? 100 : 0, compareLabel: cmpLabel };
    });
    return { metrics: m, windowInfo: w };
  }, [areaEvents, range, customStart, customEnd, nowMs]);

  const currentWindowEvents = useMemo(
    () => filteredEvents.filter((e) => e.timestampMs >= windowInfo.currentStartMs && e.timestampMs <= windowInfo.currentEndMs + 6e4),
    [filteredEvents, windowInfo],
  );

  const activeMetrics = useMemo(() => {
    if (category === 'all') return allMetrics;
    const m = {};
    CATEGORY_KEYS.forEach((k) => {
      m[k] = k === category ? allMetrics[k] : { current: 0, previous: 0, diff: 0, percent: 0, compareLabel: allMetrics[k]?.compareLabel || 'Hôm qua' };
    });
    return m;
  }, [allMetrics, category]);

  const summary = useMemo(
    () => executiveSummary(activeMetrics, currentWindowEvents, scopedCams, siteAreas),
    [activeMetrics, currentWindowEvents, scopedCams, siteAreas],
  );

  const series = useMemo(() => buildTimeSeries(currentWindowEvents, windowInfo), [currentWindowEvents, windowInfo]);

  const visibleChartKeys = useMemo(() => {
    const base = chartScope === 'security' ? SECURITY_KEYS : chartScope === 'flow' ? FLOW_KEYS : CARD_ORDER.map((c) => c.key);
    return category === 'all' ? base : base.filter((k) => k === category);
  }, [chartScope, category]);

  const donutKeys = useMemo(() => {
    const base = donutScope === 'security' ? SECURITY_KEYS : DONUT_ORDER;
    return category === 'all' ? base : base.filter((k) => k === category);
  }, [donutScope, category]);

  const donutData = useMemo(() => {
    const raw = donutKeys.map((k) => ({ key: k, name: CATEGORY_SHORT[k], value: Number(allMetrics[k]?.current ?? 0), color: CATEGORY_COLORS[k] }));
    const total = raw.reduce((s, x) => s + x.value, 0);
    return { rows: raw, total, slices: total > 0 ? raw.filter((x) => x.value > 0) : [{ key: '__empty__', name: 'Chưa có dữ liệu', value: 1, color: '#e2e8f0' }] };
  }, [donutKeys, allMetrics]);

  const { hotspots, cameraHealth } = useMemo(
    () => areaHealth(siteAreas, cameras.filter((c) => siteNum == null || c.site_id == null || Number(c.site_id) === siteNum), currentWindowEvents),
    [siteAreas, cameras, siteNum, currentWindowEvents],
  );
  const maxHotspot = Math.max(1, ...hotspots.map((h) => h.totalEvents));

  const resTotal = summary.resolvedCount + summary.verifyingCount + summary.pendingCount;
  const resolvedPct = resTotal > 0 ? (summary.resolvedCount / resTotal) * 100 : 0;
  const verifyingPct = resTotal > 0 ? (summary.verifyingCount / resTotal) * 100 : 0;
  const pendingPct = resTotal > 0 ? (summary.pendingCount / resTotal) * 100 : 0;

  return (
    <div data-testid="xaphuong-stats-tab" className="flex flex-col flex-1 gap-4 w-full min-w-0">
      {/* 1. Thanh lọc thời gian, khu vực & chuyên đề */}
      <div className={`${CARD_SHELL} p-3 sm:p-3.5 flex flex-wrap items-center justify-between gap-2.5`}>
        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Kỳ thống kê" className="inline-flex items-center p-1 rounded-xl bg-slate-100/90 dark:bg-ioc-panel2 border border-slate-200/70 dark:border-ioc-border">
            {TIME_TABS.map((t) => {
              const on = range === t.id;
              return (
                <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => setRange(t.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                    on ? 'bg-[var(--color-primary,#0284c7)] text-white font-bold shadow-xs'
                      : 'text-slate-600 dark:text-ioc-muted hover:text-slate-900 dark:hover:text-ioc-text'
                  }`}>
                  {t.label}
                </button>
              );
            })}
          </div>
          {range === 'custom' && (
            <div className="flex items-center gap-1.5 text-xs">
              <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)}
                className="h-8 px-2 rounded-lg border border-slate-200 dark:border-ioc-border bg-white dark:bg-ioc-panel text-slate-700 dark:text-ioc-text text-xs font-medium" />
              <span className="text-slate-400">–</span>
              <input type="date" value={customEnd} min={customStart} onChange={(e) => setCustomEnd(e.target.value)}
                className="h-8 px-2 rounded-lg border border-slate-200 dark:border-ioc-border bg-white dark:bg-ioc-panel text-slate-700 dark:text-ioc-text text-xs font-medium" />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex items-center">
            <MapPin size={13} className="pointer-events-none absolute left-2.5 text-slate-400 dark:text-ioc-dim" />
            <select data-testid="xaphuong-area-select" aria-label="Lọc theo thôn / khu vực" value={areaId} onChange={(e) => setAreaId(e.target.value)}
              className="h-8 pl-7 pr-3 rounded-lg text-xs font-semibold bg-white dark:bg-ioc-panel text-slate-700 dark:text-ioc-text border border-slate-200 dark:border-ioc-border focus:outline-none focus:border-blue-500 cursor-pointer">
              <option value="all">Tất cả thôn / khu vực ({siteAreas.length})</option>
              {siteAreas.map((a) => <option key={a.id} value={String(a.id)}>{a.name}</option>)}
            </select>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="hidden sm:inline-flex items-center gap-1 text-xs font-medium text-slate-500 dark:text-ioc-muted">
              <Filter size={12} /><span>Phân loại sự vụ:</span>
            </span>
            <select data-testid="xaphuong-category-select" aria-label="Phân loại sự vụ" value={category} onChange={(e) => setCategory(e.target.value)}
              className="h-8 px-2.5 rounded-lg text-xs font-semibold bg-white dark:bg-ioc-panel text-slate-700 dark:text-ioc-text border border-slate-200 dark:border-ioc-border focus:outline-none focus:border-blue-500 cursor-pointer">
              <option value="all">Tất cả chuyên đề</option>
              {CARD_ORDER.map((c) => <option key={c.key} value={c.key}>{c.selectLabel}</option>)}
            </select>
          </div>

          <button type="button" onClick={onRefresh}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 dark:border-ioc-border bg-white dark:bg-ioc-panel hover:border-blue-400 text-xs font-semibold text-slate-700 dark:text-ioc-text transition-colors cursor-pointer">
            <RefreshCw size={13} className={refreshing ? 'animate-spin text-blue-600' : ''} /><span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* 2. 4 KPI tổng hợp */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4">
        <div data-testid="summary-card-total-events" className={`${CARD_SHELL} p-3.5 flex flex-col justify-between min-h-[116px]`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-ioc-muted">Tổng sự kiện AI</span>
            <span className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-ioc-accent-bg text-blue-600 dark:text-ioc-accent flex items-center justify-center shrink-0"><Activity size={15} /></span>
          </div>
          <div className="flex items-center justify-between gap-2 my-1">
            {loadingEvents ? <Skeleton className="h-7 w-16" /> : (
              <span className="text-2xl font-extrabold text-slate-900 dark:text-ioc-text tabular-nums tracking-tight">{summary.totalEventsCurrent}</span>
            )}
            <DeltaBadge percent={summary.totalEventsPercent} diff={summary.totalEventsDiff} />
          </div>
          <div className="text-micro text-slate-500 dark:text-ioc-muted tabular-nums">
            {summary.trafficFlowCurrent} lưu lượng · {summary.securityAlertsCurrent} cảnh báo
          </div>
        </div>

        <div data-testid="summary-card-security-alerts" className={`${CARD_SHELL} p-3.5 flex flex-col justify-between min-h-[116px]`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-ioc-muted">Cảnh báo An ninh Trật tự</span>
            <span className="w-7 h-7 rounded-lg bg-rose-50 dark:bg-ioc-danger-bg text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0"><ShieldAlert size={15} /></span>
          </div>
          <div className="flex items-center justify-between gap-2 my-1">
            {loadingEvents ? <Skeleton className="h-7 w-16" /> : (
              <span className="text-2xl font-extrabold text-slate-900 dark:text-ioc-text tabular-nums tracking-tight">{summary.securityAlertsCurrent}</span>
            )}
            <DeltaBadge percent={summary.securityAlertsPercent} diff={summary.securityAlertsDiff} invertGood />
          </div>
          <div className="text-micro font-semibold text-rose-600 dark:text-rose-400 tabular-nums">
            {summary.criticalCount} mức cao / khẩn cấp
          </div>
        </div>

        <div data-testid="summary-card-resolution" className={`${CARD_SHELL} p-3.5 flex flex-col justify-between min-h-[116px]`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-ioc-muted">Tỷ lệ xử lý sự vụ</span>
            <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-ioc-ok-bg text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0"><CheckCircle2 size={15} /></span>
          </div>
          <div className="flex items-baseline justify-between gap-2 mt-1">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-ioc-text tabular-nums tracking-tight">{summary.resolutionRate}%</span>
            <span className="text-xs font-semibold text-slate-400 dark:text-ioc-dim tabular-nums">{summary.resolvedCount}/{resTotal}</span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-ioc-panel2 overflow-hidden flex my-1.5">
            {resolvedPct > 0 && <div className="h-full bg-emerald-500" style={{ width: `${resolvedPct}%` }} />}
            {verifyingPct > 0 && <div className="h-full bg-blue-500" style={{ width: `${verifyingPct}%` }} />}
            {pendingPct > 0 && <div className="h-full bg-amber-500" style={{ width: `${pendingPct}%` }} />}
          </div>
          <div className="flex items-center justify-between gap-1 text-nano font-semibold tabular-nums">
            <span className="text-emerald-600 dark:text-emerald-400">Đã xử lý: {summary.resolvedCount}</span>
            <span className="text-blue-600 dark:text-ioc-accent">Xác minh: {summary.verifyingCount}</span>
            <span className="text-amber-600 dark:text-amber-400">Chờ xử lý: {summary.pendingCount}</span>
          </div>
        </div>

        <div data-testid="summary-card-cameras" className={`${CARD_SHELL} p-3.5 flex flex-col justify-between min-h-[116px]`}>
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-500 dark:text-ioc-muted">Hạ tầng Camera địa bàn</span>
            <span className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-ioc-ok-bg text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0"><Camera size={15} /></span>
          </div>
          <div className="flex items-baseline justify-between gap-2 mt-1">
            <span className="text-2xl font-extrabold text-slate-900 dark:text-ioc-text tabular-nums tracking-tight">
              {summary.onlineCameras}/{summary.totalCameras}
            </span>
            <span className={`text-xs font-bold tabular-nums ${summary.offlineCameras > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'}`}>
              {summary.cameraUptimeRate}%
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-100 dark:bg-ioc-panel2 overflow-hidden my-1.5">
            <div className={`h-full rounded-full transition-all ${summary.offlineCameras > 0 ? 'bg-amber-500' : 'bg-emerald-600'}`}
              style={{ width: `${summary.cameraUptimeRate}%` }} />
          </div>
          <div className="text-micro text-slate-500 dark:text-ioc-muted">
            {summary.offlineCameras > 0 ? `${summary.offlineCameras} camera mất tín hiệu` : 'Toàn tuyến ổn định'}
          </div>
        </div>
      </div>

      {/* 3. 6 thẻ chuyên đề (bấm để lọc nhanh) */}
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3 sm:gap-4">
        {CARD_ORDER.map(({ key, group, unit }) => {
          const meta = CATEGORY_META[key];
          const Icon = meta.icon;
          const m = allMetrics[key] || { current: 0, previous: 0, diff: 0, percent: 0, compareLabel: 'Hôm qua' };
          const active = category === key;
          const isSec = SECURITY_KEYS.includes(key);
          const diffStr = m.diff > 0 ? `+${m.diff} ${unit}` : m.diff < 0 ? `${m.diff} ${unit}` : `0 ${unit}`;
          return (
            <button key={key} type="button" onClick={() => setCategory((cur) => (cur === key ? 'all' : key))}
              className={`${CARD_SHELL} p-3.5 text-left transition-all cursor-pointer flex flex-col justify-between min-h-[119px] hover:border-blue-300 dark:hover:border-ioc-accent/60 ${
                active ? 'ring-2 ring-blue-500/35 border-blue-500 dark:border-ioc-accent' : ''
              }`}>
              <div className="flex items-center gap-2 min-w-0">
                <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${meta.badgeBg} ${meta.textColor}`}><Icon size={14} /></span>
                <div className="min-w-0">
                  <div className="text-xs font-bold text-slate-800 dark:text-ioc-text truncate leading-tight">{meta.label}</div>
                  <div className="text-nano text-slate-400 dark:text-ioc-dim truncate leading-tight mt-0.5">{group}</div>
                </div>
              </div>
              <div className="flex items-center justify-between gap-1.5 my-2">
                <div className="flex items-baseline gap-1 min-w-0">
                  <span className="text-xl font-extrabold text-slate-900 dark:text-ioc-text tabular-nums leading-none">{m.current}</span>
                  <span className="text-micro text-slate-400 dark:text-ioc-dim font-medium">{unit}</span>
                </div>
                <DeltaBadge percent={m.percent} diff={m.diff} invertGood={isSec} />
              </div>
              <div className="pt-2 border-t border-slate-100 dark:border-ioc-border flex items-center justify-between gap-1 text-nano text-slate-400 dark:text-ioc-dim tabular-nums">
                <span className="truncate">{m.compareLabel || 'Hôm qua'}: <b className="text-slate-600 dark:text-ioc-muted">{m.previous}</b></span>
                <span className={`font-bold shrink-0 ${m.diff > 0 ? (isSec ? 'text-rose-600 dark:text-rose-400' : 'text-emerald-600 dark:text-emerald-400') : m.diff < 0 ? (isSec ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-500') : ''}`}>
                  {diffStr}
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* 4. Hàng biểu đồ: Diễn biến theo thời gian + Bảng số liệu (8 cột) | Cơ cấu theo chuyên đề (4 cột) */}
      <div className="grid grid-cols-12 gap-4 items-stretch">
        <div data-testid="xaphuong-timeseries-chart-card" className={`col-span-12 lg:col-span-8 ${CARD_SHELL} p-4 flex flex-col gap-3 min-w-0`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-ioc-accent-bg text-blue-600 dark:text-ioc-accent flex items-center justify-center shrink-0"><Calendar size={14} /></span>
              <h2 className="text-sm font-bold text-slate-900 dark:text-ioc-text m-0 truncate">Diễn biến sự kiện theo thời gian</h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className={SEG_WRAP}>
                <button type="button" onClick={() => setChartScope('all')} className={SEG_BTN(chartScope === 'all')}>Tất cả</button>
                <button type="button" onClick={() => setChartScope('security')} className={SEG_BTN(chartScope === 'security')}>Cảnh báo ANTT</button>
                <button type="button" onClick={() => setChartScope('flow')} className={SEG_BTN(chartScope === 'flow')}>Lưu lượng</button>
              </div>
              <button type="button" onClick={() => setShowTable((v) => !v)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                  showTable
                    ? 'bg-blue-50 dark:bg-ioc-accent-bg border-blue-200 dark:border-ioc-accent/50 text-blue-600 dark:text-ioc-accent'
                    : 'bg-white dark:bg-ioc-panel border-slate-200 dark:border-ioc-border text-slate-600 dark:text-ioc-muted hover:text-slate-900'
                }`}>
                <Table2 size={13} /><span>Bảng số liệu</span>
              </button>
            </div>
          </div>

          <div className="w-full h-[220px] min-w-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={series} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
                <defs>
                  {CATEGORY_KEYS.map((k) => (
                    <linearGradient key={k} id={`ps-grad-${k}`} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={CATEGORY_COLORS[k]} stopOpacity={0.22} />
                      <stop offset="95%" stopColor={CATEGORY_COLORS[k]} stopOpacity={0.01} />
                    </linearGradient>
                  ))}
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(226, 232, 240, 0.9)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                {visibleChartKeys.map((k) => (
                  <Area key={k} type="monotone" dataKey={k} name={CATEGORY_SHORT[k]}
                    stroke={CATEGORY_COLORS[k]} strokeWidth={2} fill={`url(#ps-grad-${k})`}
                    activeDot={{ r: 4, strokeWidth: 2, stroke: '#fff' }} />
                ))}
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {showTable && (
            <div className="overflow-x-auto rounded-xl border border-slate-100 dark:border-ioc-border">
              <table className="w-full border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/90 dark:bg-ioc-panel2">
                    <th className="!py-2 !px-3 text-left !text-[11px] !font-bold !text-slate-500">Chuyên đề</th>
                    {series.map((s) => (
                      <th key={s.label} className="!py-2 !px-2 text-center !text-[11px] !font-bold !text-slate-500 tabular-nums">{s.label}</th>
                    ))}
                    <th className="!py-2 !px-3 text-right !text-[11px] !font-bold !text-slate-600">Tổng</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-ioc-border">
                  {visibleChartKeys.map((k) => {
                    const rowTotal = series.reduce((acc, s) => acc + (s[k] || 0), 0);
                    return (
                      <tr key={k} className="hover:bg-slate-50/60 dark:hover:bg-ioc-panel2/60">
                        <td className="py-1.5 px-3 font-medium text-slate-700 dark:text-ioc-text whitespace-nowrap">
                          <span className="inline-flex items-center gap-2">
                            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: CATEGORY_COLORS[k] }} />
                            <span>{CATEGORY_SHORT[k]}</span>
                          </span>
                        </td>
                        {series.map((s) => (
                          <td key={s.label} className="py-1.5 px-2 text-center tabular-nums text-slate-600 dark:text-ioc-muted">{s[k] || 0}</td>
                        ))}
                        <td className="py-1.5 px-3 text-right font-bold tabular-nums" style={{ color: CATEGORY_COLORS[k] }}>{rowTotal}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className={`col-span-12 lg:col-span-4 ${CARD_SHELL} p-4 flex flex-col justify-between min-w-0`}>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-ioc-accent-bg text-blue-600 dark:text-ioc-accent flex items-center justify-center shrink-0"><PieIcon size={14} /></span>
              <h2 className="text-sm font-bold text-slate-900 dark:text-ioc-text m-0 truncate">Cơ cấu theo chuyên đề</h2>
            </div>
            <div className={SEG_WRAP}>
              <button type="button" onClick={() => setDonutScope('all')} className={SEG_BTN(donutScope === 'all')}>Tất cả</button>
              <button type="button" onClick={() => setDonutScope('security')} className={SEG_BTN(donutScope === 'security')}>Chỉ ANTT</button>
            </div>
          </div>

          <div className="relative h-[200px] w-full flex items-center justify-center my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={donutData.slices} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={54} outerRadius={78}
                  paddingAngle={donutData.slices.length > 1 ? 2 : 0} stroke="none">
                  {donutData.slices.map((s) => <Cell key={s.key} fill={s.color} />)}
                </Pie>
                {donutData.total > 0 && <Tooltip formatter={(v, n) => [`${v} (${Math.round((v / donutData.total) * 100)}%)`, n]} />}
              </PieChart>
            </ResponsiveContainer>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-extrabold text-slate-900 dark:text-ioc-text tabular-nums leading-none">{donutData.total}</span>
              <span className="text-nano font-medium text-slate-400 dark:text-ioc-dim mt-1">Tổng sự kiện</span>
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-ioc-border">
            {donutData.rows.map((r) => {
              const pct = donutData.total > 0 ? Math.round((r.value / donutData.total) * 100) : 0;
              const on = category === r.key;
              return (
                <button key={r.key} type="button" onClick={() => setCategory((cur) => (cur === r.key ? 'all' : r.key))}
                  className={`w-full flex items-center justify-between gap-2 px-2 py-1 rounded-lg text-xs transition-colors cursor-pointer ${
                    on ? 'bg-blue-50 dark:bg-ioc-accent-bg' : 'hover:bg-slate-50 dark:hover:bg-ioc-panel2'
                  }`}>
                  <span className="inline-flex items-center gap-2 text-slate-700 dark:text-ioc-text font-medium min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: r.color }} />
                    <span className="truncate">{r.name}</span>
                  </span>
                  <span className="inline-flex items-center gap-3 shrink-0 tabular-nums">
                    <b className="text-slate-900 dark:text-ioc-text">{r.value}</b>
                    <span className="w-9 text-right text-slate-400 dark:text-ioc-dim">{pct}%</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 5. Hàng dưới: Điểm nóng / Hạ tầng Camera theo Thôn / Khu phố (7 cột) | Cảnh báo mới nhất (5 cột) */}
      <div className="grid grid-cols-12 gap-4 items-stretch flex-1">
        <div data-testid="xaphuong-area-health-card" className={`col-span-12 lg:col-span-7 ${CARD_SHELL} p-4 flex flex-col min-h-[420px] min-w-0`}>
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-ioc-border">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-ioc-accent-bg text-blue-600 dark:text-ioc-accent flex items-center justify-center shrink-0">
                {areaTab === 'hotspots' ? <MapPin size={14} /> : <Camera size={14} />}
              </span>
              <h2 className="text-sm font-bold text-slate-900 dark:text-ioc-text m-0 truncate">
                {areaTab === 'hotspots' ? 'Điểm nóng theo Thôn / Khu phố' : 'Hạ tầng Camera theo Thôn / Khu phố'}
              </h2>
            </div>
            <div className={SEG_WRAP}>
              <button type="button" onClick={() => setAreaTab('hotspots')} className={SEG_BTN(areaTab === 'hotspots')}>Điểm nóng</button>
              <button type="button" onClick={() => setAreaTab('cameras')} className={SEG_BTN(areaTab === 'cameras')}>Hạ tầng Camera</button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto pt-3 space-y-2.5">
            {areaTab === 'hotspots' ? (
              hotspots.length ? hotspots.map((a, idx) => {
                const barW = a.totalEvents > 0 ? Math.max(4, Math.round((a.totalEvents / maxHotspot) * 100)) : 0;
                const rankCls = idx === 0 && a.totalEvents > 0
                  ? 'bg-rose-50 dark:bg-ioc-danger-bg text-rose-600 dark:text-rose-400'
                  : idx === 1 ? 'bg-amber-50 dark:bg-ioc-warn-bg text-amber-600 dark:text-amber-400'
                    : 'bg-slate-100 dark:bg-ioc-panel2 text-slate-500 dark:text-ioc-muted';
                return (
                  <div key={a.id} className="p-3 rounded-xl border border-slate-100 dark:border-ioc-border bg-slate-50/40 dark:bg-ioc-panel2/50">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <div className="flex items-center gap-2 min-w-0 flex-wrap">
                        <span className={`w-5 h-5 rounded-md text-nano font-extrabold inline-flex items-center justify-center shrink-0 tabular-nums ${rankCls}`}>{idx + 1}</span>
                        <span className="text-xs font-bold text-slate-800 dark:text-ioc-text truncate">{a.name}</span>
                        {a.totalCameras > 0 && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-nano font-bold bg-emerald-50 dark:bg-ioc-ok-bg text-emerald-700 dark:text-emerald-300 tabular-nums">
                            <Camera size={10} /><span>{a.onlineCameras}/{a.totalCameras} cam</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {a.pendingEvents > 0 && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-nano font-bold bg-amber-50 dark:bg-ioc-warn-bg text-amber-700 dark:text-amber-300 tabular-nums">
                            <AlertTriangle size={10} /><span>{a.pendingEvents} chờ xử lý</span>
                          </span>
                        )}
                        <span className="text-xs font-extrabold text-slate-900 dark:text-ioc-text tabular-nums">{a.totalEvents} vụ</span>
                      </div>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-ioc-bg overflow-hidden">
                      {barW > 0 && <div className="h-full rounded-full bg-gradient-to-r from-rose-500 to-rose-600 transition-all duration-300" style={{ width: `${barW}%` }} />}
                    </div>
                  </div>
                );
              }) : <div className="py-12 text-center text-xs text-slate-400">Chưa có khu vực giám sát</div>
            ) : (
              cameraHealth.length ? cameraHealth.map((a) => {
                const hasCam = a.totalCameras > 0;
                const ok = a.offlineCameras === 0;
                return (
                  <div key={a.id} className="p-3 rounded-xl border border-slate-100 dark:border-ioc-border bg-slate-50/40 dark:bg-ioc-panel2/50">
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-bold text-slate-800 dark:text-ioc-text truncate">{a.name}</span>
                      <span className={`inline-flex items-center gap-1 text-xs font-bold tabular-nums ${
                        !hasCam ? 'text-emerald-600/80 dark:text-emerald-400/80'
                          : ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                      }`}>
                        <span>{a.onlineCameras}/{a.totalCameras} Trực tuyến</span>
                        {hasCam && ok && <CheckCircle2 size={13} />}
                        {hasCam && !ok && <AlertTriangle size={13} />}
                      </span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-slate-200/70 dark:bg-ioc-bg overflow-hidden">
                      {hasCam && (
                        <div className={`h-full rounded-full transition-all duration-300 ${ok ? 'bg-emerald-600' : 'bg-amber-500'}`}
                          style={{ width: `${a.cameraUptimePct}%` }} />
                      )}
                    </div>
                  </div>
                );
              }) : <div className="py-12 text-center text-xs text-slate-400">Chưa có dữ liệu hạ tầng camera</div>
            )}
          </div>
        </div>

        <div className="col-span-12 lg:col-span-5 min-w-0 max-h-[540px] flex flex-col">
          <AlertList events={currentWindowEvents} loading={loadingEvents} communeName={commune?.name || ''}
            onSelectEvent={onSelectEvent} onPlayCamera={onSelectCamera} cameraLookup={cameraLookup}
            maxItems={10} canViewEventsPage={canViewEventsPage} />
        </div>
      </div>
    </div>
  );
}
