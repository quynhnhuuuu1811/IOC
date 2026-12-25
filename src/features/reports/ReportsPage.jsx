// /report — Báo cáo (bản gốc: Reports → GeneralReport). Tab đặt trên header, đồng bộ với ?tab= và "Loại báo cáo".
import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Activity, AlertTriangle, BarChart2, Calendar, Camera, Download, FileSpreadsheet, MapPin, Printer, RefreshCw } from 'lucide-react';
import { listOf, useApi } from '@/lib/api';
import { DateRangeSelector, REPORT_TABS, ReportHeaderTabs, ReportSelect } from './components/ReportControls';
import { AiModulesCard, EventsByTypeCard, KpiRow, ProvincesCard, ReportSkeleton } from './components/ReportPanels';
import { exportReport } from './reportExport';

const TAB_IDS = REPORT_TABS.map((t) => t.id);
const TYPE_OPTIONS = [
  { value: 'events', label: 'Thống kê sự kiện' },
  { value: 'cameras', label: 'Hiệu suất camera' },
  { value: 'ai', label: 'Phân tích AI' },
  { value: 'provinces', label: 'So sánh tỉnh' },
];

/** Bố cục cột của lưới phân tích (Ee trong GeneralReport). */
function gridCols({ showEvents: e, showAi: a, showProvinces: p }) {
  if (e && a && p) return { events: 'lg:col-span-6', ai: 'lg:col-span-6', provinces: 'lg:col-span-12' };
  if (e && p) return { events: 'lg:col-span-5', ai: '', provinces: 'lg:col-span-7' };
  if (e && a) return { events: 'lg:col-span-6', ai: 'lg:col-span-6', provinces: '' };
  if (a && p) return { events: '', ai: 'lg:col-span-5', provinces: 'lg:col-span-7' };
  return { events: e ? 'lg:col-span-12' : '', ai: a ? 'lg:col-span-12' : '', provinces: p ? 'lg:col-span-12' : '' };
}

/** Phản hồi /dashboard/summary có thể là phong bì { data } hoặc đối tượng trực tiếp. */
function summaryOf(body) {
  if (!body || typeof body !== 'object') return {};
  if (body.cameras || body.events || body.provinceStats) return body;
  const d = body.data;
  return d && typeof d === 'object' && !Array.isArray(d) ? d : {};
}

const BTN = 'inline-flex items-center gap-1.5 h-9 px-3 rounded-xl bg-white dark:bg-ioc-panel border border-slate-200/90 dark:border-ioc-border text-xs font-semibold text-slate-600 dark:text-ioc-text hover:bg-slate-50 dark:hover:bg-ioc-panel2 shadow-2xs transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50';
const CHIP = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white dark:bg-ioc-panel border border-slate-200/80 dark:border-ioc-border text-xs font-semibold text-slate-600 dark:text-ioc-text tabular-nums';
const LABEL = 'text-xs font-semibold text-slate-600 dark:text-ioc-muted flex items-center gap-1.5';
const TOAST = { info: 'border-sky-200 text-sky-800 bg-sky-50', success: 'border-emerald-200 text-emerald-800 bg-emerald-50', error: 'border-rose-200 text-rose-800 bg-rose-50' };

