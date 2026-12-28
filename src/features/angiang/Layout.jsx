import { Suspense, useEffect, useRef, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Menu, X, LayoutDashboard, CloudSun, Cloud, Bell, ChevronDown, CheckCheck, Clock, ExternalLink, User, Settings, Moon, Sun, LogOut, Type, Droplets, Wind, Bot, Send } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import { useTheme } from '@/lib/theme';
import { PageLoader } from '@/components/ui/Spinner';
import { ErrorBoundary } from '@/components/layout/ErrorBoundary';
import { NAV, NAV_BOTTOM, ALL_ITEMS, BASE } from './nav';
import { useDb, setDb } from './store';
import { camOf, startOfDay } from './data';
import { Btn, IconBtn, Input, Toaster, T1, T2, T3, LINE, BOX, ago, fmtFull } from './ui';

const HBTN = clsx('inline-flex h-9 items-center gap-2 rounded-lg border bg-slate-50 px-2.5 text-xs font-semibold hover:border-sky-500 dark:bg-ioc-panel2', LINE, T2);

function usePopover() {
  const [open, setOpen] = useState(false); const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const out = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); }; const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', out); document.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc); };
  }, [open]);
  return { open, setOpen, ref };
}
const POP = clsx('absolute right-0 top-11 z-50 max-w-[calc(100vw-1.5rem)] rounded-xl border bg-white shadow-xl dark:bg-ioc-panel', LINE);

/** Tấm trượt từ một cạnh màn hình */
function Drawer({ open, side, onClose, label, className, children }) {
  useEffect(() => { if (!open) return undefined; const k = (e) => e.key === 'Escape' && onClose(); document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, [open, onClose]);
  return (
    <div className={clsx('fixed inset-0 z-[199999] transition-[visibility] duration-200', !open && 'invisible')}>
      <div className={clsx('absolute inset-0 bg-black/60 transition-opacity duration-200', open ? 'opacity-100' : 'opacity-0')} onClick={onClose} aria-hidden />
      <aside aria-label={label} className={clsx('absolute inset-y-0 flex max-w-[90vw] flex-col bg-white transition-transform duration-200 dark:bg-ioc-panel', side === 'left' ? 'left-0' : 'right-0', !open && (side === 'left' ? '-translate-x-full' : 'translate-x-full'), className)}>{children}</aside>
    </div>
  );
}

const WIDE = '(min-width: 1024px)';
function useWide() {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => { const m = window.matchMedia(WIDE); const on = () => setWide(m.matches); on(); m.addEventListener('change', on); return () => m.removeEventListener('change', on); }, []);
  return wide;
}

/** Màn hình rộng: cột cố định cạnh nội dung. Màn hình hẹp: tấm trượt che nội dung */
function Sidebar({ wide, open, onClose }) {
  const { pathname } = useLocation();
  const link = ({ path, label, icon: Icon }) => (
    <NavLink key={path} to={`${BASE}/${path}`} onClick={() => !wide && pathname === `${BASE}/${path}` && onClose()}
      className={({ isActive }) => clsx('flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors', isActive ? 'bg-sky-100 font-semibold text-sky-800 dark:bg-sky-950/60 dark:text-sky-300' : ['hover:bg-slate-100 dark:hover:bg-ioc-panel2', T2])}>
      <Icon size={18} className="shrink-0" aria-hidden />{label}
    </NavLink>
  );
  const body = <>
    <nav aria-label="Danh mục" className="flex-1 space-y-4 overflow-y-auto p-3">{NAV.map((g) => <div key={g.group}><p className={clsx('mb-1 px-3 text-xs font-semibold', T3)}>{g.group}</p><div className="space-y-0.5">{g.items.map(link)}</div></div>)}</nav>
    <div className={clsx('space-y-0.5 border-t p-3', LINE)}>{NAV_BOTTOM.map(link)}<p className={clsx('px-3 pt-2 text-2xs', T3)}>v2.0.8 · Bản mô phỏng</p></div>
  </>;
  if (wide) return open && <aside id="ag-sidebar" className={clsx('flex w-64 shrink-0 flex-col border-r bg-white dark:bg-ioc-panel', LINE)}>{body}</aside>;
  return (
    <Drawer open={open} side="left" onClose={onClose} label="Danh mục" className="w-80">
      <div className={clsx('flex items-center gap-3 border-b px-4 py-3', LINE)}><Brand /><IconBtn icon={X} label="Đóng danh mục" onClick={onClose} /></div>
      {body}
    </Drawer>
  );
}
const Brand = () => <div className="flex min-w-0 flex-1 items-center gap-2.5"><span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white"><LayoutDashboard size={17} aria-hidden /></span><span className="min-w-0"><b className={clsx('block text-base font-bold', T1)}>An Giang</b><span className={clsx('block truncate text-2xs', T3)}>Màn hình điều hành IOC & Giám sát toàn diện</span></span></div>;

