import { useMemo } from 'react';
import { Activity, Users, UserCheck, Calendar, CheckCircle2, Clock, AlertCircle, UserX, BarChart3, PieChart as PieIcon } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { useApi } from '@/lib/api';

const STATUS_DEF = [
  { key: 'ontime', label: 'Đúng giờ', color: '#10b981', border: 'border-t-emerald-500', icon: CheckCircle2, iconCls: 'text-emerald-600' },
  { key: 'late', label: 'Đi muộn', color: '#f59e0b', border: 'border-t-amber-400', icon: Clock, iconCls: 'text-amber-500', iconBg: 'bg-amber-50 dark:bg-amber-500/15' },
  { key: 'early', label: 'Về sớm', color: '#ef4444', border: 'border-t-rose-500', icon: AlertCircle, iconCls: 'text-rose-500' },
  { key: 'off_hours', label: 'Ngoài giờ', color: '#78716c', border: 'border-t-stone-400', icon: Clock, iconCls: 'text-stone-500', iconBg: 'bg-stone-100 dark:bg-stone-800' },
  { key: 'absent', label: 'Vắng mặt', color: '#64748b', border: 'border-t-slate-400', icon: UserX, iconCls: 'text-slate-600' },
];

export default function HrmStatistics() {
  const statQ = useApi('/smart-face/statistics');
  const s = statQ.data ?? {};
  const today = s.today ?? {};

  const overview = [
    { label: 'Tổng nhân viên', value: s.total_employees ?? 0, icon: Users, border: 'border-t-violet-500', iconCls: 'text-violet-600' },
    { label: 'Đã đăng ký khuôn mặt', value: s.face_registered ?? 0, icon: UserCheck, border: 'border-t-emerald-500', iconCls: 'text-emerald-600' },
    { label: 'Lượt nhận diện trong tháng', value: (s.attendance_count_this_month ?? 0).toLocaleString('vi-VN'), icon: Activity, border: 'border-t-[#0284c7]', iconCls: 'text-[#0284c7]' },
  ];

  const todayData = useMemo(() => STATUS_DEF.map((d) => ({
    ...d,
    value: Number(today[d.key] ?? 0),
  })), [today]);

  const pieData = useMemo(() => todayData.filter((d) => d.value > 0), [todayData]);

  return (
    <div className="flex flex-col gap-5">
      {/* Header Banner (khớp hrm.atin.vn/cham-cong?tab=statistics) */}
      <div className="flex items-center gap-3.5 border-b border-slate-200 pb-4 dark:border-slate-800">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0284c7] to-indigo-600 text-white shadow-md shadow-sky-500/25">
          <Activity size={24} />
        </div>
        <div>
          <h2 className="m-0 text-xl font-bold text-slate-800 dark:text-slate-100">Thống kê Smart Face</h2>
          <p className="m-0 mt-0.5 text-xs font-medium text-slate-500 dark:text-ink-soft">
            Tổng quan nhân sự, chấm công và nhận diện khuôn mặt
          </p>
        </div>
      </div>

      {/* Section 1: Tổng quan */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
          <Users size={16} className="text-[#0284c7]" />
          <span>Tổng quan</span>
        </div>
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          {overview.map((k) => (
            <div key={k.label} className={`flex items-center gap-3.5 rounded-2xl border border-slate-200 border-t-[3px] ${k.border} bg-white px-5 py-4 shadow-xs dark:border-line dark:bg-bg-card`}>
              <k.icon size={20} className={`shrink-0 ${k.iconCls}`} />
              <div>
                <div className="text-2xl font-extrabold tabular-nums leading-tight text-slate-900 dark:text-slate-100">{k.value}</div>
                <div className="mt-0.5 text-xs font-medium text-slate-500 dark:text-ink-soft">{k.label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 2: Chấm công hôm nay */}
      <section className="flex flex-col gap-3">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
          <Calendar size={16} className="text-[#0284c7]" />
          <span>Chấm công hôm nay</span>
        </div>
        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
          {todayData.map((d) => (
            <div key={d.key} className={`flex items-center gap-3 rounded-2xl border border-slate-200 border-t-[3px] ${d.border} bg-white px-4 py-4 shadow-xs dark:border-line dark:bg-bg-card`}>
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${d.iconBg || ''}`}>
                <d.icon size={18} className={d.iconCls} />
              </div>
              <div>
                <div className="text-2xl font-extrabold tabular-nums leading-tight text-slate-900 dark:text-slate-100">{d.value}</div>
                <div className="mt-0.5 text-xs font-medium text-slate-500 dark:text-ink-soft">{d.label}</div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Section 3: Biểu đồ trực quan */}
      <section className="flex flex-col gap-3 border-t border-slate-200 pt-4 dark:border-slate-800">
        <div className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100">
          <BarChart3 size={16} className="text-[#0284c7]" />
          <span>Biểu đồ trực quan</span>
        </div>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-line dark:bg-bg-card">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2.5 text-sm font-bold text-slate-800 dark:border-slate-800 dark:text-slate-100">
              <BarChart3 size={15} className="text-[#0284c7]" />
              <span>Số lượng theo trạng thái</span>
            </div>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={todayData} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" strokeOpacity={0.2} vertical={false} />
                  <XAxis dataKey="label" tick={{ fontSize: 11 }} />
                  <YAxis tick={{ fontSize: 11 }} allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="value" name="Số lượng" radius={[6, 6, 0, 0]} maxBarSize={48}>
                    {todayData.map((d) => <Cell key={d.key} fill={d.color} />)}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-line dark:bg-bg-card">
            <div className="mb-3 flex items-center gap-2 border-b border-slate-100 pb-2.5 text-sm font-bold text-slate-800 dark:border-slate-800 dark:text-slate-100">
              <PieIcon size={15} className="text-[#0284c7]" />
              <span>Phân bố trạng thái</span>
            </div>
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={pieData} dataKey="value" nameKey="label" cx="50%" cy="50%" innerRadius={58} outerRadius={88} paddingAngle={2}
                    label={({ name, value }) => `${name}: ${value}`}>
                    {pieData.map((d) => <Cell key={d.key} fill={d.color} />)}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
        <p className="m-0 text-center text-xs text-slate-400">
          Dữ liệu tổng hợp từ sự kiện chấm công nhân viên và sổ trực ban khách theo thời gian thực.
        </p>
      </section>
    </div>
  );
}
