import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Brain, Building2, Calendar, Camera, Check, ChevronDown, Clock, MapPin, RefreshCw, Wifi, WifiOff, X } from 'lucide-react';
import { useSnackbar } from '@/components/ui/Snackbar';
import { useCameras } from '@/features/dashboard/CameraStatus';
import { EXAM_MODULES, findSector } from '@/features/dashboard/sectors';
import { setModule, useDemoState } from '@/features/dashboard/demoState';
import { prefixSectorPath } from '@/features/dashboard/sectorChoice';
import { CentersProvider, MODULE_LOOK, STATUS, buildCenters, countCenters, countStatus, groupRegions, useCenters } from './centers';
import { CardShell } from './CardShell';
import { SystemHealth } from './SystemHealth';
import { CentersMap } from './CentersMap';
import { CamerasModal, CenterRules, CentersModal } from './StatusModals';
import { examAreaIdFor, examSiteIdFor } from '@/mocks/examMock';
import './exam.css';

const AI_KEY = 'vms_exam_centers_show_ai_card_demo';
const two = (n) => String(n).padStart(2, '0');
const DAYS = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

/** Đóng khi bấm ra ngoài hoặc nhấn Esc. */
function useDismiss(open, close) {
  const ref = useRef(null); const fn = useRef(close); fn.current = close;
  useEffect(() => {
    if (!open) return undefined;
    const h = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target)) fn.current(); };
    document.addEventListener('mousedown', h); document.addEventListener('keydown', h);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', h); };
  }, [open]);
  return ref;
}