function Weather({ open, onClose }) {
  const h = new Date().getHours();
  const Box = ({ l, v, u }) => <div className={clsx(BOX, 'p-3')}><div className={clsx('text-xs', T3)}>{l}</div><div className={clsx('mt-0.5 text-lg font-bold', T1)}>{v} <span className={clsx('text-xs font-normal', T3)}>{u}</span></div></div>;
  return (
    <Drawer open={open} side="right" onClose={onClose} label="Thời tiết" className="w-[26rem]">
      <div className={clsx('flex items-center justify-between border-b px-5 py-3', LINE)}><h2 className={clsx('text-lg font-bold', T1)}>Thời tiết khu vực Cơ sở chính</h2><IconBtn icon={X} label="Đóng" onClick={onClose} /></div>
      <div className="flex-1 space-y-5 overflow-y-auto p-5">
        <div className="flex items-center gap-4"><Cloud size={38} className="text-sky-700 dark:text-sky-300" aria-hidden /><div><span className={clsx('text-xl font-bold', T1)}>28°C</span> <span className={clsx('text-sm', T3)}>cảm giác 31°C</span><p className={clsx('text-sm', T2)}>Có mây, nắng nhẹ</p></div></div>
        <div className="grid grid-cols-2 gap-2.5"><Box l="Độ ẩm" v="72%" /><Box l="Gió" v="12" u="km/h Đông Bắc" /><Box l="Lượng mưa" v="0,1" u="mm" /><Box l="Chỉ số UV" v="5" u="Trung bình" /></div>
        <div><h3 className={clsx('mb-2 text-sm font-bold', T1)}>6 giờ tới</h3><div className="grid grid-cols-6 gap-1.5">{[28, 28, 27, 27, 26, 25].map((t, i) => <div key={i} className={clsx(BOX, 'py-2 text-center')}><div className={clsx('text-2xs', T3)}>{String((h + i + 1) % 24).padStart(2, '0')}:00</div><Cloud size={14} className={clsx('mx-auto my-1', T3)} aria-hidden /><b className={clsx('text-sm', T1)}>{t}°</b></div>)}</div></div>
        <div><h3 className={clsx('mb-2 text-sm font-bold', T1)}>Ảnh hưởng vận hành</h3><ul className={clsx('space-y-3 text-sm', T2)}><li className="flex gap-2.5"><Droplets size={16} className="mt-0.5 shrink-0 text-sky-700 dark:text-sky-300" aria-hidden />Có khả năng mưa trong khung giờ tới, camera ngoài trời có thể giảm tầm nhìn; cân nhắc độ nhạy phát hiện chuyển động.</li><li className="flex gap-2.5"><Wind size={16} className="mt-0.5 shrink-0 text-sky-700 dark:text-sky-300" aria-hidden />Gió Đông Bắc 12 km/h, lưu ý hướng lan khói và phương án phòng cháy tại khu vực ngoài trời.</li></ul></div>
        <p className={clsx('text-xs', T3)}>Số liệu minh họa, không lấy từ trạm khí tượng.</p>
      </div>
    </Drawer>
  );
}

