// Trang dịch vụ AI /ai-modules/:code (bản gốc: AIModuleDetail).
// FACE và PLATE do màn riêng tự vẽ tab; các module còn lại vẽ tab theo ?tab= như bản gốc.
import { lazy, Suspense, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { History, PieChart, BarChart3, Settings, SearchX, Loader2 } from 'lucide-react';
import { useApi, unwrap } from '@/lib/api';
import { Panel, EmptyBlock, LoadingBlock, ErrorBlock } from './components/kit';

const FacePage = lazy(() => import('./face/FacePage'));
const PlatePage = lazy(() => import('./plate/PlatePage'));
const ZoneHistory = lazy(() => import('./zone/ZoneHistory'));
const FireSmokeHistory = lazy(() => import('./fire/FireSmokeHistory'));
const PPEHistory = lazy(() => import('./ppe/PPEHistory'));
const FootfallHistory = lazy(() => import('./footfall/FootfallHistory'));
const FootfallStatistics = lazy(() => import('./footfall/FootfallStatistics'));
const AnomalyHistory = lazy(() => import('./anomaly/AnomalyHistory'));
const SttAnalysis = lazy(() => import('./speech/SpeechToTextAnalysis'));
const SttHistory = lazy(() => import('./speech/SpeechToTextHistory'));
const SttManagement = lazy(() => import('./speech/SpeechToTextManagement'));

/** Nhóm phát hiện hành vi dùng chung màn lịch sử bất thường. */
export const ANOMALY_CODES = ['CROWD_DETECTION', 'INTRUSION_DETECTION', 'FALL_DETECTION', 'FIGHT_DETECTION', 'SMOKING_DETECTION', 'WEAPON_DETECTION',
  'DANGER_ZONE_HAND_INTRUSION', 'SIDEWALK_ENCROACHMENT', 'LITTERING_DETECTION', 'WATER_LEVEL_DETECTION', 'SUICIDE_ATTEMPT'];

/** Tab theo module (aiModuleTabs của bản gốc; tab "Thống kê" chỉ hiện cho FOOTFALL). */
function tabsFor(code) {
  if (ANOMALY_CODES.includes(code)) return [{ id: 'history', label: 'Lịch sử nhận diện', icon: History, el: <AnomalyHistory moduleCode={code} /> }];
  switch (code) {
    case 'ZONE': return [{ id: 'history', label: 'Lịch sử nhận diện', icon: History, el: <ZoneHistory moduleCode="ZONE" /> }];
    case 'FIRE': return [{ id: 'alerts', label: 'Lịch sử cảnh báo', icon: History, el: <FireSmokeHistory moduleCode="FIRE" /> }];
    case 'PPE': return [{ id: 'ppe_history', label: 'Lịch sử nhận diện', icon: History, el: <PPEHistory moduleCode="PPE" /> }];
    case 'FOOTFALL': return [
      { id: 'footfall_history', label: 'Lịch sử đếm người', icon: History, el: <FootfallHistory /> },
      { id: 'statistics', label: 'Thống kê', icon: PieChart, el: <FootfallStatistics /> },
    ];
    case 'SPEECH_TO_TEXT': return [
      { id: 'stt_analysis', label: 'Phân tích hội thoại', icon: BarChart3, el: <SttAnalysis /> },
      { id: 'stt_history', label: 'Lịch sử', icon: History, el: <SttHistory /> },
      { id: 'stt_management', label: 'Quản lý', icon: Settings, el: <SttManagement /> },
    ];
    default: return [];
  }
}
/** Tên tab cũ/ngắn trong đường dẫn đã ghi (vd. ?tab=history, ?tab=manage). */
const TAB_ALIAS = { SPEECH_TO_TEXT: { history: 'stt_history', manage: 'stt_management', management: 'stt_management', analysis: 'stt_analysis', stt_overview: 'stt_analysis' }, FOOTFALL: { history: 'footfall_history' }, PPE: { history: 'ppe_history' }, FIRE: { history: 'alerts' } };

const Fallback = () => <div className="flex items-center justify-center p-8"><Loader2 className="animate-spin text-brand" size={28} /></div>;

/** Nhóm tab dạng viên (bản gốc đặt trên thanh đầu trang). */
function ModuleTabs({ tabs, value, onChange }) {
  return (
    <nav role="tablist" className="mb-4 inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-slate-700/80 dark:bg-slate-800/80">
      {tabs.map((t) => {
        const on = t.id === value;
        return (
          <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => onChange(t.id)}
            className={clsx('flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-1.5 text-sm transition-all',
              on ? 'border-brand bg-sky-50 font-semibold text-sky-700 dark:text-sky-400 shadow-sm dark:bg-sky-500/10' : 'border-transparent font-medium text-slate-500 hover:bg-slate-200/50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700/50 dark:hover:text-slate-100')}>
            <t.icon size={15} className={on ? 'text-sky-700 dark:text-sky-400' : 'text-slate-500 dark:text-slate-400'} />{t.label}
          </button>
        );
      })}
    </nav>
  );
}

