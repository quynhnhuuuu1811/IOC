// Các khối nội dung của trang Báo cáo (/report): đồng nhất style Dashboard (KPI border-l-4 không thanh progress thừa,
// biểu đồ donut trực quan cho Sự kiện theo loại AI, thẻ Hiệu suất mô-đun AI và bảng So sánh khu vực/tỉnh gọn gàng).
import { useMemo } from 'react';
import { Activity, AlertTriangle, BarChart2, Camera, Car, CheckCircle2, Cpu, Flame, ShieldAlert, Users } from 'lucide-react';
import { DonutChart } from '@/components/ui/DonutChart';

const MODULE_ICON = { FACE: Users, FACE_V2: Users, PPE_FACE: Users, PLATE: Car, FIRE: Flame, ZONE: ShieldAlert, INTRUSION: ShieldAlert, CROWD: Users, BEHAVIOR: Activity };
const MODULE_COLOR = { FACE: '#8b5cf6', FACE_V2: '#8b5cf6', PPE_FACE: '#0f766e', PLATE: '#0284c7', FIRE: '#ef4444', ZONE: '#0f8540', INTRUSION: '#0f8540', CROWD: '#f59e0b', BEHAVIOR: '#06b6d4' };

const CARD = 'rounded-2xl bg-white dark:bg-ioc-panel border border-slate-200/80 dark:border-ioc-border shadow-xs';
const COUNT_PILL = 'px-2 py-0.5 rounded-full bg-slate-100 dark:bg-ioc-panel2 border border-slate-200/80 dark:border-ioc-border text-xs font-mono font-bold text-slate-600 dark:text-ioc-muted tabular-nums';
const MICRO = 'text-[11px] leading-4 tracking-[.01em]';

function Skel({ className }) {
  return <div className={`animate-pulse bg-slate-200/70 dark:bg-ioc-panel2 ${className}`} />;
}

/** Khung chờ. */
export function ReportSkeleton() {
  const card = `p-4 ${CARD}`;
  return (
    <div className="w-full max-w-full min-w-0 flex flex-col gap-3">
      <div className={`${card} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">{[0, 1, 2].map((i) => <Skel key={i} className="h-7 w-24 rounded-lg" />)}</div>
          <div className="flex items-center gap-2"><Skel className="h-9 w-24 rounded-xl" /><Skel className="h-9 w-28 rounded-xl" /></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-ioc-border">
          {[0, 1, 2].map((i) => <Skel key={i} className="h-10 w-full rounded-xl" />)}
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`${card} flex items-center gap-3`}>
            <Skel className="w-10 h-10 rounded-xl shrink-0" />
            <div className="flex-1 space-y-2"><Skel className="h-6 w-16 rounded" /><Skel className="h-3.5 w-28 rounded" /></div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3">
        <div className={`lg:col-span-6 ${card}`}><Skel className="h-56 w-full rounded-xl" /></div>
        <div className={`lg:col-span-6 ${card}`}><Skel className="h-56 w-full rounded-xl" /></div>
      </div>
    </div>
  );
}

const KPI_TONES = {
  blue: ['border-l-blue-500', 'bg-blue-50 dark:bg-ioc-accent-bg text-blue-600 dark:text-ioc-accent', 'text-slate-900 dark:text-ioc-text'],
  emerald: ['border-l-[#0f8540]', 'bg-emerald-50 dark:bg-ioc-ok-bg text-[#0f8540] dark:text-emerald-400', 'text-[#0c7237] dark:text-emerald-400'],
  indigo: ['border-l-indigo-500', 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400', 'text-slate-900 dark:text-ioc-text'],
  rose: ['border-l-rose-500', 'bg-rose-50 dark:bg-ioc-danger-bg text-rose-600 dark:text-rose-400', 'text-rose-600 dark:text-rose-400'],
};

function Kpi({ tone, label, sub, icon: Icon, value, pulse }) {
  const [border, box, valCls] = KPI_TONES[tone] || KPI_TONES.blue;
  return (
    <div className={`flex items-center gap-3 p-3.5 bg-white dark:bg-ioc-panel border border-slate-200/80 dark:border-ioc-border border-l-4 ${border} rounded-2xl shadow-xs transition-all duration-200 hover:shadow-md hover:-translate-y-0.5`}>
      <div className={`w-10 h-10 flex items-center justify-center rounded-[0.75rem] shrink-0 ${box}`}>
        <Icon size={18} aria-hidden />
      </div>
      <div className="flex flex-col min-w-0 flex-1">
        <span className={`text-xl font-bold tracking-tight font-mono tabular-nums leading-none ${valCls}`}>
          {value.toLocaleString('vi-VN')}
        </span>
        <span className="text-xs font-semibold text-slate-600 dark:text-slate-300 mt-1 truncate">{label}</span>
        {sub && (
          <span className="text-[11px] font-medium text-slate-500 dark:text-ioc-muted mt-0.5 flex items-center gap-1.5 truncate">
            {pulse && <span className="w-1.5 h-1.5 rounded-full bg-[#0f8540] animate-pulse shrink-0" aria-hidden />}
            <span className="truncate">{sub}</span>
          </span>
        )}
      </div>
    </div>
  );
}

export function KpiRow({ total, online, onlinePct, events, critical, criticalPct }) {
  const offline = Math.max(0, total - online);
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
      <Kpi tone="blue" label="Tổng số camera" sub={`${offline} camera ngoại tuyến`} icon={Camera} value={total} />
      <Kpi tone="emerald" label="Camera trực tuyến" sub={`${onlinePct}% đang hoạt động`} pulse={online > 0} icon={CheckCircle2} value={online} />
      <Kpi tone="indigo" label="Sự kiện hôm nay" sub="Tổng hợp từ các mô-đun AI" icon={Activity} value={events} />
      <Kpi tone="rose" label="Cảnh báo quan trọng" sub={events > 0 ? `Chiếm ${criticalPct}% tổng sự kiện` : 'Không có cảnh báo cao'} icon={AlertTriangle} value={critical} />
    </div>
  );
}

function PanelHead({ icon: Icon, iconCls, title, right }) {
  return (
    <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-slate-100 dark:border-ioc-border">
      <h3 className="text-xs font-bold m-0 text-slate-800 dark:text-ioc-text flex items-center gap-2">
        <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${iconCls}`}><Icon size={15} /></span>
        <span>{title}</span>
      </h3>
      {right}
    </div>
  );
}

