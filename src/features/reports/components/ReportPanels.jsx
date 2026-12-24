// Các khối nội dung của GeneralReport bản gốc: thẻ KPI, Sự kiện theo loại AI, Hiệu suất mô-đun AI, So sánh tỉnh.
import { Activity, AlertTriangle, BarChart2, Camera, Car, CheckCircle2, Cpu, Flame, ShieldAlert, Users } from 'lucide-react';

const MODULE_ICON = { FACE: Users, FACE_V2: Users, PPE_FACE: Users, PLATE: Car, FIRE: Flame, INTRUSION: ShieldAlert, CROWD: Users, BEHAVIOR: Activity };
const MODULE_COLOR = { FACE: '#8b5cf6', FACE_V2: '#8b5cf6', PPE_FACE: '#0f766e', PLATE: '#3b82f6', FIRE: '#ef4444', INTRUSION: '#0f8540', CROWD: '#f59e0b', BEHAVIOR: '#06b6d4' };

const CARD = 'rounded-2xl bg-white dark:bg-ioc-panel border border-slate-200/90 dark:border-ioc-border shadow-xs';
const COUNT_PILL = 'px-2 py-0.5 rounded-md bg-slate-100 dark:bg-ioc-panel2 text-xs font-semibold text-slate-600 dark:text-ioc-muted tabular-nums';
const MICRO = 'text-[11px] leading-4 tracking-[.01em]';

function Skel({ className }) {
  return <div className={`animate-pulse bg-slate-200/70 dark:bg-ioc-panel2 ${className}`} />;
}

/** Khung chờ (Ge trong GeneralReport). */
export function ReportSkeleton() {
  const card = `p-4 ${CARD}`;
  return (
    <div className="w-full max-w-full min-w-0 flex flex-col gap-4">
      <div className={`${card} space-y-3`}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">{[0, 1, 2].map((i) => <Skel key={i} className="h-7 w-24 rounded-lg" />)}</div>
          <div className="flex items-center gap-2"><Skel className="h-9 w-24 rounded-xl" /><Skel className="h-9 w-28 rounded-xl" /></div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-slate-100 dark:border-ioc-border">
          {[0, 1, 2].map((i) => <Skel key={i} className="h-10 w-full rounded-xl" />)}
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={`${card} space-y-3`}>
            <div className="flex items-center justify-between"><Skel className="h-3.5 w-28 rounded" /><Skel className="w-9 h-9 rounded-xl" /></div>
            <Skel className="h-8 w-20 rounded" />
            <Skel className="h-1.5 w-full rounded-full" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        <div className={`lg:col-span-6 ${card}`}><Skel className="h-56 w-full rounded-xl" /></div>
        <div className={`lg:col-span-6 ${card}`}><Skel className="h-56 w-full rounded-xl" /></div>
      </div>
    </div>
  );
}