export default function AIModulePage() {
  const { code: raw = '' } = useParams();
  const code = decodeURIComponent(raw).trim().toLowerCase();
  const q = useApi(code ? `/ai-modules/by-code/${encodeURIComponent(code)}` : null, undefined, { retry: false });
  const mod = unwrap(q.data);
  const valid = mod && typeof mod === 'object' && !Array.isArray(mod) && mod.code;
  const CODE = valid ? String(mod.code).toUpperCase() : code.toUpperCase();
  const [sp, setSp] = useSearchParams();

  const custom = CODE === 'FACE' || CODE === 'FACE_V2' || CODE === 'PLATE';
  const tabs = valid && !custom ? tabsFor(CODE) : [];
  const raw_tab = sp.get('tab');
  const wanted = TAB_ALIAS[CODE]?.[raw_tab] ?? raw_tab;
  const active = tabs.find((t) => t.id === wanted) ?? tabs[0];

  // Đồng bộ ?tab= về tab hợp lệ như bản gốc.
  useEffect(() => {
    if (!active || raw_tab === active.id) return;
    setSp((prev) => { const n = new URLSearchParams(prev); n.set('tab', active.id); return n; }, { replace: true });
  }, [active, raw_tab, setSp]);

  if (q.isLoading) return <LoadingBlock label="Đang tải..." />;
  if (q.error && q.error.status !== 404) return <Panel><ErrorBlock message={q.error.message} onRetry={() => q.refetch()} /></Panel>;
  if (!valid) {
    return (
      <Panel className="min-h-[50vh] items-center justify-center">
        <EmptyBlock icon={SearchX} title="Không tìm thấy module" description={`Module ${code.toUpperCase()} không tồn tại hoặc hệ thống chưa kích hoạt nghiệp vụ này.`} />
      </Panel>
    );
  }
  if (CODE === 'FACE' || CODE === 'FACE_V2') return <Suspense fallback={<Fallback />}><FacePage module={mod} /></Suspense>;
  if (CODE === 'PLATE') return <Suspense fallback={<Fallback />}><PlatePage module={mod} /></Suspense>;
  if (!tabs.length) {
    return (
      <Panel className="min-h-[50vh] items-center justify-center">
        <EmptyBlock icon={SearchX} title={mod.name || CODE} description="Dịch vụ AI này chưa có màn hình trong bản React." />
      </Panel>
    );
  }
  return (
    <div className="flex w-full min-w-0 flex-col">
      <h1 className="sr-only">{mod.name}</h1>
      {tabs.length > 1 && <ModuleTabs tabs={tabs} value={active.id} onChange={(id) => setSp((prev) => { const n = new URLSearchParams(prev); n.set('tab', id); return n; }, { replace: true })} />}
      <Suspense fallback={<Fallback />}><div key={`${CODE}-${active.id}`}>{active.el}</div></Suspense>
    </div>
  );
}
