import { useMemo, useRef, useState } from 'react';
import {
  Activity, Users, UserCheck, ClockAlert, BarChart3, ChartPie, Building2, RefreshCw, CalendarDays,
} from 'lucide-react';
import { useApi, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { hrmScopeFor } from '@/lib/hrmRoles';
import { hrmMock } from '@/mocks/hrmMock';
import { Ring } from '@/features/hrm/dashboard/Ring';
import { IconGradients } from '@/features/hrm/dashboard/HeroArt';
import EmployeeMonthlyModal from './EmployeeMonthlyModal';
import '@/features/hrm/dashboard/dashboard.css';
import './hrmStatistics.css';

const fmt = (n, d = 0) => (n ?? 0).toLocaleString('vi-VN', { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (n, d) => (d ? (n / d) * 100 : 0);

const METRICS = [
  {
    key: 'present', label: 'Có mặt', unit: 'người',
    grad: 'linear-gradient(180deg, #0284c7 0%, #38bdf8 58%, #bae6fd 100%)',
    gradActive: 'linear-gradient(180deg, #0369a1 0%, #0ea5e9 58%, #7dd3fc 100%)',
    shadow: 'rgba(2,132,199,.38)',
  },
  {
    key: 'ontime', label: 'Đúng giờ', unit: 'người',
    grad: 'linear-gradient(180deg, #059669 0%, #34d399 58%, #a7f3d0 100%)',
    gradActive: 'linear-gradient(180deg, #047857 0%, #10b981 58%, #6ee7b7 100%)',
    shadow: 'rgba(5,150,105,.36)',
  },
  {
    key: 'late', label: 'Đi muộn', unit: 'người',
    grad: 'linear-gradient(180deg, #d97706 0%, #fbbf24 58%, #fde68a 100%)',
    gradActive: 'linear-gradient(180deg, #b45309 0%, #f59e0b 58%, #fcd34d 100%)',
    shadow: 'rgba(217,119,6,.36)',
  },
];

function computeYScale(maxVal) {
  const m = Math.max(1, Number(maxVal) || 0);
  const raw = m / 3;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / pow;
  const mult = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 2.5 ? 2.5 : norm <= 5 ? 5 : 10;
  const step = Math.max(1, Math.ceil(mult * pow));
  const ceiling = step * 3;
  return { ceiling, ticks: [ceiling, step * 2, step, 0] };
}

export default function HrmStatistics() {
  const { hrmRole } = useAuth();
  const roleKey = hrmRole || 'admin';

  const [period, setPeriod] = useState('today'); // 'today' | 'month'
  const [depCode, setDepCode] = useState('');
  const [empCode, setEmpCode] = useState('');
  const [empModalOpen, setEmpModalOpen] = useState(false);
  const [metricKey, setMetricKey] = useState('present');
  const [activeIdx, setActiveIdx] = useState(null);
  const [hoverG, setHoverG] = useState(null);
  const tipRef = useRef(null);

  const statQ = useApi('/smart-face/statistics', {
    role: roleKey,
    ...(depCode ? { dep_code: depCode } : {}),
    ...(empCode ? { user_code: empCode } : {}),
  });
  const fallbackStats = useMemo(() => {
    const sp = new URLSearchParams();
    if (depCode) sp.set('dep_code', depCode);
    if (empCode) sp.set('user_code', empCode);
    return hrmMock('GET', '/api/v1/smart-face/statistics', sp, {}, hrmScopeFor(roleKey));
  }, [roleKey, depCode, empCode]);
  const raw = unwrap(statQ.data);
  const hasLive = raw && typeof raw === 'object' && !Array.isArray(raw) && Array.isArray(raw.daily_series) && raw.daily_series.length > 0 && Number(raw.total_employees) > 0;
  const s = hasLive ? raw : (fallbackStats || {});
  const scopedDepts = s.scoped_departments || [];
  const scopedEmps = s.scoped_employees || [];
  const selectedEmp = s.selected_employee || null;
  const isSingleEmp = !!selectedEmp;
  const effectivePeriod = isSingleEmp ? 'month' : period;

  const today = s.today ?? {};
  const month = s.month ?? {};
  const scope = effectivePeriod === 'today' ? today : month;
  const isDay = effectivePeriod === 'today';

  const series = useMemo(() => {
    if (Array.isArray(s.daily_series) && s.daily_series.length) return s.daily_series;
    // Fallback dự phòng từ thống kê hôm nay nếu API cũ chưa trả daily_series
    const p = Number(today.present_total ?? 0);
    if (!p && !Number(s.total_employees ?? 0)) return [];
    return [{
      key: 'today', label: 'Hôm nay',
      present: p, ontime: Number(today.ontime ?? 0), late: Number(today.late ?? 0),
      early: Number(today.early ?? 0), absent: Number(today.absent ?? 0),
      total: Number(s.total_employees ?? p),
      rate: pct(p, Number(s.total_employees ?? p)),
    }];
  }, [s.daily_series, s.total_employees, today]);

  const activeMetric = isSingleEmp
    ? {
        key: 'hours', label: 'Giờ làm', unit: 'giờ',
        grad: 'linear-gradient(180deg, #0284c7 0%, #38bdf8 58%, #bae6fd 100%)',
        gradActive: 'linear-gradient(180deg, #0369a1 0%, #0ea5e9 58%, #7dd3fc 100%)',
        shadow: 'rgba(2,132,199,.38)',
      }
    : (METRICS.find((m) => m.key === metricKey) ?? METRICS[0]);
  const metric = activeMetric;

  const chartStats = useMemo(() => {
    const vals = series.map((d) => Number(d[metric.key] ?? 0));
    const max = Math.max(1, ...vals);
    const { ceiling, ticks } = computeYScale(max);
    return { max, ceiling, ticks };
  }, [series, metric.key]);

  // Dữ liệu vòng Donut đồng nhất với HrmDashboardPage
  const ontime = Number(scope.ontime ?? 0);
  const late = Number(scope.late ?? 0);
  const early = Number(scope.early ?? 0);
  const trip = Number(scope.business_trip ?? 0);
  const leave = Number(scope.leave ?? 0);
  const pendingHold = Number(scope.pending_hold ?? 0);
  const absent = Number(scope.absent ?? 0);
  const present = Number(scope.present_total ?? (ontime + late + early));
  const away = trip + leave + pendingHold + absent;
  const totalUnit = Number(scope.total ?? (present + away)) || (present + away);
  const unit = isDay ? 'người' : 'lượt';

  const groups = useMemo(() => [
    { k: 'ontime', label: 'Đúng giờ', c: 'var(--cat-ontime)', n: ontime, sub: 'Vào và ra đúng giờ' },
    { k: 'late', label: 'Đi muộn', c: 'var(--cat-late)', n: late, sub: 'Chấm vào sau giờ quy định' },
    { k: 'early', label: 'Về sớm', c: 'var(--cat-early)', n: early, sub: 'Ra trước giờ tan ca' },
    { k: 'trip', label: 'Công tác', c: 'var(--cat-trip)', n: trip, sub: 'Tính đủ công theo đơn' },
    { k: 'leave', label: 'Nghỉ phép', c: 'var(--cat-leave)', n: leave, sub: 'Đơn đã được duyệt' },
    ...(pendingHold > 0 ? [{ k: 'pending_hold', label: 'Chờ duyệt đơn', c: '#6366f1', n: pendingHold, sub: 'Đơn chờ duyệt — không tính nghỉ không phép' }] : []),
    { k: 'absent', label: 'Vắng mặt', c: 'var(--cat-absent)', n: absent, sub: 'Chưa có chấm công / đơn' },
  ], [ontime, late, early, trip, leave, pendingHold, absent]);

  const hg = groups.find((g) => g.k === hoverG);
  const ringCenter = hg
    ? { label: hg.label, c: hg.c, v: `${fmt(pct(hg.n, totalUnit), 1)}%`, sub: `${fmt(hg.n)}/${fmt(totalUnit)} ${unit}` }
    : { label: 'Có mặt', v: `${fmt(pct(present, totalUnit), 1)}%`, sub: `${fmt(present)}/${fmt(totalUnit)} ${unit}` };

  const depts = Array.isArray(s.by_department) ? s.by_department : [];
  const totalEmp = Number(s.total_employees ?? 0);
  const faceReg = Number(s.face_registered ?? 0);
  const monthCount = Number(s.attendance_count_this_month ?? 0);
  const workDaysCount = Number(month.work_days ?? 17) || 1;

  const onMouseMove = (e) => {
    const tip = tipRef.current;
    const t = e.target.closest?.('[data-tip]');
    if (tip) {
      if (t) {
        tip.innerHTML = t.getAttribute('data-tip');
        tip.style.opacity = 1;
        const w = tip.offsetWidth, h = tip.offsetHeight;
        let x = e.clientX + 14, y = e.clientY - h - 12;
        if (x + w > window.innerWidth - 8) x = e.clientX - w - 14;
        if (y < 70) y = e.clientY + 16;
        tip.style.left = `${x}px`; tip.style.top = `${y}px`;
      } else tip.style.opacity = 0;
    }
    const g = e.target.closest?.('[data-g]')?.dataset.g || null;
    if (g !== hoverG) setHoverG(g);
  };

  const li = (g) => (
    <li key={g.k} data-g={g.k} data-tip={`<b>${g.label}</b><br>${fmt(g.n)} ${unit} · ${fmt(pct(g.n, totalUnit), 1)}%`}
      className={hoverG && hoverG !== g.k ? 'dim' : hoverG === g.k ? 'on' : undefined}>
      <i style={{ background: g.c }} />
      <span className="nm" title={g.sub}>{g.label}</span>
      <b className="tnum">{fmt(g.n)}<em>{unit}</em></b>
      <span className="pc tnum">{fmt(pct(g.n, totalUnit), 1)}%</span>
    </li>
  );

  return (
    <div className="hd hd-stats" onMouseMove={onMouseMove} onMouseLeave={() => { if (tipRef.current) tipRef.current.style.opacity = 0; setHoverG(null); }}>
      <IconGradients />
      <div className="wrap">
        {/* Khối đầu trang + 4 KPI đồng nhất với Dashboard */}
        <section className="hero" aria-labelledby="statsTitle">
          <div className="hero-top">
            <div className="hero-txt">
              <div className="ph-eye">
                <span className="live"><i />Smart Face · Đồng bộ trực tuyến</span>
                <span>Thứ Bảy, 19/12/2026</span>
              </div>
              <h1 id="statsTitle">
                {selectedEmp ? (
                  <>Thống kê cá nhân<span> · {selectedEmp.full_name} ({selectedEmp.code})</span></>
                ) : (
                  <>Thống kê chấm công<span> · {isDay ? 'Hôm nay' : 'Tháng 12/2026'}</span></>
                )}
              </h1>
            </div>
            <div className="ph-r">
              {scopedDepts.length > 1 && (
                <select aria-label="Lọc phòng ban" value={depCode}
                  onChange={(e) => { setDepCode(e.target.value); setEmpCode(''); }}
                  className="btn-ghost" style={{ paddingRight: 10 }}>
                  <option value="">Tất cả phòng ban</option>
                  {scopedDepts.map((d) => <option key={d.code} value={d.code}>{d.name}</option>)}
                </select>
              )}
              {scopedEmps.length > 1 && (
                <select aria-label="Xem thống kê theo nhân viên" value={empCode}
                  onChange={(e) => { setEmpCode(e.target.value); if (e.target.value) setPeriod('month'); }}
                  className="btn-ghost" style={{ maxWidth: 220, paddingRight: 10 }}>
                  <option value="">Tất cả nhân sự ({scopedEmps.length})</option>
                  {scopedEmps.map((e) => <option key={e.code} value={e.code}>{e.full_name} ({e.code})</option>)}
                </select>
              )}
              {selectedEmp && (
                <button type="button" className="btn-ghost" onClick={() => setEmpModalOpen(true)}
                  style={{ borderColor: '#0284c7', color: '#0369a1', background: '#f0f9ff' }}>
                  <CalendarDays size={15} aria-hidden="true" />
                  Chi tiết lịch công tháng
                </button>
              )}
              {!isSingleEmp && (
                <div className="seg" role="group" aria-label="Kỳ thống kê">
                  <button type="button" aria-pressed={isDay} onClick={() => setPeriod('today')}>Hôm nay</button>
                  <button type="button" aria-pressed={!isDay} onClick={() => setPeriod('month')}>Tháng 12</button>
                </div>
              )}
              <button type="button" className="btn-ghost" onClick={() => statQ.refetch()} title="Làm mới số liệu">
                <RefreshCw size={15} className={statQ.isFetching ? 'animate-spin' : ''} aria-hidden="true" />
                Làm mới
              </button>
            </div>
          </div>

          <div className="kpis" role="group" aria-label="Chỉ số thống kê">
            <div className="kpi t-blue">
              <div className="kpi-h"><span className="kpi-l">Tổng nhân sự</span><span className="kpi-ic gi"><Users className="i" aria-hidden="true" /></span></div>
              <div className="kpi-v"><b className="tnum">{fmt(totalEmp)}</b><small className="tnum">nhân viên</small></div>
              <div className="kpi-s"><b>{fmt(faceReg)}/{fmt(totalEmp)}</b> đã đăng ký khuôn mặt ({fmt(pct(faceReg, totalEmp), 0)}%)</div>
              <div className="pbar"><i style={{ width: `${pct(faceReg, totalEmp)}%`, background: 'var(--cat-work)' }} /></div>
            </div>

            <div className="kpi t-green">
              <div className="kpi-h"><span className="kpi-l">{isDay ? 'Đúng giờ hôm nay' : 'Tỷ lệ đúng giờ tháng'}</span><span className="kpi-ic gi"><UserCheck className="i" aria-hidden="true" /></span></div>
              <div className="kpi-v"><b className="tnum">{fmt(pct(ontime, present), 1)}%</b><small className="tnum">({fmt(ontime)} {unit})</small></div>
              <div className="kpi-s"><b>{fmt(present)}</b> {unit} có mặt · <b>{fmt(early)}</b> về sớm</div>
              <div className="pbar"><i style={{ width: `${pct(ontime, present)}%`, background: 'var(--cat-ontime)' }} /></div>
            </div>

            <div className="kpi t-amber">
              <div className="kpi-h"><span className="kpi-l">{isDay ? 'Đi muộn hôm nay' : 'Đi muộn tháng 12'}</span><span className="kpi-ic gi"><ClockAlert className="i" aria-hidden="true" /></span></div>
              <div className="kpi-v"><b className="tnum">{fmt(late)}</b><small className="tnum">{unit} ({fmt(pct(late, present), 1)}%)</small></div>
              <div className="kpi-s"><b>{fmt(absent)}</b> vắng mặt · <b>{fmt(leave + trip)}</b> nghỉ &amp; công tác</div>
              <div className="pbar"><i style={{ width: `${pct(late, present)}%`, background: 'var(--cat-late)' }} /></div>
            </div>

            <div className="kpi t-rose">
              <div className="kpi-h"><span className="kpi-l">Lượt chấm công tháng 12</span><span className="kpi-ic gi"><Activity className="i" aria-hidden="true" /></span></div>
              <div className="kpi-v"><b className="tnum">{fmt(monthCount)}</b><small className="tnum">lượt</small></div>
              <div className="kpi-s">Trung bình <b>{fmt(monthCount / workDaysCount, 1)}</b> lượt/ngày · {workDaysCount} ngày công</div>
              <div className="pbar"><i style={{ width: `${Math.min(100, pct(present, totalUnit))}%`, background: 'var(--cat-work)' }} /></div>
            </div>
          </div>
        </section>

        {/* Hàng 2 Bento (7:5): Biểu đồ cột bo tròn phong cách mới | Vòng Donut đồng nhất Dashboard */}
        <div className="bento">
          <section className="card c-7">
            <div className="ch">
              <div className="ch-t">
                <span className="h-ic"><BarChart3 className="i" aria-hidden="true" /></span>
                <div>
                  <h3>{isSingleEmp ? 'Giờ làm việc 12 ngày gần nhất' : 'Xu hướng chấm công 12 ngày gần nhất'}</h3>
                  <p>Bấm hoặc rê chuột vào từng ngày để xem chi tiết · đơn vị: {metric.unit}</p>
                </div>
              </div>
              {!isSingleEmp && (
                <div className="seg" role="group" aria-label="Chỉ số biểu đồ">
                  {METRICS.map((m) => (
                    <button key={m.key} type="button" aria-pressed={metricKey === m.key} onClick={() => setMetricKey(m.key)}>
                      {m.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {series.length > 0 ? (
              <div className={`gchart${activeIdx != null ? ' hovering' : ''}`} style={{ '--cols': series.length }}
                onMouseLeave={() => setActiveIdx(null)}>
                <div className="gchart-body">
                  {/* Trục Y bên trái */}
                  <div className="gchart-y tnum" aria-hidden="true">
                    {chartStats.ticks.map((tk) => (
                      <span key={tk}>{fmt(tk)}</span>
                    ))}
                  </div>

                  {/* Vùng cột gradient + lưới ngang tinh gọn */}
                  <div className="gchart-plot">
                    <div className="gchart-grid" aria-hidden="true">
                      {chartStats.ticks.map((tk) => <i key={tk} />)}
                    </div>

                    {series.map((d, idx) => {
                      const val = Number(d[metric.key] ?? 0);
                      const hPct = Math.max(val ? 6 : 2, Math.min(100, (val / chartStats.ceiling) * 100));
                      const on = activeIdx === idx;
                      const tipHtml = isSingleEmp
                        ? `<b>Ngày ${d.label}</b><br>Giờ làm việc: <b>${fmt(val, 1)} giờ</b><br>${d.present ? (d.ontime ? 'Trạng thái: Đúng giờ' : d.late ? 'Trạng thái: Đi muộn' : 'Trạng thái: Về sớm') : (d.leave ? 'Nghỉ phép' : d.business_trip ? 'Công tác' : d.pending_hold ? 'Chờ duyệt đơn' : 'Vắng mặt')}`
                        : `<b>Ngày ${d.label}</b><br>${metric.label}: <b>${fmt(val)}/${fmt(d.total)}</b> ${metric.unit} (${fmt(pct(val, d.total), 1)}%)<br>Đúng giờ: ${fmt(d.ontime)} · Đi muộn: ${fmt(d.late)} · Về sớm: ${fmt(d.early)}`;
                      return (
                        <div key={d.key} className={`gchart-col${on ? ' on' : ''}`} role="button" tabIndex={0}
                          aria-label={`Ngày ${d.label}: ${val} ${metric.unit}`}
                          data-tip={tipHtml}
                          onMouseEnter={() => setActiveIdx(idx)}
                          onFocus={() => setActiveIdx(idx)}
                          onBlur={() => setActiveIdx(null)}>
                          <div className="gchart-bar" style={{
                            height: `${hPct}%`,
                            '--bar-grad': metric.grad,
                            '--bar-grad-on': metric.gradActive,
                            '--bar-shadow': metric.shadow,
                          }} />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Hàng nhãn trục X tinh gọn thẳng hàng dưới từng cột */}
                <div className="gchart-x-wrap">
                  <span className="gchart-y-sp" aria-hidden="true" />
                  <div className="gchart-x">
                    {series.map((d, idx) => (
                      <span key={d.key} className={`gchart-lbl tnum${activeIdx === idx ? ' on' : ''}`}
                        onMouseEnter={() => setActiveIdx(idx)}>
                        {d.label}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              <div className="empty">Chưa có dữ liệu chấm công trong kỳ này.</div>
            )}
          </section>

          <section className="card c-5">
            <div className="ch">
              <div className="ch-t">
                <span className="h-ic"><ChartPie className="i" aria-hidden="true" /></span>
                <div>
                  <h3>Phân bố trạng thái · {isDay ? 'Hôm nay' : 'Tháng 12'}</h3>
                  <p>{fmt(totalUnit)} {unit} · {fmt(present)} có mặt · {fmt(away)} nghỉ/vắng</p>
                </div>
              </div>
            </div>
            <div className="lv">
              <Ring groups={groups} tot={Math.max(1, totalUnit)} hover={hoverG} center={ringCenter}
                ariaLabel={`Phân bố trạng thái ${isDay ? 'hôm nay' : 'tháng 12'}`} />
              <div className="lv-r">
                <div className="lv-h first"><span>Có mặt</span><b className="tnum">{fmt(present)} {unit} · {fmt(pct(present, totalUnit), 1)}%</b></div>
                <ul className="lv-list">{groups.slice(0, 3).map(li)}</ul>
                <div className="lv-h"><span>Không có mặt</span><b className="tnum">{fmt(away)} {unit} · {fmt(pct(away, totalUnit), 1)}%</b></div>
                <ul className="lv-list">{groups.slice(3).map(li)}</ul>
              </div>
            </div>
          </section>
        </div>

        {/* Hàng 3: Tỷ lệ chấm công theo phòng ban */}
        {depts.length > 0 && (
          <section className="card">
            <div className="ch">
              <div className="ch-t">
                <span className="h-ic"><Building2 className="i" aria-hidden="true" /></span>
                <div>
                  <h3>Tỷ lệ chấm công theo phòng ban</h3>
                  <p>Tổng hợp nhân sự có mặt hôm nay trong phạm vi quản lý ({depts.length} phòng ban)</p>
                </div>
              </div>
            </div>
            <div className="dept-grid">
              {depts.map((d) => (
                <div key={d.code} className="dept-row">
                  <div className="dept-top">
                    <b>{d.name}</b>
                    <span className="tnum"><strong style={{ color: 'var(--ink-strong)' }}>{d.present}/{d.total}</strong> có mặt · {fmt(d.rate, 1)}%</span>
                  </div>
                  <div className="pbar multi">
                    {d.ontime > 0 && <i style={{ width: `${pct(d.ontime, d.total)}%`, background: 'var(--cat-ontime)' }} title={`Đúng giờ: ${d.ontime}`} />}
                    {d.late > 0 && <i style={{ width: `${pct(d.late, d.total)}%`, background: 'var(--cat-late)' }} title={`Đi muộn: ${d.late}`} />}
                    {d.early > 0 && <i style={{ width: `${pct(d.early, d.total)}%`, background: 'var(--cat-early)' }} title={`Về sớm: ${d.early}`} />}
                    {d.away > 0 && <i style={{ width: `${pct(d.away, d.total)}%`, background: 'var(--track)' }} title={`Nghỉ/vắng: ${d.away}`} />}
                  </div>
                  <div className="dept-meta tnum">
                    <span>Đúng giờ: <b>{d.ontime}</b></span>
                    <span>Đi muộn: <b>{d.late}</b></span>
                    <span>Về sớm: <b>{d.early}</b></span>
                    <span>Nghỉ/vắng: <b>{d.away}</b></span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>

      <div className="hd-tip" role="tooltip" ref={tipRef} />
      <EmployeeMonthlyModal open={empModalOpen && !!selectedEmp} userCode={selectedEmp?.code} onClose={() => setEmpModalOpen(false)} />
    </div>
  );
}