function Kpi({ label, bar, iconCls, icon: Icon, value, valueCls = 'text-slate-900 dark:text-ioc-text', suffix, pct }) {
  return (
    <div className={`relative overflow-hidden p-4 ${CARD} flex flex-col justify-between gap-3`}>
      <div className={`absolute top-0 left-0 right-0 h-0.5 ${bar} opacity-80`} aria-hidden="true" />
      <div className="flex items-start justify-between gap-2">
        <span className="text-xs font-semibold text-slate-600 dark:text-ioc-muted">{label}</span>
        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${iconCls}`}><Icon size={17} /></div>
      </div>
      <div className="flex flex-col gap-2">
        <div className="flex items-baseline gap-2">
          <span className={`text-2xl font-extrabold tabular-nums leading-none ${valueCls}`}>{value.toLocaleString()}</span>
          {suffix != null && <span className="text-xs font-semibold text-slate-500 dark:text-ioc-muted tabular-nums">({suffix}%)</span>}
        </div>
        <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-ioc-panel2 overflow-hidden">
          <div className={`h-full rounded-full ${bar} transition-all duration-300`} style={{ width: `${pct}%` }} />
        </div>
      </div>
    </div>
  );
}

export function KpiRow({ total, online, onlinePct, events, critical, criticalPct }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
      <Kpi label="Tổng số camera" bar="bg-sky-500" icon={Camera} iconCls="bg-sky-50 dark:bg-ioc-accent-bg text-sky-600 dark:text-ioc-accent" value={total} pct={total > 0 ? 100 : 0} />
      <Kpi label="Trực tuyến" bar="bg-emerald-500" icon={CheckCircle2} iconCls="bg-emerald-50 dark:bg-ioc-ok-bg text-emerald-600 dark:text-emerald-400"
        value={online} valueCls="text-emerald-600 dark:text-emerald-400" suffix={onlinePct} pct={onlinePct} />
      <Kpi label="Sự kiện hôm nay" bar="bg-indigo-500" icon={Activity} iconCls="bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400" value={events} pct={events > 0 ? 100 : 0} />
      <Kpi label="Cảnh báo quan trọng" bar="bg-rose-500" icon={AlertTriangle} iconCls="bg-rose-50 dark:bg-ioc-danger-bg text-rose-600 dark:text-rose-400"
        value={critical} valueCls="text-rose-600 dark:text-rose-400" suffix={events > 0 ? criticalPct : null} pct={criticalPct} />
    </div>
  );
}

function PanelHead({ icon: Icon, iconCls, title, right }) {
  return (
    <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-100 dark:border-ioc-border">
      <h3 className="text-sm font-bold m-0 text-slate-800 dark:text-ioc-text flex items-center gap-2">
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

export function EventsByTypeCard({ className, items, total, aiEnabled }) {
  return (
    <section className={`${className} ${CARD} overflow-hidden flex flex-col`}>
      <PanelHead icon={Activity} iconCls="bg-sky-50 dark:bg-ioc-accent-bg text-sky-600 dark:text-ioc-accent"
        title={aiEnabled ? 'Sự kiện theo loại AI' : 'Sự kiện theo loại'}
        right={total > 0 && <span className={COUNT_PILL}>{total.toLocaleString()}</span>} />
      <div className="p-4 flex-1">
        {items.length > 0 ? (
          <div className="flex flex-col gap-3">
            {items.map((s, i) => {
              const color = MODULE_COLOR[s.code] || '#64748b';
              const Icon = MODULE_ICON[s.code] || Activity;
              const pct = total > 0 ? ((Number(s.count || 0) / total) * 100).toFixed(1) : '0.0';
              return (
                <div key={s.code || i} className="p-2.5 rounded-xl bg-slate-50/80 dark:bg-ioc-panel2 border border-slate-200/60 dark:border-ioc-border flex items-center gap-3">
                  <div className="w-8 h-8 flex items-center justify-center bg-white dark:bg-ioc-panel rounded-lg border border-slate-200/70 dark:border-ioc-border shrink-0" style={{ color }}><Icon size={16} /></div>
                  <div className="flex-1 min-w-0 flex flex-col gap-1">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-800 dark:text-ioc-text truncate">{s.name}</span>
                      <span className="tabular-nums font-bold text-slate-900 dark:text-ioc-text shrink-0">
                        {s.count} <span className="font-medium text-slate-500 dark:text-ioc-muted">({pct}%)</span>
                      </span>
                    </div>
                    <div className="w-full h-1.5 bg-slate-200/80 dark:bg-ioc-bg rounded-full overflow-hidden">
                      <div className="h-full rounded-full transition-all duration-300" style={{ width: `${Math.min(100, Math.max(2, Number(pct)))}%`, backgroundColor: color }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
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
        right={<span className={COUNT_PILL}>{modules.length}</span>} />
      <div className="p-4 flex-1">
        {modules.length > 0 ? (
          <div className={`grid grid-cols-1 ${wide ? 'md:grid-cols-2 xl:grid-cols-3' : 'sm:grid-cols-2'} gap-2.5`}>
            {modules.map((s) => {
              const color = MODULE_COLOR[s.code] || '#64748b';
              const Icon = MODULE_ICON[s.code] || Activity;
              const cov = s.total_cameras > 0 ? ((s.enabled_cameras / s.total_cameras) * 100).toFixed(0) : 0;
              const conf = s.avg_confidence ? (parseFloat(s.avg_confidence) * 100).toFixed(1) : 'N/A';
              return (
                <div key={s.id} className="flex items-center gap-3 p-3 bg-slate-50/80 dark:bg-ioc-panel2 border border-slate-200/60 dark:border-ioc-border rounded-xl">
                  <div className="w-9 h-9 flex items-center justify-center bg-white dark:bg-ioc-panel rounded-lg border border-slate-200/70 dark:border-ioc-border shrink-0" style={{ color }}><Icon size={17} /></div>
                  <div className="flex-1 min-w-0 flex flex-col gap-0.5">
                    <span className="text-xs font-bold text-slate-800 dark:text-ioc-text truncate">{s.name}</span>
                    <span className={`${MICRO} text-slate-500 dark:text-ioc-muted tabular-nums truncate`}>{cov}% độ phủ • {conf}% độ tin cậy</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-md bg-amber-50 dark:bg-ioc-warn-bg text-amber-700 dark:text-amber-400 text-xs font-bold tabular-nums shrink-0">{s.events_today || 0}</span>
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
    <div className={`bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border rounded-xl shadow-xs overflow-hidden flex flex-col flex-1 min-w-0 transition-all duration-150 ${className} rounded-2xl border-slate-200/90`}>
      <PanelHead icon={BarChart2} iconCls="bg-emerald-50 dark:bg-ioc-ok-bg text-emerald-600 dark:text-emerald-400" title="So sánh tỉnh"
        right={<span className={COUNT_PILL}>{rows.length} tỉnh</span>} />
      {rows.length > 0 ? (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-xs min-w-[600px]">
            <thead>
              <tr className={`bg-slate-50/90 dark:bg-ioc-panel2 border-b border-slate-200/80 dark:border-ioc-border ${MICRO} uppercase tracking-wider text-slate-600 dark:text-ioc-muted font-semibold`}>
                <th className="px-4 py-3 text-left">Tỉnh</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Camera</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Trực tuyến</th>
                <th className="px-4 py-3 text-left whitespace-nowrap">Thời gian hoạt động</th>
                <th className="px-4 py-3 text-right whitespace-nowrap">Sự kiện hôm nay</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-ioc-border">
              {rows.map((s) => {
                const up = s.camera_count > 0 ? Math.round((s.online_cameras / s.camera_count) * 100) : 0;
                const bar = up >= 90 ? 'bg-emerald-500' : up >= 70 ? 'bg-amber-500' : 'bg-rose-500';
                const pill = up >= 90 ? 'bg-emerald-50 text-emerald-700 dark:bg-ioc-ok-bg dark:text-emerald-400'
                  : up >= 70 ? 'bg-amber-50 text-amber-700 dark:bg-ioc-warn-bg dark:text-amber-400' : 'bg-rose-50 text-rose-700 dark:bg-ioc-danger-bg dark:text-rose-400';
                return (
                  <tr key={s.id} className="hover:bg-slate-50/90 dark:hover:bg-ioc-panel2 transition-colors">
                    <td className="px-4 py-3 font-semibold text-slate-900 dark:text-ioc-text">{s.name}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700 dark:text-ioc-muted">{s.camera_count}</td>
                    <td className="px-4 py-3 text-right tabular-nums text-slate-700 dark:text-ioc-muted">{s.online_cameras}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5 max-w-[180px]">
                        <div className="flex-1 h-1.5 rounded-full bg-slate-100 dark:bg-ioc-panel2 overflow-hidden"><div className={`h-full rounded-full ${bar}`} style={{ width: `${up}%` }} /></div>
                        <span className={`px-2 py-0.5 rounded-md ${MICRO} font-bold tabular-nums shrink-0 ${pill}`}>{up}%</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums">
                      <span className={s.events_today > 0 ? 'font-bold text-amber-600 dark:text-amber-400' : 'text-slate-500 dark:text-ioc-dim'}>{s.events_today}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty icon={BarChart2} text="Không có dữ liệu tỉnh" />
      )}
    </div>
  );
}
