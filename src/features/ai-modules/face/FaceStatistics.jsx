import { useMemo } from 'react';
import { BarChart3, Users, ScanFace, CheckCircle2, AlertTriangle, UserRoundCheck, RefreshCw } from 'lucide-react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import { useApi } from '@/lib/api';
import { Panel, PanelTitle, Btn } from './ui';

const COLORS = ['#10b981', '#f59e0b', '#14b8a6', '#f43f5e', '#64748b'];

export default function FaceStatistics() {
  const statQ = useApi('/smart-face/statistics');
  const s = statQ.data ?? {};
  const t = s.today ?? {};

  const pieData = useMemo(() => [
    { name: 'Đúng giờ', value: t.ontime ?? 0 },
    { name: 'Đi muộn', value: t.late ?? 0 },
    { name: 'Về sớm', value: t.early ?? 0 },
    { name: 'Vắng mặt', value: t.absent ?? 0 },
    { name: 'Ngoài giờ', value: t.off_hours ?? 0 },
  ].filter((x) => x.value > 0), [t]);

  const barData = useMemo(() => [
    { name: 'Đúng giờ', count: t.ontime ?? 0 },
    { name: 'Đi muộn', count: t.late ?? 0 },
    { name: 'Về sớm', count: t.early ?? 0 },
    { name: 'Vắng mặt', count: t.absent ?? 0 },
  ], [t]);

  const kpis = [
    { label: 'Tổng nhân viên', value: s.total_employees ?? 0, icon: Users, tone: 'text-blue-600 dark:text-blue-400', bg: 'bg-blue-50 dark:bg-blue-500/15' },
    { label: 'Đã đăng ký khuôn mặt', value: s.face_registered ?? 0, icon: ScanFace, tone: 'text-indigo-600 dark:text-indigo-400', bg: 'bg-indigo-50 dark:bg-indigo-500/15' },
    { label: 'Tỷ lệ đúng giờ', value: `${s.ontime_percent ?? 0}%`, icon: CheckCircle2, tone: 'text-emerald-600 dark:text-emerald-400', bg: 'bg-emerald-50 dark:bg-emerald-500/15' },
    { label: 'Tỷ lệ đi muộn', value: `${s.late_percent ?? 0}%`, icon: AlertTriangle, tone: 'text-amber-600 dark:text-amber-400', bg: 'bg-amber-50 dark:bg-amber-500/15' },
    { label: 'Lượt điểm danh tháng', value: (s.attendance_count_this_month ?? 0).toLocaleString('vi-VN'), icon: BarChart3, tone: 'text-teal-600 dark:text-teal-400', bg: 'bg-teal-50 dark:bg-teal-500/15' },
    { label: 'Khách hôm nay', value: s.visitors_today ?? 0, icon: UserRoundCheck, tone: 'text-purple-600 dark:text-purple-400', bg: 'bg-purple-50 dark:bg-purple-500/15' },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {kpis.map((k) => (
          <div key={k.label} className="flex flex-col gap-1.5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-line dark:bg-bg-card">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 dark:text-ink-soft">{k.label}</span>
              <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${k.bg} ${k.tone}`}><k.icon size={15} /></span>
            </div>
            <div className={`text-2xl font-extrabold tabular-nums ${k.tone}`}>{k.value}</div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Panel>
          <PanelTitle icon={BarChart3} title="Phân bổ chấm công hôm nay"
            actions={<Btn icon={RefreshCw} onClick={() => statQ.refetch()} loading={statQ.isFetching}>Làm mới</Btn>} />
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={barData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.25} />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tick={{ fontSize: 12 }} />
                <Tooltip />
                <Bar dataKey="count" name="Số lượng" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel>
          <PanelTitle icon={BarChart3} title="Tỷ trọng trạng thái hôm nay" />
          <div className="h-[280px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={pieData} dataKey="value" nameKey="name" cx="50%" cy="46%" innerRadius={52} outerRadius={86} paddingAngle={2}>
                  {pieData.map((entry, idx) => <Cell key={entry.name} fill={COLORS[idx % COLORS.length]} />)}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>
    </div>
  );
}