function Empty({ icon: Icon, text }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400 dark:text-ioc-dim gap-2">
      <div className="w-10 h-10 rounded-xl bg-slate-100 dark:bg-ioc-panel2 flex items-center justify-center"><Icon size={18} /></div>
      <p className="m-0 text-xs font-medium">{text}</p>
    </div>
  );
}

const SHORT_MOD = { FACE: 'KHUÔN MẶT', PLATE: 'PHƯƠNG TIỆN', ZONE: 'VÙNG CẤM', FIRE: 'CHÁY KHÓI' };

export function EventsByTypeCard({ className, items, total, aiEnabled }) {
  const chartItems = useMemo(() => items.map((s) => ({
    key: s.code || s.name,
    name: s.name,
    short: SHORT_MOD[s.code] || s.code,
    value: Number(s.count || 0),
    color: MODULE_COLOR[s.code] || '#64748b',
    icon: MODULE_ICON[s.code] || Activity,
  })), [items]);

  return (
    <section className={`${className} ${CARD} overflow-hidden flex flex-col`}>
      <PanelHead icon={Activity} iconCls="bg-sky-50 dark:bg-ioc-accent-bg text-sky-600 dark:text-ioc-accent"
        title={aiEnabled ? 'Sự kiện theo loại AI' : 'Sự kiện theo loại'}
        right={total > 0 && <span className={COUNT_PILL}>{total.toLocaleString('vi-VN')} sự kiện</span>} />
      <div className="p-4 flex-1 flex flex-col justify-center">
        {items.length > 0 ? (
          <DonutChart items={chartItems} formatValue={(v) => `${v} vụ`} size={148} layout="row" />
        ) : (
          <Empty icon={Activity} text="Không có sự kiện nào hôm nay" />
        )}
      </div>
    </section>
  );
}

