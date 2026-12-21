import clsx from 'clsx';
import { LayoutTemplate, RefreshCw, Printer, FileSpreadsheet, FileText, FileDown, Clock, CalendarDays, RotateCcw, Search, MapPin, Layers, AlertCircle, CheckCircle2 } from 'lucide-react';
import { DOMAINS, TIME_MODES } from '../reportUtils';

const BTN = 'inline-flex h-9 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-200/90 bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800';
const SEG = 'inline-flex h-9 items-center gap-1.5 whitespace-nowrap px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 dark:text-slate-200 dark:hover:bg-slate-800';
const SELECT = 'h-9 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100';
const LABEL = 'flex items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-slate-300';

/** Thanh điều khiển: lĩnh vực, mẫu, làm mới, in, xuất; chế độ thời gian; tìm kiếm + bộ lọc. */
export default function ControlBar({ domains, domain, onDomain, timeMode, onTimeMode, from, to, setFrom, setTo, filters, setFilter, areaOptions, zoneOptions,
  activeCount, onReset, templateName, periodLabel, loading, onRefresh, onTemplates, exporting, onExport }) {
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm print:hidden dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col justify-between gap-3 border-b border-slate-200/80 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-800/40 xl:flex-row xl:items-center">
        <div aria-label="Lĩnh vực" className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/80 bg-slate-100/90 p-1 dark:border-slate-700 dark:bg-slate-800">
          {DOMAINS.filter((d) => domains.includes(d.id)).map((d) => (
            <button key={d.id} type="button" aria-pressed={domain === d.id} onClick={() => onDomain(d.id)}
              className={clsx('inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 text-xs font-semibold transition-all',
                domain === d.id ? 'bg-sky-600 text-white shadow-sm hover:opacity-90' : 'bg-transparent text-slate-600 hover:bg-white/90 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-700')}>
              <d.icon size={14} className="shrink-0" /><span>{d.label}</span>
            </button>
          ))}
        </div>
        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button type="button" onClick={onTemplates} className={BTN} title="Chọn mẫu báo cáo"><LayoutTemplate size={14} className="shrink-0 text-sky-600" /><span>Mẫu báo cáo</span></button>
          <button type="button" onClick={onRefresh} disabled={loading} className={BTN} title="Làm mới dữ liệu"><RefreshCw size={14} className={loading ? 'animate-spin text-sky-600' : ''} /><span className="hidden sm:inline">Làm mới dữ liệu</span></button>
          <button type="button" onClick={() => window.print()} className={BTN} title="In báo cáo"><Printer size={14} /><span className="hidden sm:inline">In báo cáo</span></button>
          <span className="hidden h-5 w-px bg-slate-200 dark:bg-slate-700 sm:block" aria-hidden />
          <div className="inline-flex items-center divide-x divide-slate-200/80 overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-sm dark:divide-slate-700 dark:border-slate-700 dark:bg-slate-900">
            <button type="button" onClick={() => onExport('xlsx')} disabled={!!exporting} className={SEG} title="Xuất Excel (CSV)"><FileSpreadsheet size={14} className="shrink-0 text-emerald-600" /><span>{exporting === 'xlsx' ? '...' : 'Excel'}</span></button>
            <button type="button" onClick={() => onExport('docx')} disabled={!!exporting} className={SEG} title="Xuất Word (.docx)"><FileText size={14} className="shrink-0 text-sky-600" /><span>Word</span></button>
            <button type="button" onClick={() => onExport('pdf')} disabled={!!exporting} className={SEG} title="Xuất PDF (.pdf)"><FileDown size={14} className="shrink-0 text-rose-600" /><span>PDF</span></button>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-slate-800">
        <div className="flex min-w-0 flex-wrap items-center gap-2.5">
          <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-slate-500"><Clock size={14} className="text-sky-600" />Chế độ thời gian:</span>
          <div className="inline-flex items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/90 p-1 dark:border-slate-700 dark:bg-slate-800">
            {TIME_MODES.map((m) => (
              <button key={m.id} type="button" onClick={() => onTimeMode(m.id)}
                className={clsx('h-7 rounded-lg px-3 text-xs font-semibold transition-all', timeMode === m.id ? 'bg-sky-600 text-white shadow-sm' : 'text-slate-600 hover:bg-white dark:text-slate-300 dark:hover:bg-slate-700')}>{m.label}</button>
            ))}
          </div>
          {timeMode === 'custom' && (
            <div className="flex items-center gap-1.5">
              <input type="date" aria-label="Từ ngày" value={from} onChange={(e) => setFrom(e.target.value)} className={clsx(SELECT, 'h-8 w-auto text-xs')} />
              <span className="text-slate-400">–</span>
              <input type="date" aria-label="Đến ngày" value={to} onChange={(e) => setTo(e.target.value)} className={clsx(SELECT, 'h-8 w-auto text-xs')} />
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(templateName || periodLabel) && (
            <div className="hidden max-w-md items-center gap-2 rounded-lg border border-slate-200/70 bg-slate-50 px-3 py-1.5 text-xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 md:inline-flex">
              <CalendarDays size={13} className="shrink-0 text-sky-600" />
              {periodLabel && <span className="font-semibold tabular-nums text-slate-700 dark:text-slate-200">{periodLabel}</span>}
              {templateName && <><span className="text-slate-300">•</span><span className="truncate">{templateName}</span></>}
            </div>
          )}
          {activeCount > 0 && (
            <button type="button" onClick={onReset} className="inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border border-blue-200 bg-blue-50/70 px-3 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100">
              <RotateCcw size={13} /><span>Đặt lại</span><span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-blue-600 px-1 text-[10px] font-bold tabular-nums text-white">{activeCount}</span>
            </button>
          )}
        </div>
      </div>
      <div className="grid grid-cols-1 items-end gap-3 px-4 py-3 sm:grid-cols-2 lg:grid-cols-12">
        <label className="flex flex-col gap-1.5 lg:col-span-4"><span className={LABEL}><Search size={13} className="shrink-0 text-sky-600" />Tìm kiếm</span>
          <input value={filters.search} onChange={(e) => setFilter('search', e.target.value)} placeholder="Tìm theo mã, khu vực, tên sự kiện..." className={SELECT} /></label>
        <label className="flex flex-col gap-1.5 lg:col-span-2"><span className={LABEL}><MapPin size={13} className="shrink-0 text-indigo-500" />Khu vực</span>
          <select value={filters.area} onChange={(e) => setFilter('area', e.target.value)} className={SELECT}>{areaOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label className="flex flex-col gap-1.5 lg:col-span-2"><span className={LABEL}><Layers size={13} className="shrink-0 text-teal-500" />Phân khu</span>
          <select value={filters.zone} onChange={(e) => setFilter('zone', e.target.value)} className={SELECT}>{zoneOptions.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</select></label>
        <label className="flex flex-col gap-1.5 lg:col-span-2"><span className={LABEL}><AlertCircle size={13} className="shrink-0 text-amber-500" />Mức độ nghiêm trọng</span>
          <select value={filters.severity} onChange={(e) => setFilter('severity', e.target.value)} className={SELECT}>
            {[['', 'Tất cả'], ['critical', 'Khẩn cấp'], ['high', 'Mức cao'], ['medium', 'Mức trung bình'], ['low', 'Mức thấp']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></label>
        <label className="flex flex-col gap-1.5 lg:col-span-2"><span className={LABEL}><CheckCircle2 size={13} className="shrink-0 text-emerald-600" />Trạng thái xử lý</span>
          <select value={filters.status} onChange={(e) => setFilter('status', e.target.value)} className={SELECT}>
            {[['', 'Tất cả'], ['new', 'Chờ xử lý'], ['in_progress', 'Đang xử lý'], ['resolved', 'Đã hoàn tất'], ['dismissed', 'Đã đóng']].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select></label>
      </div>
    </section>
  );
}
