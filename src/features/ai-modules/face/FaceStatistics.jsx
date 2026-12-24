import { useMemo } from 'react';
import { BarChart3, Users, ScanFace, CheckCircle2, AlertTriangle, UserRoundCheck, RefreshCw, PieChart as PieIcon } from 'lucide-react';
import { ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid, Cell } from 'recharts';
import { useApi } from '@/lib/api';
import { DonutChart } from '@/components/ui/DonutChart';
import { Panel, PanelTitle, Btn } from './ui';

const BAR_TOOLTIP = {
  contentStyle: { backgroundColor: 'rgba(15, 23, 42, 0.94)', border: '1px solid rgba(51, 65, 85, 0.85)', borderRadius: '10px', padding: '8px 12px' },
  itemStyle: { color: '#e2e8f0', fontSize: '12px', fontWeight: 500 },
  labelStyle: { color: '#ffffff', fontWeight: 700, fontSize: '12px', marginBottom: '4px' },
};

export default function FaceStatistics() {
  const statQ = useApi('/smart-face/statistics');
  const s = statQ.data ?? {};
  const t = s.today ?? {};

  const donutItems = useMemo(() => [
    { key: 'ontime', name: 'Đúng giờ', short: 'ĐÚNG GIỜ', value: t.ontime ?? 0, color: '#0f8540' },
    { key: 'late', name: 'Đi muộn', short: 'ĐI MUỘN', value: t.late ?? 0, color: '#f59e0b' },
    { key: 'early', name: 'Về sớm', short: 'VỀ SỚM', value: t.early ?? 0, color: '#0284c7' },
    { key: 'absent', name: 'Vắng mặt', short: 'VẮNG MẶT', value: t.absent ?? 0, color: '#ef4444' },
    { key: 'off', name: 'Ngoài giờ', short: 'NGOÀI GIỜ', value: t.off_hours ?? 0, color: '#94a3b8' },
  ].filter((x) => x.value > 0), [t]);

  const barData = useMemo(() => [
    { name: 'Đúng giờ', count: t.ontime ?? 0, color: '#0f8540' },
    { name: 'Đi muộn', count: t.late ?? 0, color: '#f59e0b' },
    { name: 'Về sớm', count: t.early ?? 0, color: '#0284c7' },
    { name: 'Vắng mặt', count: t.absent ?? 0, color: '#ef4444' },
  ], [t]);

  const kpis = [
    { label: 'Tổng nhân sự', value: s.total_employees ?? 0, icon: Users, border: 'border-l-blue-500', box: 'bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400', val: 'text-slate-900 dark:text-white' },
    { label: 'Đã đăng ký khuôn mặt', value: s.face_registered ?? 0, icon: ScanFace, border: 'border-l-indigo-500', box: 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400', val: 'text-slate-900 dark:text-white' },
    { label: 'Tỷ lệ đúng giờ', value: `${s.ontime_percent ?? 0}%`, icon: CheckCircle2, border: 'border-l-[#0f8540]', box: 'bg-emerald-50 dark:bg-emerald-900/30 text-[#0f8540] dark:text-emerald-400', val: 'text-[#0c7237] dark:text-emerald-400' },
    { label: 'Tỷ lệ đi muộn', value: `${s.late_percent ?? 0}%`, icon: AlertTriangle, border: 'border-l-amber-500', box: 'bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400', val: 'text-amber-600 dark:text-amber-400' },
    { label: 'Lượt điểm danh tháng', value: (s.attendance_count_this_month ?? 0).toLocaleString('vi-VN'), icon: BarChart3, border: 'border-l-sky-500', box: 'bg-sky-50 dark:bg-sky-900/30 text-[#0284c7] dark:text-sky-400', val: 'text-slate-900 dark:text-white' },
    { label: 'Khách hôm nay', value: s.visitors_today ?? 0, icon: UserRoundCheck, border: 'border-l-purple-500', box: 'bg-purple-50 dark:bg-purple-900/30 text-purple-600 dark:text-purple-400', val: 'text-slate-900 dark:text-white' },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {kpis.map((k) => (
          <div key={k.label} className={`flex items-center gap-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 border-l-4 ${k.border} bg-white dark:bg-slate-900 p-3.5 shadow-xs transition-all duration-200 hover:shadow-md hover:-translate-y-0.5`}>
            <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[0.625rem] ${k.box}`}><k.icon size={17} aria-hidden /></div>
            <div className="flex flex-col min-w-0">
              <div className={`text-lg font-bold font-mono tabular-nums leading-none truncate ${k.val}`}>{k.value}</div>
              <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mt-1 truncate">{k.label}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <Panel>
          <PanelTitle icon={BarChart3} title="Phân bổ chấm công hôm nay"
            actions={<Btn icon={RefreshCw} onClick={() => statQ.refetch()} loading={statQ.isFetching}>Làm mới</Btn>} />
          <div className="h-[250px] w-full pt-1">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }} barSize={36}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148, 163, 184, 0.2)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 11, fontWeight: 500 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: '#64748b', fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip isAnimationActive={false} {...BAR_TOOLTIP} cursor={{ fill: 'rgba(148, 163, 184, 0.1)' }} />
                <Bar dataKey="count" name="Số lượt" radius={[6, 6, 0, 0]} isAnimationActive={false}>
                  {barData.map((d) => <Cell key={d.name} fill={d.color} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel>
          <PanelTitle icon={PieIcon} title="Tỷ trọng trạng thái hôm nay" />
          <div className="flex-1 flex items-center justify-center min-h-[250px] py-2">
            <DonutChart items={donutItems} formatValue={(v) => `${v} lượt`} size={148} layout="row" />
          </div>
        </Panel>
      </div>
    </div>
  );
}