export function AiModulesCard({ className, modules, wide }) {
  return (
    <section className={`${className} ${CARD} overflow-hidden flex flex-col`}>
      <PanelHead icon={Cpu} iconCls="bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400" title="Hiệu suất mô-đun AI"
        right={<span className={COUNT_PILL}>{modules.length} mô-đun</span>} />
      <div className="p-4 flex-1">
        {modules.length > 0 ? (
          <div className={`grid grid-cols-1 ${wide ? 'sm:grid-cols-2 lg:grid-cols-4' : 'sm:grid-cols-2'} gap-2.5`}>
            {modules.map((s) => {
              const color = MODULE_COLOR[s.code] || '#64748b';
              const Icon = MODULE_ICON[s.code] || Activity;
              const cov = s.total_cameras > 0 ? ((s.enabled_cameras / s.total_cameras) * 100).toFixed(0) : 0;
              const conf = s.avg_confidence ? (parseFloat(s.avg_confidence) * 100).toFixed(1) : 'N/A';
              return (
                <div key={s.id} className="flex items-center gap-3 p-3 bg-slate-50/70 dark:bg-ioc-panel2 border border-slate-200/70 dark:border-ioc-border rounded-xl hover:border-slate-300 dark:hover:border-slate-700 transition-colors">
                  <div className="w-9 h-9 flex items-center justify-center rounded-lg shrink-0" style={{ backgroundColor: `${color}15`, color }}>
                    <Icon size={17} aria-hidden />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-ioc-text truncate">{s.name}</span>
                    <span className={`${MICRO} text-slate-500 dark:text-ioc-muted font-mono tabular-nums truncate`}>{cov}% độ phủ · {conf}% tin cậy</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-amber-50 dark:bg-ioc-warn-bg border border-amber-200/70 dark:border-amber-800/60 text-amber-700 dark:text-amber-400 text-xs font-mono font-bold tabular-nums shrink-0">
                    {s.events_today || 0}
                  </span>
                </div>
              );
            })}
          </div>
        ) : (
          <Empty icon={Cpu} text="Không có mô-đun AI" />
        )}
      </div>
    </section>
  );
}

export function ProvincesCard({ className, rows }) {
  return (
    <div className={`${CARD} overflow-hidden flex flex-col flex-1 min-w-0 ${className}`}>
      <PanelHead icon={BarChart2} iconCls="bg-emerald-50 dark:bg-ioc-ok-bg text-emerald-600 dark:text-emerald-400" title="So sánh theo khu vực / tỉnh"
        right={<span className={COUNT_PILL}>{rows.length} khu vực</span>} />
      {rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs min-w-[600px]">
            <thead>
              <tr className={`bg-slate-50/90 dark:bg-ioc-panel2 border-b border-slate-200/80 dark:border-ioc-border ${MICRO} uppercase tracking-wider text-slate-600 dark:text-ioc-muted font-semibold`}>
                <th className="px-4 py-3 text-left">Khu vực / Tỉnh</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Tổng camera</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Trực tuyến</th>
                <th className="px-4 py-3 text-center whitespace-nowrap">Tỷ lệ hoạt động</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Sự kiện hôm nay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-ioc-border">
              {rows.map((s) => {
                const totalCams = s.camera_count ?? s.cameras ?? 0;
                const onlineCams = s.online_cameras ?? s.online ?? 0;
                const evToday = s.events_today ?? s.events ?? 0;
                const up = totalCams > 0 ? Math.round((onlineCams / totalCams) * 100) : 0;
                const dot = up >= 90 ? 'bg-[#0f8540]' : up >= 70 ? 'bg-amber-500' : 'bg-rose-500';
                const pill = up >= 90
                  ? 'bg-emerald-50 text-[#0c7237] border-emerald-200/80 dark:bg-ioc-ok-bg dark:text-emerald-300 dark:border-emerald-800/60'
                  : up >= 70
                    ? 'bg-amber-50 text-amber-700 border-amber-200/80 dark:bg-ioc-warn-bg dark:text-amber-300 dark:border-amber-800/60'
                    : 'bg-rose-50 text-rose-700 border-rose-200/80 dark:bg-ioc-danger-bg dark:text-rose-300 dark:border-rose-800/60';
                return (
                  <tr key={s.id} className="hover:bg-slate-50/90 dark:hover:bg-ioc-panel2 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-ioc-text">{s.name}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums text-slate-700 dark:text-ioc-muted">{totalCams}</td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums font-semibold text-[#0c7237] dark:text-emerald-400">{onlineCams}</td>
                    <td className="px-4 py-3 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full border ${MICRO} font-mono font-bold tabular-nums ${pill}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${dot}`} aria-hidden />
                        <span>{up}%</span>
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-mono tabular-nums">
                      <span className={evToday > 0 ? 'font-bold text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-ioc-dim'}>{evToday}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty icon={BarChart2} text="Không có dữ liệu khu vực" />
      )}
    </div>
  );
}
