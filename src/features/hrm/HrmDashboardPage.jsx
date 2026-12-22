// /dashboard (vai trò HRM) — Tổng quan chấm công. Chuyển từ public-hrm/redesign/dashboard.html (+ theme.css, rbac.js) sang React.
// CSS gốc được giữ nguyên trong ./dashboard/dashboard.css (giới hạn trong .hd) để khớp thiết kế.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  UserCheck, Clock, ClockAlert, UserX, ChartPie, TriangleAlert, Cctv, CalendarOff,
  BriefcaseBusiness, ChevronRight, Video, WifiOff, Download, Check,
} from 'lucide-react';
import { useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { HRM_NAV_ITEMS } from '@/lib/hrmRoles';
import { DEPTS, PERIOD, PERIOD_TITLE, CAMS, FACEID, periodTotals, pct, fmt, deptName, deptIdByName } from './dashboard/data';
import { Ring } from './dashboard/Ring';
import { HeroArt, IconGradients } from './dashboard/HeroArt';
import './dashboard/dashboard.css';

const PERIODS = [['day', 'Hôm nay'], ['week', 'Tuần này'], ['month', 'Tháng này']];

/** Liên kết trong thân trang: vai trò không được mở trang đích thì link chữ (.lnk) bị ẩn, ô nội dung vẫn hiện nhưng không bấm được (rbac.js). */
function A({ to, allowed, className, title, children }) {
  const path = to.split('?')[0];
  if (allowed.has(path)) return <Link to={to} className={className} title={title}>{children}</Link>;
  if (className?.split(' ').includes('lnk')) return null;
  return <a className={className} style={{ cursor: 'default' }}>{children}</a>;
}

function Kpi({ tone, Icon, label, v, of, s, bar, barColor, href, title, allowed }) {
  return (
    <A to={href} allowed={allowed} className={`kpi t-${tone}`} title={title}>
      <div className="kpi-h"><span className="kpi-l">{label}</span><span className="kpi-ic gi"><Icon className="i" aria-hidden="true" /></span></div>
      <div className="kpi-v"><b className="tnum">{v}</b>{of && <small className="tnum">{of}</small>}</div>
      <div className="kpi-s">{s}</div>
      <div className="pbar"><i style={{ width: `${bar}%`, background: barColor }} /></div>
    </A>
  );
}

export default function HrmDashboardPage() {
  const { hrmProfile: R } = useAuth();
  const SCOPE = R?.scope?.deps || null;
  const inScope = useCallback((id) => !SCOPE || SCOPE.includes(id), [SCOPE]);
  const allowed = useMemo(() => {
    const keys = [...(R?.menu || []).flatMap(([, ks]) => ks), ...(R?.foot ? [R.foot] : [])];
    return new Set(keys.map((k) => HRM_NAV_ITEMS[k]?.to.split('?')[0]).filter(Boolean));
  }, [R]);

  const [period, setPeriod] = useState('day');
  const [dept, setDept] = useState('all');
  const [hoverG, setHoverG] = useState(null);
  const [toast, setToast] = useState({ on: false, msg: '' });
  const tipRef = useRef(null);
  const toastT = useRef(0);
  useEffect(() => () => clearTimeout(toastT.current), []);

  const keep = useCallback((id) => (dept === 'all' ? inScope(id) : id === dept), [dept, inScope]);
  const scopeName = dept === 'all' ? (R?.scopeName && SCOPE ? R.scopeName : 'Toàn công ty') : deptName(dept);
  const qDept = dept === 'all' ? '' : `&pb=${dept}`;
  const day = period === 'day';
  const T = useMemo(() => periodTotals(period, keep), [period, keep]);

  // Mục Cần xử lý: đơn đang đến lượt vai trò này duyệt (API trả theo người duyệt + phạm vi).
  const reqQ = useApi('/smart-face/leave-requests', { awaiting: 'me', limit: 500 });
  const reqs = useMemo(() => listOf(reqQ.data).map((x) => ({
    id: x.id,
    overdue: !!x.overdue,
    type: x.request_type === 'business_trip' ? 'trip' : x.request_type === 'late' || x.request_type === 'early' ? 'late' : 'leave',
    name: x.employee_name,
    dept: deptIdByName(x.department_name),
  })), [reqQ.data]);

  // ---------- Thẻ chỉ số ----------
  const on = T.on;
  const away = T.away;

  // ---------- Cần xử lý ----------
  const pend = reqs.filter((r) => (dept === 'all' ? inScope(r.dept) : r.dept === dept));
  const by = (t) => pend.filter((r) => r.type === t);
  const who = (l) => {
    if (!l.length) return 'Không có đơn chờ duyệt';
    const o = l.filter((r) => r.overdue).length;
    const names = [...l].sort((a, b) => !!b.overdue - !!a.overdue).map((r) => r.name).join(', ');
    return <>{o > 0 && <><b className="over">{o} quá hạn</b> · </>}{names}</>;
  };
  const todoItems = [
    { k: 'leave', l: 'Đơn nghỉ phép', Icon: CalendarOff, tone: 'tone-purple' },
    { k: 'trip', l: 'Đơn công tác', Icon: BriefcaseBusiness, tone: 'tone-blue' },
    { k: 'late', l: 'Đơn đi muộn · về sớm', Icon: ClockAlert, tone: 'tone-amber' },
  ].map((it) => ({ ...it, list: by(it.k), n: by(it.k).length }));
  const todoTotal = todoItems.reduce((a, b) => a + b.n, 0);

  // ---------- Cơ cấu ngày công ----------
  const tot = T.size;
  const unit = day ? 'người' : 'ngày công';
  const u = day ? 'người' : 'ngày';
  const groups = useMemo(() => [
    { k: 'ontime', label: 'Đúng giờ', c: 'var(--cat-ontime)', n: T.ontime, sub: 'Vào và ra đúng giờ' },
    { k: 'late', label: 'Đi muộn', c: 'var(--cat-late)', n: T.late, sub: `Trung bình ${fmt(T.lateAvg, 0)} phút` },
    { k: 'early', label: 'Về sớm', c: 'var(--cat-early)', n: T.early, sub: 'Ra trước giờ tan ca' },
    { k: 'trip', label: 'Công tác', c: 'var(--cat-trip)', n: T.trip, sub: 'Tính đủ công, không cần chấm' },
    { k: 'leave', label: 'Nghỉ phép', c: 'var(--cat-leave)', n: T.leave, sub: 'Đơn đã duyệt' },
    { k: 'absent', label: 'Vắng mặt', c: 'var(--cat-absent)', n: T.absent, sub: 'Không có đơn được duyệt' },
  ], [T]);
  const hg = groups.find((g) => g.k === hoverG);
  const center = hg
    ? { label: hg.label, c: hg.c, v: `${fmt(pct(hg.n, tot), 1)}%`, sub: `${fmt(hg.n)}/${fmt(tot)} ${u}` }
    : { label: 'Có mặt', v: `${fmt(pct(T.present, tot), 1)}%`, sub: `${fmt(T.present)}/${fmt(tot)} ${u}` };
  const tipOf = (g) => `<b>${g.label}</b><br>${fmt(g.n)} ${unit} · ${fmt(pct(g.n, tot), 1)}%`;
  const li = (g) => (
    <li key={g.k} data-g={g.k} data-tip={tipOf(g)} className={hoverG && hoverG !== g.k ? 'dim' : hoverG === g.k ? 'on' : undefined}>
      <i style={{ background: g.c }} />
      <span className="nm" title={g.sub}>{g.label}</span>
      <b className="tnum">{fmt(g.n)}<em>{u}</em></b><span className="pc tnum">{fmt(pct(g.n, tot), 1)}%</span>
    </li>
  );

  // ---------- Camera ----------
  const camOn = CAMS.filter((c) => !c.off).length;
  const devOn = camOn + FACEID.online;
  const devTot = CAMS.length + FACEID.total;

  // ---------- Tương tác: tooltip + rê chuột vào phần của vòng ----------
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
  const onExport = () => {
    setToast({ on: true, msg: 'Đang xuất báo cáo chấm công (Excel)…' });
    clearTimeout(toastT.current);
    toastT.current = setTimeout(() => setToast((t) => ({ ...t, on: false })), 2400);
  };

  const deptOptions = DEPTS.filter((d) => inScope(d.id) && SCOPE?.length !== 1);

  return (
    <div className="-m-4 max-md:-m-2">
      <div className="hd" onMouseMove={onMouseMove} onMouseLeave={() => { if (tipRef.current) tipRef.current.style.opacity = 0; setHoverG(null); }}>
        <IconGradients />
        <div className="wrap">
          {/* Khối chào + bộ lọc + 4 chỉ số chính */}
          <section className="hero" aria-labelledby="pgTitle">
            <div className="hero-top">
              <div className="hero-txt">
                <div className="ph-eye"><span className="live"><i />Trực tuyến</span><span>Thứ Bảy, 19/12/2026 · cập nhật 16:05</span></div>
                <p className="hello">Chào buổi chiều, {R?.user || 'Quản lý chấm công'}</p>
                <h1 id="pgTitle">Tổng quan chấm công<span>{dept === 'all' ? '' : ` · ${deptName(dept)}`}</span></h1>
                <div className="ph-r">
                  <div className="seg" role="group" aria-label="Khoảng thời gian">
                    {PERIODS.map(([k, l]) => (
                      <button key={k} type="button" aria-pressed={period === k} onClick={() => setPeriod(k)}>{l}</button>
                    ))}
                  </div>
                  <select className="sel" aria-label="Phòng ban" value={dept} onChange={(e) => setDept(e.target.value)}>
                    <option value="all">{SCOPE ? `Tất cả · ${R.scopeName}` : 'Tất cả phòng ban'}</option>
                    {deptOptions.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                  <button type="button" className="btn" onClick={onExport}><Download className="i" aria-hidden="true" />Xuất báo cáo</button>
                </div>
              </div>
              <HeroArt />
            </div>
            <div className="kpis" role="group" aria-label="Chỉ số chính">
              <Kpi tone="blue" Icon={UserCheck} label={day ? 'Có mặt hôm nay' : 'Ngày công có mặt'} v={fmt(T.present)} of={`/${fmt(T.size)}`}
                s={<><b>{fmt(pct(T.present, T.size), 1)}%</b> {day ? 'nhân sự' : 'ngày công'} · {scopeName}</>}
                bar={pct(T.present, T.size)} barColor="var(--cat-work)" href="/ai-modules/face?tab=attendance" title="Mở bảng công" allowed={allowed} />
              <Kpi tone="green" Icon={Clock} label={day ? 'Đúng giờ' : 'Lượt đúng giờ'} v={fmt(on)}
                s={<><b>{fmt(on)}/{fmt(T.present)}</b> {day ? 'người' : 'lượt'} có mặt · <b>{fmt(T.early)}</b> về sớm</>}
                bar={pct(on, T.present)} barColor="var(--cat-ontime)" href="/ai-modules/face?tab=attendance" title="Mở bảng công" allowed={allowed} />
              <Kpi tone="amber" Icon={ClockAlert} label={day ? 'Đi muộn' : 'Lượt đi muộn'} v={fmt(T.late)}
                s={<><b>{fmt(T.late)}/{fmt(T.present)}</b> {day ? 'người' : 'lượt'} có mặt</>}
                bar={pct(T.late, T.present)} barColor="var(--cat-late)" href="/ai-modules/face?tab=attendance" title="Mở bảng công" allowed={allowed} />
              <Kpi tone="rose" Icon={UserX} label={day ? 'Không có mặt' : 'Ngày không có mặt'} v={fmt(away)}
                s={<><b>{fmt(T.absent)}</b> vắng mặt · <b>{fmt(T.trip)}</b> công tác · <b>{fmt(T.leave)}</b> nghỉ phép</>}
                bar={pct(away, T.size)} barColor="var(--cat-absent)" href={`/can-xu-ly?loai=vang${qDept}`} title="Mở danh sách vắng mặt" allowed={allowed} />
            </div>
          </section>

          {/* Hàng 2: cơ cấu ngày công | cần xử lý */}
          <div className="bento">
            <section className="card c-7">
              <div className="ch">
                <div className="ch-t">
                  <span className="h-ic"><ChartPie className="i" aria-hidden="true" /></span>
                  <div><h3>Cơ cấu ngày công · {PERIOD_TITLE[period]}</h3><p>{scopeName} · {PERIOD[period].range} · {fmt(tot)} {unit}</p></div>
                </div>
                <A to="/ai-modules/face?tab=stats" allowed={allowed} className="lnk">Chi tiết<ChevronRight className="i" aria-hidden="true" /></A>
              </div>
              <div className="lv">
                <Ring groups={groups} tot={tot} hover={hoverG} center={center}
                  ariaLabel={groups.filter((g) => g.n > 0).map((g) => `${g.label} ${fmt(g.n)} (${fmt(pct(g.n, tot), 1)}%)`).join(', ')} />
                <div className="lv-r">
                  <div className="lv-h first"><span>Có mặt</span><b className="tnum">{fmt(T.present)} {unit} · {fmt(pct(T.present, tot), 1)}%</b></div>
                  <ul className="lv-list">{groups.slice(0, 3).map(li)}</ul>
                  <div className="lv-h"><span>Không có mặt</span><b className="tnum">{fmt(away)} {unit} · {fmt(pct(away, tot), 1)}%</b></div>
                  <ul className="lv-list">{groups.slice(3).map(li)}</ul>
                </div>
              </div>
            </section>

            <section className="card c-5">
              <div className="ch">
                <div className="ch-t">
                  <span className="h-ic"><TriangleAlert className="i" aria-hidden="true" /></span>
                  <div><h3>Cần xử lý <span className="cnt-pill tnum">{todoTotal}</span></h3><p title="Không đổi theo kỳ đang xem">Cập nhật 16:05 hôm nay</p></div>
                </div>
                <A to="/can-xu-ly" allowed={allowed} className="lnk">Xem tất cả<ChevronRight className="i" aria-hidden="true" /></A>
              </div>
              <div className="todo">
                {todoItems.map((it) => (
                  <A key={it.k} to={`/can-xu-ly?tt=${it.k}${qDept}`} allowed={allowed} className="todo-i" title={`Mở danh sách: ${it.l}`}>
                    <span className={`todo-ic ${it.tone} ${it.n ? '' : 'idle'}`}><it.Icon className="i" aria-hidden="true" /></span>
                    <span className="todo-t"><span className="todo-l">{it.l}</span><span className="todo-s">{who(it.list)}</span></span>
                    <span className={`todo-n tnum ${it.n ? it.tone : 'zero'}`}>{it.n}</span>
                    <ChevronRight className="i chev" aria-hidden="true" />
                  </A>
                ))}
              </div>
            </section>
          </div>

          {/* Camera chấm công */}
          <section className="card">
            <div className="ch">
              <div className="ch-t">
                <span className="h-ic"><Cctv className="i" aria-hidden="true" /></span>
                <div><h3>Camera chấm công</h3><p>{camOn}/{CAMS.length} camera · {FACEID.online}/{FACEID.total} máy FaceID trực tuyến</p></div>
              </div>
              <div className="ch-r">
                <span className={`dev-st ${devTot - devOn ? 'warn' : 'ok'}`} title={`${camOn}/${CAMS.length} camera · ${FACEID.online}/${FACEID.total} máy FaceID`}>
                  <i />{devOn}/{devTot} thiết bị trực tuyến
                </span>
                <A to="/monitoring" allowed={allowed} className="lnk">Giám sát<ChevronRight className="i" aria-hidden="true" /></A>
              </div>
            </div>
            <div className="cams">
              {CAMS.map((c) => (
                <A key={c.name} to="/monitoring" allowed={allowed} className={`cam ${c.off ? 'off' : ''}`} title={`Mở giám sát trực tiếp: ${c.name}`}>
                  <div className="cam-top"><span className="live-b"><i />{c.off ? 'NGOẠI TUYẾN' : 'TRỰC TIẾP'}</span></div>
                  <div className="cam-mid">{c.off ? <WifiOff className="i" aria-hidden="true" /> : <Video className="i" aria-hidden="true" />}</div>
                  <div className="cam-bot"><div style={{ minWidth: 0 }}><b>{c.name}</b><small>{c.off ? `${c.place} · mất kết nối từ ${c.off}` : c.place}</small></div></div>
                </A>
              ))}
            </div>
          </section>
        </div>

        <div className="hd-tip" role="tooltip" ref={tipRef} />
        <div className={`hd-toast${toast.on ? ' on' : ''}`} role="status" aria-live="polite"><Check className="i" aria-hidden="true" /><span>{toast.msg}</span></div>
      </div>
    </div>
  );
}
