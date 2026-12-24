// Hành trình phương tiện (bản gốc: JourneyMapModal). Bản mirror không có bản đồ nền: hiển thị dòng thời gian các trạm ghi nhận.
import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { Car, Maximize2, Minimize2, X, Search, ListOrdered, Map as MapIcon, RotateCw, CheckCircle2, Camera, Navigation, Clock, Loader, AlertCircle, MapPin } from 'lucide-react';
import { useApi, unwrap } from '@/lib/api';
import { EmptyBlock } from '../components/kit';
import { RangeTabs, useTimeRange, dDate, dTime } from '../components/history';
import { DirectionBadge } from './ui';
import { cameraOf } from './plateUtils';

export default function JourneyMapModal({ plateNumber, fromTime, toTime, onClose }) {
  const [full, setFull] = useState(false);
  const [view, setView] = useState('timeline');
  const [input, setInput] = useState(plateNumber || '');
  const [plate, setPlate] = useState(plateNumber || '');
  const tr = useTimeRange(fromTime || toTime ? 'custom' : 'today');
  useEffect(() => { if (fromTime || toTime) tr.setRange({ from: String(fromTime || '').slice(0, 16), to: String(toTime || '').slice(0, 16) }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const h = (e) => e.key === 'Escape' && onClose?.();
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [onClose]);

  const q = useApi(plate.trim() ? '/ai-services/PLATE/trajectory' : null, { plate_number: plate.trim(), from: tr.api.from, to: tr.api.to });
  const data = unwrap(q.data) || {};
  const points = useMemo(() => {
    const arr = Array.isArray(data.waypoints) ? data.waypoints : Array.isArray(data) ? data : Array.isArray(data.items) ? data.items : [];
    return arr.slice().sort((a, b) => new Date(a.event_time || a.time || 0) - new Date(b.event_time || b.time || 0));
  }, [data]);
  const cams = [...new Set(points.map((p) => cameraOf(p)))];
  const first = points[0]; const last = points[points.length - 1];
  const mins = first && last ? Math.round((new Date(last.event_time || last.time) - new Date(first.event_time || first.time)) / 60000) : 0;

  const ICON_BTN = 'cursor-pointer rounded-xl border border-transparent p-1.5 text-ink-soft transition-colors hover:border-line hover:bg-slate-50 hover:text-ink dark:hover:bg-slate-800';
  return createPortal(
    <div className={clsx('fixed inset-0 z-[1000] flex items-center justify-center bg-black/80 backdrop-blur-md', full ? 'p-0' : 'p-2 sm:p-4 md:p-6')} onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div role="dialog" aria-modal="true" aria-label="Hành trình phương tiện"
        className={clsx('flex flex-col overflow-hidden border border-line bg-white text-ink shadow-2xl dark:bg-bg-card', full ? 'h-full w-full rounded-none border-none' : 'h-[95vh] w-full max-w-[96vw] rounded-2xl')}>
        <div className="flex shrink-0 items-center justify-between border-b border-line p-3.5 px-5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/15 text-blue-600 shadow-sm dark:text-blue-400"><Car size={20} /></div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="m-0 text-base font-bold sm:text-lg">Hành trình phương tiện</h2>
              <span className="rounded-lg border border-blue-500/20 bg-blue-500/15 px-2.5 py-0.5 font-mono text-sm font-bold text-blue-600 shadow-sm dark:text-blue-400">{plate || '—'}</span>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button type="button" className={ICON_BTN} onClick={() => setFull((f) => !f)} title={full ? 'Thu nhỏ' : 'Toàn màn hình'} aria-label={full ? 'Exit Fullscreen' : 'Fullscreen'}>{full ? <Minimize2 size={18} /> : <Maximize2 size={18} />}</button>
            <button type="button" className={ICON_BTN} onClick={onClose} aria-label="Đóng"><X size={20} /></button>
          </div>
        </div>
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-b border-line bg-slate-50/50 p-3 px-5 text-xs dark:bg-slate-900/30">
          <form onSubmit={(e) => { e.preventDefault(); setPlate(input.trim()); }} className="flex items-center gap-1.5">
            <div className="relative flex items-center">
              <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
              <input type="text" value={input} onChange={(e) => setInput(e.target.value.toUpperCase())} placeholder="Nhập biển số xe..."
                className={clsx('w-36 rounded-lg border border-line bg-white py-1.5 pl-8 text-xs font-bold text-ink focus:outline-none focus:ring-1 focus:ring-blue-500 dark:bg-bg-card sm:w-44', input ? 'pr-8' : 'pr-2.5')} />
              {input && <button type="button" onClick={() => { setInput(''); setPlate(''); }} title="Xóa" aria-label="Xóa tìm kiếm" className="absolute right-2 top-1/2 z-10 -translate-y-1/2 cursor-pointer p-1 text-slate-400 transition-colors hover:text-slate-600"><X size={13} /></button>}
            </div>
          </form>
          <RangeTabs tr={tr} />
          <div className="flex items-center gap-2">
            <div className="flex items-center rounded-lg border border-line bg-slate-100/70 p-0.5 dark:bg-slate-800/70">
              {[['timeline', 'Dòng thời gian', ListOrdered], ['map', 'Bản đồ lộ trình', MapIcon]].map(([id, l, I]) => (
                <button key={id} type="button" onClick={() => setView(id)} title={l}
                  className={clsx('flex cursor-pointer items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-all', view === id ? 'bg-blue-600 text-white shadow-sm' : 'text-ink-soft hover:text-ink')}><I size={13} /><span>{l}</span></button>
              ))}
            </div>
            <button type="button" onClick={() => q.refetch()} title="Làm mới" aria-label="Làm mới" className="cursor-pointer rounded-lg border border-line bg-white p-1.5 text-ink-soft transition-colors hover:bg-slate-50 hover:text-ink dark:bg-bg-card"><RotateCw size={14} className={q.isFetching ? 'animate-spin text-blue-500' : ''} /></button>
          </div>
        </div>
        {!q.isLoading && !q.error && points.length > 0 && (
          <div className="grid shrink-0 grid-cols-2 gap-3 border-b border-line bg-slate-50/30 p-3 px-5 text-xs sm:grid-cols-3 lg:grid-cols-6">
            <Kpi label="Biển số"><Car size={14} className="shrink-0 text-blue-500" /><span className="font-mono text-sm font-bold">{plate}</span></Kpi>
            <Kpi label="Số lượt ghi nhận"><CheckCircle2 size={14} className="shrink-0 text-emerald-500" /><span className="text-sm font-bold text-blue-600 dark:text-blue-400">{points.length} lượt</span></Kpi>
            <Kpi label="Điểm kiểm soát"><Camera size={14} className="shrink-0 text-purple-500" /><span className="truncate font-semibold">{cams.length} vị trí{cams.length === 1 && ` (${cams[0]})`}</span></Kpi>
            <Kpi label="Lộ trình: Đi ➔ Đến"><Navigation size={13} className="shrink-0 text-blue-500" /><span className="truncate font-bold text-blue-600 dark:text-blue-400">{cams.length ? `${cameraOf(first)} ➔ ${cameraOf(last)}` : '—'}</span></Kpi>
            <Kpi label="Đầu ➔ Cuối"><span className="truncate font-mono text-[11px]">{first ? `${dTime(first.event_time || first.time)} ${dDate(first.event_time || first.time)}` : '—'}</span></Kpi>
            <Kpi label="Thời gian lưu trú"><Clock size={14} className="shrink-0 text-amber-500" /><span className="font-bold text-amber-600 dark:text-amber-400">{mins >= 60 ? `${Math.floor(mins / 60)} giờ ${mins % 60} phút` : `${mins} phút`}</span></Kpi>
          </div>
        )}
        {q.isLoading && plate ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 text-ink-soft"><Loader className="animate-spin text-blue-500" size={36} /><p className="text-sm font-medium">Đang tải hành trình...</p></div>
        ) : q.error ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center text-rose-500"><AlertCircle size={40} className="opacity-80" /><p className="text-sm font-medium">{q.error.message}</p></div>
        ) : points.length === 0 ? (
          <div className="flex flex-1 items-center justify-center p-8"><EmptyBlock icon={MapPin} title="Không có sự kiện nào trong khoảng thời gian đã chọn." description="Thử nới rộng khoảng thời gian hoặc tìm kiếm biển số khác." /></div>
        ) : (
          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            <div className="mx-5 mt-3 flex shrink-0 items-center gap-2 rounded-xl border border-amber-500/25 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300">
              <AlertCircle size={16} className="shrink-0 text-amber-500" />
              <span>Các camera ghi nhận hành trình này chưa được cấu hình tọa độ GPS. Đang hiển thị toàn diện chế độ Dòng thời gian chi tiết. (Có thể cấu hình tọa độ trong trang Thiết bị để xem Bản đồ lộ trình).</span>
            </div>
            <ol className="m-0 flex-1 list-none overflow-y-auto p-5">
              {points.map((p, i) => (
                <li key={p.id ?? i} className="relative flex gap-3 pb-4 pl-1">
                  <div className="flex flex-col items-center">
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-600 text-xs font-bold text-white">{i + 1}</span>
                    {i < points.length - 1 && <span className="mt-1 w-px flex-1 bg-slate-200 dark:bg-slate-700" />}
                  </div>
                  <div className="flex min-w-0 flex-1 items-center justify-between gap-3 rounded-xl border border-line bg-slate-50/70 p-3 text-xs dark:bg-slate-900/40">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 font-semibold"><Camera size={13} className="text-slate-400" />{cameraOf(p)}</div>
                      <div className="mt-0.5 font-mono text-[11px] text-ink-soft">{dTime(p.event_time || p.time)} {dDate(p.event_time || p.time)}</div>
                    </div>
                    <DirectionBadge value={p.direction} />
                  </div>
                </li>
              ))}
            </ol>
          </div>
        )}
      </div>
    </div>, document.body);
}

const Kpi = ({ label, children }) => (
  <div className="flex flex-col gap-0.5">
    <span className="text-[11px] text-ink-soft">{label}</span>
    <div className="flex min-w-0 items-center gap-1.5 text-ink">{children}</div>
  </div>
);