function Notifications() {
  const db = useDb(); const nav = useNavigate(); const { open, setOpen, ref } = usePopover(); const [only, setOnly] = useState(false);
  const all = db.events.filter((e) => e.code === 'ZONE').slice(0, 30); const unread = all.filter((e) => !db.readIds.includes(e.id)); const list = only ? unread : all;
  return (
    <div className="relative" ref={ref}>
      <button type="button" className={clsx(HBTN, 'relative !px-2')} aria-label={`Thông báo, ${unread.length} chưa đọc`} aria-expanded={open} onClick={() => setOpen(!open)}><Bell size={18} aria-hidden />{unread.length > 0 && <span className="absolute -right-1.5 -top-1.5 rounded-full bg-rose-600 px-1.5 text-2xs font-bold text-white">{unread.length}</span>}</button>
      {open && (
        <div className={clsx(POP, 'w-96 max-sm:-right-24')}>
          <div className={clsx('flex items-center justify-between border-b px-4 py-3', LINE)}><b className={clsx('text-base', T1)}>Thông báo</b><Btn variant="link" sm icon={CheckCheck} onClick={() => setDb({ readIds: all.map((e) => e.id) })}>Đã đọc tất cả</Btn></div>
          <div className={clsx('flex gap-4 border-b px-4', LINE)}>{[[false, 'Tất cả'], [true, `Chưa đọc (${unread.length})`]].map(([v, l]) => <button key={l} type="button" aria-pressed={only === v} onClick={() => setOnly(v)} className={clsx('border-b-2 py-2 text-xs font-semibold', only === v ? 'border-sky-600 text-sky-700 dark:text-sky-300' : ['border-transparent', T3])}>{l}</button>)}</div>
          <ul className="max-h-96 overflow-y-auto">{list.map((e) => (
            <li key={e.id}><button type="button" onClick={() => { setDb((s) => ({ readIds: [...new Set([...s.readIds, e.id])] })); setOpen(false); nav(`${BASE}/events?id=${e.id}`); }} className={clsx('flex w-full gap-3 border-b px-4 py-3 text-left hover:bg-slate-50 dark:hover:bg-ioc-panel2', LINE)}>
              <span className={clsx('mt-1.5 h-2 w-2 shrink-0 rounded-full', db.readIds.includes(e.id) ? 'bg-slate-300 dark:bg-slate-600' : 'bg-rose-600')} /><span className="min-w-0 flex-1"><span className={clsx('block text-sm font-medium', T1)}>Phát hiện xâm nhập vùng cấm “AG01_CUA” tại {camOf(db, e.cam)?.name}</span><span className={clsx('mt-0.5 flex items-center gap-1 text-xs', T3)}><Clock size={12} aria-hidden />{fmtFull(e.t)} ({ago(e.t)})</span></span><ExternalLink size={14} className={clsx('mt-1 shrink-0', T3)} aria-hidden />
            </button></li>))}{!list.length && <li className={clsx('py-8 text-center text-sm', T3)}>Không có thông báo chưa đọc</li>}</ul>
        </div>
      )}
    </div>
  );
}