export default function ReportsPage() {
  const [sp, setSp] = useSearchParams();
  const urlTab = sp.get('tab');
  const [tab, setTab] = useState(() => (TAB_IDS.includes(urlTab) ? urlTab : 'events'));
  useEffect(() => { if (urlTab && TAB_IDS.includes(urlTab)) setTab(urlTab); }, [urlTab]);
  const changeTab = (id) => {
    setTab(id);
    const next = new URLSearchParams(sp);
    next.set('tab', id);
    setSp(next, { replace: true });
  };

  const [timeMode, setTimeMode] = useState('week');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [province, setProvince] = useState('all');
  const [exporting, setExporting] = useState(false);
  const [toast, setToast] = useState(null);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  const sumQ = useApi('/dashboard/summary');
  const modQ = useApi('/ai-modules');
  const loading = sumQ.isFetching || modQ.isFetching;
  const refresh = () => { sumQ.refetch(); modQ.refetch(); };

  const sum = summaryOf(sumQ.data);
  const modules = listOf(modQ.data);
  const total = sum.cameras?.total || 0;
  const online = sum.cameras?.online || 0;
  const onlinePct = total > 0 ? Math.round((online / total) * 100) : 0;
  const events = sum.events?.total || 0;
  const critical = sum.events?.critical || 0;
  const criticalPct = events > 0 ? Math.min(100, Math.round((critical / events) * 100)) : 0;
  const provinces = useMemo(() => (Array.isArray(sum.provinceStats) ? sum.provinceStats : []), [sum.provinceStats]);
  const provRows = province === 'all' ? provinces : provinces.filter((p) => String(p.id) === String(province));
  const byType = useMemo(() => (sum.eventsByType || []), [sum.eventsByType]);
  const byTypeTotal = byType.reduce((s, x) => s + Number(x.count || 0), 0);

  const show = {
    showEvents: tab === 'events' || tab === 'cameras',
    showProvinces: tab === 'provinces' || tab === 'cameras' || tab === 'events',
    showAi: tab === 'ai' || tab === 'events',
  };
  const cols = gridCols(show);

  const doExport = async () => {
    setExporting(true);
    setToast({ type: 'info', text: 'Đang khởi tạo và xuất tệp báo cáo...' });
    try {
      await exportReport({ format: 'xlsx', timeMode, fromDate, toDate, reportType: tab, province, data: { total, online, events, critical, modules, provinces: provRows, byType } });
      setToast({ type: 'success', text: 'Xuất báo cáo XLSX thành công' });
    } catch {
      setToast({ type: 'error', text: 'Xuất báo cáo XLSX thất bại' });
    } finally {
      setExporting(false);
    }
  };

  const header = <ReportHeaderTabs value={tab} onChange={changeTab} />;

  if (loading && !sumQ.data && !modQ.data) return <>{header}<ReportSkeleton /></>;

  if (sumQ.isError && provinces.length === 0) {
    return (
      <>
        {header}
        <div className="w-full max-w-full min-w-0 flex flex-col gap-4">
          <div className="flex flex-col items-center justify-center min-h-[300px] gap-4 p-6 rounded-2xl bg-white dark:bg-ioc-panel border border-slate-200/90 dark:border-ioc-border shadow-xs text-center">
            <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-ioc-danger-bg text-rose-700 dark:text-rose-400 flex items-center justify-center"><AlertTriangle size={24} /></div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-slate-900 dark:text-ioc-text m-0">Không tải được báo cáo</h3>
              <p className="text-xs text-slate-500 dark:text-ioc-muted m-0">{sumQ.error?.message}</p>
            </div>
            <button type="button" onClick={refresh} className="inline-flex items-center gap-2 h-9 px-4 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold cursor-pointer transition-colors">
              <RefreshCw size={14} /><span>Thử lại</span>
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      {header}
      <div className="w-full max-w-full min-w-0 flex flex-col gap-4 font-sans text-slate-900 dark:text-ioc-text">
        <section data-testid="general-report-control-bar" className="rounded-2xl bg-white dark:bg-ioc-panel border border-slate-200/90 dark:border-ioc-border shadow-xs print:hidden">
          <div className="px-4 py-3 rounded-t-2xl bg-slate-50/70 dark:bg-ioc-panel2 border-b border-slate-200/80 dark:border-ioc-border flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={CHIP}><Camera size={13} className="text-sky-600 dark:text-ioc-accent" />{total.toLocaleString()} Camera</span>
              <span className={CHIP}><Activity size={13} className="text-indigo-500 dark:text-indigo-400" />{events.toLocaleString()} sự kiện</span>
              <span className={CHIP}><MapPin size={13} className="text-emerald-600 dark:text-emerald-400" />{provinces.length} tỉnh</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button type="button" className={BTN} onClick={refresh} disabled={loading} title="Làm mới">
                <RefreshCw size={14} className={loading ? 'animate-spin text-sky-600 dark:text-ioc-accent' : ''} />
                <span className="hidden sm:inline">Làm mới</span>
              </button>
              <button type="button" className={BTN} onClick={() => window.print()} title="In báo cáo">
                <Printer size={14} /><span className="hidden sm:inline">In báo cáo</span>
              </button>
              <button type="button" onClick={doExport} disabled={exporting} title="Xuất Excel (.xlsx)"
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 active:translate-y-px">
                {exporting ? <Download size={14} className="animate-bounce" /> : <FileSpreadsheet size={14} />}
                <span>{exporting ? 'Đang khởi tạo và xuất tệp báo cáo...' : 'Xuất báo cáo'}</span>
              </button>
            </div>
          </div>
          <div className="px-4 py-3 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-3 flex flex-col gap-1.5 min-w-0">
              <label className={LABEL}><BarChart2 size={13} className="text-sky-600 dark:text-ioc-accent shrink-0" /><span>Loại báo cáo</span></label>
              <ReportSelect ariaLabel="Loại báo cáo" value={tab} onChange={changeTab} options={TYPE_OPTIONS} />
            </div>
            <div className="md:col-span-6 flex flex-col gap-1.5 min-w-0">
              <label className={LABEL}><Calendar size={13} className="text-sky-600 dark:text-ioc-accent shrink-0" /><span>Khung thời gian</span></label>
              <DateRangeSelector value={timeMode} onChange={setTimeMode} startDate={fromDate} endDate={toDate} onStartDateChange={setFromDate} onEndDateChange={setToDate} />
            </div>
            <div className="md:col-span-3 flex flex-col gap-1.5 min-w-0">
              <label className={LABEL}><MapPin size={13} className="text-emerald-600 dark:text-emerald-400 shrink-0" /><span>Tỉnh</span></label>
              <ReportSelect ariaLabel="Tỉnh" value={province} onChange={setProvince}
                options={[{ value: 'all', label: 'Tất cả các tỉnh' }, ...provinces.map((p) => ({ value: p.id, label: p.name }))]} />
            </div>
          </div>
        </section>

        <KpiRow total={total} online={online} onlinePct={onlinePct} events={events} critical={critical} criticalPct={criticalPct} />

        <div data-testid="general-report-analytics-grid" className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {show.showEvents && <EventsByTypeCard className={cols.events} items={byType} total={byTypeTotal} aiEnabled />}
          {show.showAi && <AiModulesCard className={cols.ai} modules={modules} wide={tab === 'ai'} />}
          {show.showProvinces && <ProvincesCard className={cols.provinces} rows={provRows} />}
        </div>
      </div>
      {toast && (
        <div role="status" className={`fixed bottom-6 right-6 z-[200] max-w-sm px-4 py-3 rounded-xl border shadow-lg text-sm font-semibold ${TOAST[toast.type]}`}>
          {toast.text}
        </div>
      )}
    </>
  );
}