/** Bộ lọc hai cấp: cả khu vực, hoặc một trung tâm trong khu vực. */
function CenterSelect() {
  const { centers, regions, region, selected, onSelect, onRegion, onClear } = useCenters();
  const [open, setOpen] = useState(false); const ref = useDismiss(open, () => setOpen(false));
  const all = `Tất cả khu vực (${centers.length})`; const text = (c) => `${c.name} (${c.n.active}/${c.n.total} cam)`; const rText = (r) => `${r.name} (${r.centers.length} trung tâm)`;
  const cur = region ? `${region.name} (${region.centers.length})` : selected ? text(selected) : all; const value = region ? `site:${region.id}` : selected?.id ?? ''; const label = 'Chọn khu vực hoặc trung tâm sát hạch để lọc thống kê camera';
  const item = (key, t, pick, level = '') => {
    const on = value === key;
    const tone = on ? 'bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold' : `hover:bg-slate-100 dark:hover:bg-slate-800 ${level === 'sub' ? 'text-slate-700 dark:text-slate-200 font-medium' : 'text-slate-800 dark:text-slate-100 font-semibold'}`;
    return (
      <button key={key || 'all'} type="button" role="option" aria-selected={on} data-value={key} title={t} onClick={() => { pick(); setOpen(false); }} className={`flex items-center gap-1.5 w-full py-1.5 pr-3 rounded-lg text-left text-xs whitespace-nowrap transition-colors cursor-pointer ${level === 'sub' ? 'pl-5' : 'pl-2'} ${tone}`}>
        <span className="inline-flex items-center justify-center w-3.5 h-3.5 shrink-0" aria-hidden>{on && <Check size={13} className="text-blue-600 dark:text-blue-400" />}</span><span>{level === 'sub' && <span aria-hidden>↳ </span>}{t}</span>
      </button>
    );
  };
  return (
      <div ref={ref} className="exam-head-select relative flex items-center min-w-0">
        <button type="button" data-testid="exam-centers-selector" aria-label={`${label}: ${cur}`} aria-haspopup="listbox" aria-expanded={open} title={cur} onClick={() => setOpen((o) => !o)} className={`inline-flex items-center gap-2 h-11 pl-3 w-full ${value ? 'pr-16' : 'pr-2.5'} rounded-[0.75rem] border bg-slate-50 dark:bg-slate-800/90 text-sm font-semibold text-slate-800 dark:text-slate-100 transition-colors cursor-pointer shadow-2xs ${open ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-200/90 dark:border-slate-700 hover:border-blue-300 dark:hover:border-blue-600'}`}>
          <MapPin size={16} className="text-blue-600 dark:text-blue-400 shrink-0" aria-hidden /><span className="flex-1 min-w-0 truncate text-left">{cur}</span><ChevronDown size={15} className={`shrink-0 ${value ? 'absolute right-2.5' : ''} transition-transform duration-150 ${open ? 'rotate-180 text-blue-600 dark:text-blue-400' : 'text-slate-400 dark:text-slate-500'}`} aria-hidden />
        </button>
        {value && <button type="button" onClick={onClear} title="Bỏ lọc, xem tất cả" aria-label="Bỏ lọc, xem tất cả" className="absolute right-8 grid size-7 place-items-center rounded-lg text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 dark:hover:bg-slate-700 dark:hover:text-white transition-colors cursor-pointer"><X size={15} aria-hidden /></button>}
        {open && (
          <div className="absolute left-0 top-full z-40 mt-1.5 w-[300px] max-w-[85vw] rounded-[0.75rem] bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl dark:shadow-black/60 overflow-hidden">
            <div role="listbox" aria-label={label} className="custom-dropdown-scrollbar max-h-72 overflow-auto p-1.5">
              <div className="min-w-full w-max flex flex-col gap-0.5">
                {item('', all, onClear)}
                {regions.map((r) => (
                  <div key={r.id} role="group" aria-label={r.name} className="mt-1 pt-1 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-0.5">
                    <div role="presentation" className="px-2.5 pt-1 pb-0.5 text-nano font-bold uppercase !tracking-wider text-slate-400 dark:text-slate-500 whitespace-nowrap select-none">{r.name}</div>
                    {item(`site:${r.id}`, rText(r), () => onRegion(r.id))}
                    {r.centers.map((c) => item(c.id, text(c), () => onSelect(c.id), 'sub'))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
  );
}

function HeaderClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  return (
    <div data-testid="dashboard-header-clock" aria-label="Thời gian hệ thống hiện tại" className="inline-flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2.5 min-h-11 sm:h-11 px-3 sm:px-3.5 py-1.5 sm:py-0 rounded-[0.75rem] bg-slate-50/95 dark:bg-slate-800/85 border border-slate-200/90 dark:border-slate-700/80 shadow-2xs shrink-0">
      <div className="inline-flex items-center gap-2">
        <span className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-950/70 border border-blue-200/70 dark:border-blue-800/60 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden><Clock size={15} strokeWidth={2.2} /></span>
        <span className="inline-flex items-baseline font-mono tabular-nums tracking-tight leading-none"><span className="text-base font-bold text-slate-900 dark:text-white">{two(now.getHours())}:{two(now.getMinutes())}</span><span className="text-sm font-semibold text-blue-600 dark:text-blue-400">:{two(now.getSeconds())}</span></span>
      </div>
      <span className="hidden sm:block w-px h-5 bg-slate-200 dark:bg-slate-700/90 shrink-0" aria-hidden />
      <div className="inline-flex items-center gap-1.5 min-w-0 leading-none"><Calendar size={14} className="hidden sm:block text-slate-400 dark:text-slate-500 shrink-0" aria-hidden /><span className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 leading-none whitespace-nowrap">{`${DAYS[now.getDay()]}, ${two(now.getDate())} tháng ${two(now.getMonth() + 1)}, ${now.getFullYear()}`}</span></div>
    </div>
  );
}

const TONE = {
  blue: ['border-l-blue-500', 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400', 'text-blue-600 dark:text-blue-400'],
  emerald: ['border-l-[#0f8540]', 'bg-emerald-50 dark:bg-emerald-900/30 text-emerald-600 dark:text-emerald-400', 'text-emerald-600 dark:text-emerald-400'],
  rose: ['border-l-rose-500', 'bg-rose-50 dark:bg-rose-900/30 text-rose-600 dark:text-rose-400', ''],
  amber: ['border-l-amber-500', 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400', ''],
};
function Kpi({ id, label, value, sub, pulse, tone, icon: Icon, onOpen, hint, parts }) {
  const [border, box, text] = TONE[tone];
  return (
    <div data-testid={`kpi-card-${id}`} className={`relative flex items-center gap-3 p-3 sm:p-3.5 bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 border-l-4 ${border} rounded-2xl shadow-xs transition-all duration-200 cursor-pointer hover:shadow-md hover:-translate-y-0.5`}>
      <button type="button" onClick={() => onOpen('all')} aria-label={hint} title={hint} className="absolute inset-0 cursor-pointer rounded-2xl" />
      <div className={`w-10 h-10 flex items-center justify-center rounded-[0.75rem] shrink-0 ${box}`}><Icon size={18} aria-hidden /></div>
      <div className="flex flex-col min-w-0 flex-1">
        <span className="text-xl font-bold text-slate-900 dark:text-white tracking-tight font-mono tabular-nums leading-none">{value}</span>
        <span className="text-micro text-slate-600 dark:text-slate-300 font-semibold mt-1 truncate">{label}</span>
        {sub && <span className={`text-nano font-medium truncate mt-0.5 flex items-center gap-1 ${text}`}>{pulse && <span className="w-1.5 h-1.5 rounded-full animate-pulse bg-[#0f8540]" aria-hidden />}{sub}</span>}
        {parts && (
          <div className="relative mt-1 flex w-fit flex-wrap gap-x-2.5 gap-y-0.5 text-nano font-medium text-slate-500 dark:text-slate-400">
            {parts.map(([k, v]) => <button key={k} type="button" onClick={() => onOpen(k)} className="inline-flex items-center gap-1 min-w-0 rounded px-1 -mx-1 py-0.5 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"><span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS[k].dot}`} aria-hidden /><span>{STATUS[k].label}:</span><span className="font-mono font-bold text-slate-700 dark:text-slate-200">{v}</span></button>)}
          </div>
        )}
      </div>
    </div>
  );
}

function AiCard({ onToggle }) {
  const { modules } = useCenters(); const nav = useNavigate();
  return (
    <CardShell title="Hệ thống AI" icon={Brain} iconClass="text-purple-600 dark:text-purple-400" minHeight="" actions={<span className="text-[0.625rem] font-bold px-2.5 py-0.5 rounded-full bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-400 border border-purple-200/60 dark:border-purple-800 shrink-0">{modules.filter((m) => m.on).length} Đang chạy</span>}>
      {/* Gọn: tự chia cột (thẻ ≥190px), đủ rộng thì cả 5 module một hàng; trạng thái thể hiện bằng công tắc (thẻ tạm dừng mờ đi) */}
      <div className="flex-1 min-h-0" data-testid="ai-modules">
        <div className="grid grid-cols-[repeat(auto-fit,minmax(190px,1fr))] gap-2.5">
          {modules.map(({ code, name, desc, to, on }) => {
            const [Icon, color] = MODULE_LOOK[code];
            return (
              <div key={code} className={`flex flex-col gap-1.5 p-2.5 pb-3 border rounded-[0.75rem] cursor-pointer transition-all duration-200 relative overflow-hidden group ${on ? 'bg-slate-50/70 dark:bg-slate-800/60 hover:bg-slate-50 dark:hover:bg-slate-800 border-slate-200/80 dark:border-slate-700/80 hover:border-blue-300 dark:hover:border-blue-500 shadow-2xs' : 'bg-slate-100/50 dark:bg-slate-900/50 border-slate-200/50 dark:border-slate-800/50 opacity-60 hover:opacity-85'}`}>
                <button type="button" onClick={() => nav(to)} aria-label={`Mở ${name}`} className="absolute inset-0 cursor-pointer rounded-[0.75rem]" />
                <div className="flex items-center gap-2 min-w-0">
                  <div className="w-8 h-8 flex items-center justify-center rounded-[0.625rem] shrink-0" style={{ backgroundColor: `${color}15`, color }}><Icon size={16} aria-hidden /></div>
                  <span className="flex-1 min-w-0 text-xs font-bold text-slate-800 dark:text-slate-100 leading-tight line-clamp-2 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">{name}</span>
                  <button type="button" role="switch" aria-checked={on} aria-label={name} title={on ? 'Đang chạy · bấm để tạm dừng' : 'Tạm dừng · bấm để kích hoạt'} onClick={() => onToggle(code, !on)} className={`relative w-8 h-4 rounded-full p-0.5 transition-colors cursor-pointer shrink-0 ${on ? 'bg-[#0f8540]' : 'bg-slate-300 dark:bg-slate-700'}`}><span className={`block w-3 h-3 bg-white rounded-full transition-transform ${on ? 'translate-x-4' : 'translate-x-0'}`} /></button>
                </div>
                <span className="text-[0.6875rem] text-slate-500 dark:text-slate-400 line-clamp-2 leading-snug">{desc}</span>
                <div className="absolute bottom-0 left-0 right-0 h-[2.5px] transition-all duration-200 opacity-60 group-hover:opacity-100" style={{ backgroundColor: color }} aria-hidden />
              </div>
            );
          })}
        </div>
      </div>
    </CardShell>
  );
}

/** Dashboard Trung tâm sát hạch lái xe — trang riêng của lĩnh vực `sat-hach`, độc lập để custom riêng. */
export default function ExamDashboard({ sector: sectorProp }) {
  const sector = sectorProp || findSector('sat-hach');
  const nav = useNavigate(); const state = useDemoState(); const only = useMemo(() => [sector], [sector]);
  const cams = useCameras(state, only); const mods = state[sector.id].mods;
  // Lọc theo cả khu vực hoặc theo một trung tâm, không chọn đồng thời
  const [filter, setFilter] = useState({ region: null, center: null });
  const [showAi, setShowAi] = useState(() => localStorage.getItem(AI_KEY) === 'true');
  const [modal, setModal] = useState(null);
  const [spin, setSpin] = useState(false);
  const [toast, snackbar] = useSnackbar();
  const centers = useMemo(() => buildCenters(sector.places, cams, sector.regions), [sector, cams]);
  const regions = useMemo(() => groupRegions(sector.regions, centers), [sector, centers]);
  const modules = useMemo(() => EXAM_MODULES.map(([code, name, desc, to]) => ({ code, name, desc, to: prefixSectorPath('sat-hach', to), on: !!mods[code] })), [mods]);
  const selected = centers.find((c) => c.id === filter.center) ?? null;
  const region = regions.find((r) => r.id === filter.region) ?? null;
  const scoped = useMemo(() => (selected ? [selected] : region ? region.centers : centers), [selected, region, centers]);
  const n = useMemo(() => countStatus(scoped.flatMap((c) => c.cams)), [scoped]);
  // Chọn một trung tâm chỉ lọc số camera; thẻ trung tâm vẫn là số toàn hệ thống. Chọn khu vực thì lọc cả hai.
  const sum = countCenters(selected ? centers : scoped);
  const ctx = useMemo(() => ({
    centers, regions, region, scoped, selected, n, modules, scopeName: selected?.name ?? region?.name ?? null,
    onSelect: (id) => setFilter({ region: null, center: id }), onRegion: (id) => setFilter({ region: id, center: null }), onClear: () => setFilter({ region: null, center: null }),
  }), [centers, regions, region, scoped, selected, n, modules]);

  const toggleAi = () => { const v = !showAi; localStorage.setItem(AI_KEY, String(v)); setShowAi(v); toast(v ? 'Đã bật hiển thị card Hệ thống AI' : 'Đã ẩn card Hệ thống AI'); };
  const toggleModule = (code, on) => { setModule(sector.id, code, on); toast(on ? 'Đã kích hoạt mô-đun AI' : 'Đã tạm dừng mô-đun AI'); };
  const refresh = () => { setSpin(true); setTimeout(() => setSpin(false), 700); };
  const openCenters = (status) => setModal({ kind: 'centers', status });
  const monitoring = (c) => {
    if (c?.id) return nav(`/sat-hach/monitoring?site=${examSiteIdFor(c.region)}&area=${examAreaIdFor(c.id)}`);
    if (selected) return nav(`/sat-hach/monitoring?site=${examSiteIdFor(selected.region)}&area=${examAreaIdFor(selected.id)}`);
    if (region) return nav(`/sat-hach/monitoring?site=${examSiteIdFor(region.id)}`);
    return nav('/sat-hach/monitoring');
  };
  return (
    <CentersProvider value={ctx}>
      <div data-testid="exam-dashboard" className="flex w-full min-w-0 flex-auto flex-col gap-3 text-slate-900 dark:text-slate-100 box-border min-h-full font-sans">
        <div className="exam-head-box">
          <header className="exam-head bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl shadow-xs">
            <CenterSelect />
            <div className="exam-head-tools">
              <CenterRules down />
              <button type="button" role="switch" aria-checked={showAi} aria-label="Bật hoặc tắt card Hệ thống AI" data-testid="exam-centers-ai-card-toggle" title={showAi ? 'Tắt card Hệ thống AI' : 'Bật lại card Hệ thống AI'} onClick={toggleAi} className={`inline-flex items-center gap-2.5 h-11 px-3.5 rounded-[0.75rem] border text-sm font-semibold transition-all cursor-pointer shadow-2xs shrink-0 ${showAi ? 'bg-purple-50 dark:bg-purple-950/50 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300 hover:bg-purple-100 dark:hover:bg-purple-950/70' : 'bg-slate-50 dark:bg-slate-800/80 border-slate-200/90 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-600'}`}>
                <Brain size={16} className={showAi ? 'text-purple-600 dark:text-purple-400' : 'text-slate-400 dark:text-slate-500'} aria-hidden /><span>Hệ thống AI</span>
                <span className={`relative inline-flex h-5 w-9 items-center rounded-full p-0.5 transition-colors ${showAi ? 'bg-purple-600 dark:bg-purple-500' : 'bg-slate-300 dark:bg-slate-600'}`}><span className={`block h-4 w-4 rounded-full bg-white shadow-xs transition-transform ${showAi ? 'translate-x-4' : 'translate-x-0'}`} /></span>
              </button>
            </div>
            <div className="exam-head-time">
              <HeaderClock />
              <button type="button" onClick={refresh} title="Làm mới" aria-label="Làm mới" className="inline-flex items-center justify-center h-11 w-11 rounded-[0.75rem] bg-slate-50 dark:bg-slate-800 border border-slate-200/90 dark:border-slate-700/80 text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:border-blue-300 dark:hover:border-blue-500 hover:bg-white dark:hover:bg-slate-800 active:scale-95 transition-all cursor-pointer shadow-2xs shrink-0"><RefreshCw size={16} className={spin ? 'animate-spin text-blue-600 dark:text-blue-400' : ''} aria-hidden /></button>
            </div>
          </header>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Kpi id="cameras.total" tone="blue" icon={Camera} value={n.total} label="Tổng Camera" sub={`Tại ${scoped.length} trung tâm`} hint="Mở Giám sát trực tiếp" onOpen={monitoring} />
          <Kpi id="cameras.online" tone="emerald" icon={Wifi} value={n.active} label="Camera Hoạt Động" sub="Đang truyền hình ảnh" pulse hint="Xem camera đang hoạt động" onOpen={monitoring} />
          <Kpi id="cameras.disconnected" tone="rose" icon={WifiOff} value={n.disconnected} label="Camera Mất Kết Nối" hint="Xem danh sách camera mất kết nối và đang tắt theo trung tâm" parts={[['disconnected', n.disconnected], ['off', n.off]]} onOpen={(k) => setModal({ kind: 'cameras', status: k === 'off' ? 'off' : 'disconnected' })} />
          <Kpi id="sites.total" tone="amber" icon={Building2} value={sum.total} label="Trung tâm sát hạch đang quản lý" hint="Xem danh sách trạng thái các trung tâm sát hạch" parts={[['active', sum.active], ['resting', sum.resting], ['disconnected', sum.disconnected]]} onOpen={openCenters} />
        </div>
        <div className="dash-map-health-grid grid grid-cols-1 gap-3 lg:grow"><div className="min-w-0"><CentersMap /></div><div className="min-w-0"><SystemHealth showAi={showAi} /></div></div>
        {showAi && <AiCard onToggle={toggleModule} />}
      </div>
      {modal?.kind === 'centers' && <CentersModal initial={modal.status} onClose={() => setModal(null)} onOpen={monitoring} />}
      {modal?.kind === 'cameras' && <CamerasModal initial={modal.status} onClose={() => setModal(null)} />}
      {snackbar}
    </CentersProvider>
  );
}