const SIZES = [['SM', 13], ['BASE', 14], ['LG', 15], ['XL', 16]];
function UserMenu() {
  const { logout } = useAuth(); const nav = useNavigate(); const { dark, toggle } = useTheme(); const { open, setOpen, ref } = usePopover(); const [size, setSize] = useState(14);
  useEffect(() => { document.documentElement.style.fontSize = `${size}px`; return () => { document.documentElement.style.fontSize = ''; }; }, [size]);
  const Item = ({ icon: Icon, children, ...p }) => <button type="button" {...p} className={clsx('flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium hover:bg-slate-100 dark:hover:bg-ioc-panel2', T2, p.className)}><Icon size={16} aria-hidden />{children}</button>;
  return (
    <div className="relative" ref={ref}>
      <button type="button" className={HBTN} aria-expanded={open} aria-label="Tài khoản Quản trị An Giang" onClick={() => setOpen(!open)}><span className="flex h-6 w-6 items-center justify-center rounded-md border border-sky-200 bg-sky-100 font-bold text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300">Q</span><span className="max-lg:hidden">Quản trị An Giang</span><ChevronDown size={14} aria-hidden /></button>
      {open && (
        <div className={clsx(POP, 'w-64 p-2')}>
          <Item icon={User} onClick={() => { setOpen(false); nav(`${BASE}/system?tab=me`); }}>Thông tin cá nhân</Item>
          <Item icon={Settings} onClick={() => { setOpen(false); nav(`${BASE}/system?tab=alerts`); }}>Cài đặt cảnh báo</Item>
          <Item icon={dark ? Sun : Moon} onClick={toggle}>{dark ? 'Giao diện sáng' : 'Giao diện tối'}</Item>
          <div className="px-3 py-2"><p className={clsx('mb-1.5 flex items-center gap-2.5 text-sm font-medium', T2)}><Type size={16} aria-hidden />Cỡ chữ</p><div className="grid grid-cols-4 gap-1">{SIZES.map(([l, v]) => <button key={l} type="button" aria-pressed={size === v} onClick={() => setSize(v)} className={clsx('h-7 rounded-md border text-2xs font-semibold', size === v ? 'border-sky-600 bg-sky-600 text-white' : [LINE, T2])}>{l}</button>)}</div></div>
          <div className={clsx('mt-1 border-t pt-1', LINE)}><Item icon={LogOut} onClick={logout} className="!text-rose-700 dark:!text-rose-300">Đăng xuất</Item></div>
        </div>
      )}
    </div>
  );
}

function Assistant() {
  const db = useDb(); const [open, setOpen] = useState(false); const [q, setQ] = useState(''); const [msgs, setMsgs] = useState([]);
  const today = db.events.filter((e) => e.t >= startOfDay()); const online = db.cams.filter((c) => c.status === 'online').length;
  const ASK = [['Có bao nhiêu camera đang hoạt động?', /camera/i, () => `${online}/${db.cams.length} camera đang hoạt động.`], ['Hôm nay có bao nhiêu sự kiện?', /sự kiện|cảnh báo/i, () => `Hôm nay có ${today.length} sự kiện, trong đó ${today.filter((e) => e.sev === 'high').length} sự kiện mức cao.`], ['Ổ đĩa còn trống bao nhiêu?', /đĩa|lưu trữ|dung lượng/i, () => 'Ổ ghi hình đã dùng 88%, còn trống 1 TB.']];
  const send = (text) => { if (!text.trim()) return; const a = ASK.find((x) => x[1].test(text)); setMsgs((m) => [...m, [1, text], [0, a ? a[2]() : 'Bản mô phỏng chỉ trả lời được câu hỏi về camera, sự kiện và lưu trữ.']]); setQ(''); };
  return (
    <div className="fixed bottom-4 right-4 z-40">
      {open && (
        <div role="dialog" aria-label="Trợ lý ảo" className={clsx('mb-3 flex h-96 w-80 max-w-[calc(100vw-2rem)] flex-col rounded-xl border bg-white shadow-xl dark:bg-ioc-panel', LINE)}>
          <div className={clsx('flex items-center justify-between border-b px-4 py-2.5', LINE)}><b className={clsx('text-base', T1)}>Trợ lý ảo</b><IconBtn icon={X} label="Đóng trợ lý" className="!border-0" onClick={() => setOpen(false)} /></div>
          <div className="flex-1 space-y-2 overflow-y-auto p-3 text-sm">{!msgs.length && ASK.map(([t]) => <button key={t} type="button" onClick={() => send(t)} className={clsx(BOX, 'block w-full px-3 py-2 text-left hover:border-sky-500', T2)}>{t}</button>)}{msgs.map(([me, t], i) => <p key={i} className={clsx('w-fit max-w-[85%] rounded-xl px-3 py-2', me ? 'ml-auto bg-sky-600 text-white' : ['bg-slate-100 dark:bg-ioc-panel2', T1])}>{t}</p>)}</div>
          <form className={clsx('flex gap-2 border-t p-2.5', LINE)} onSubmit={(e) => { e.preventDefault(); send(q); }}><Input aria-label="Câu hỏi" placeholder="Nhập câu hỏi..." value={q} onChange={(e) => setQ(e.target.value)} /><Btn variant="primary" type="submit" icon={Send} aria-label="Gửi" /></form>
        </div>
      )}
      <button type="button" aria-label="Trợ lý ảo" title="Trợ lý ảo" aria-expanded={open} onClick={() => setOpen(!open)} className="ml-auto flex h-12 w-12 items-center justify-center rounded-full bg-sky-600 text-white shadow-lg hover:bg-sky-700"><Bot size={24} aria-hidden /></button>
    </div>
  );
}

function HeaderTabs({ item, className }) {
  const [sp, set] = useSearchParams(); const cur = sp.get('tab') ?? item.tabs[0][0]; const ref = useRef(null);
  useEffect(() => { ref.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [cur]);
  return (
    <div ref={ref} className={clsx('min-w-0 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', className)}><div className={clsx('flex w-max rounded-lg border bg-slate-50 p-0.5 dark:bg-ioc-panel2', LINE)}>
      {item.tabs.map(([k, l, Icon]) => <button key={k} type="button" aria-current={k === cur ? 'page' : undefined} onClick={() => set({ tab: k })} className={clsx('inline-flex h-8 items-center gap-1.5 whitespace-nowrap rounded-md border px-2.5 text-sm font-semibold', k === cur ? 'border-sky-600 bg-sky-50 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300' : ['border-transparent hover:bg-white dark:hover:bg-ioc-panel', T2])}><Icon size={14} className={clsx(item.tabs.length > 9 && 'xl:max-[1599px]:hidden')} aria-hidden />{l}</button>)}
    </div></div>
  );
}

export default function AnGiangLayout() {
  const wide = useWide(); const [dock, setDock] = useState(true); const [drawer, setDrawer] = useState(false); const [wx, setWx] = useState(false); const { pathname } = useLocation(); const main = useRef(null);
  const item = ALL_ITEMS.find((i) => pathname === `${BASE}/${i.path}`) ?? ALL_ITEMS[0];
  useEffect(() => { setDrawer(false); main.current?.scrollTo(0, 0); document.title = `${item.title} · An Giang`; }, [pathname, item.title]);
  return (
    <div className={clsx('flex h-screen flex-col bg-bg dark:bg-ioc-bg', T1)}>
      <header className={clsx('relative z-30 shrink-0 border-b bg-white dark:bg-ioc-panel', LINE)}>
        <div className="flex h-14 items-center gap-3 px-4 max-md:px-2.5">
          <IconBtn icon={Menu} label={wide && dock ? 'Đóng danh mục' : 'Mở danh mục'} aria-expanded={wide ? dock : drawer} size={19} className="!h-9 !w-9" onClick={() => (wide ? setDock(!dock) : setDrawer(true))} />
          <div className="flex min-w-0 flex-1 items-center">
            {item.path === 'dashboard' ? <><h1 className="sr-only">Dashboard</h1><Brand /></> : <h1 className={clsx('truncate text-lg font-bold', item.tabs && 'xl:sr-only')}>{item.title}</h1>}
            {item.tabs && <HeaderTabs item={item} className="hidden xl:block" />}
          </div>
          <button type="button" className={clsx(HBTN, 'max-sm:!px-2')} aria-label="Thời tiết 28°C, Cơ sở chính" onClick={() => setWx(true)}><CloudSun size={17} className="text-amber-700 dark:text-amber-300" aria-hidden /><span className="max-sm:hidden">28°C · Cơ sở chính</span></button>
          <Notifications /><UserMenu />
        </div>
        {item.tabs && <HeaderTabs item={item} className="px-2.5 pb-2 xl:hidden" />}
      </header>
      <div className="flex min-h-0 flex-1">
        <Sidebar wide={wide} open={wide ? dock : drawer} onClose={() => setDrawer(false)} />
        <main ref={main} className="min-w-0 flex-1 overflow-y-auto p-4 max-md:p-2.5"><ErrorBoundary key={pathname}><Suspense fallback={<PageLoader />}><Outlet /></Suspense></ErrorBoundary></main>
      </div>
      <Weather open={wx} onClose={() => setWx(false)} /><Assistant /><Toaster />
    </div>
  );
}
