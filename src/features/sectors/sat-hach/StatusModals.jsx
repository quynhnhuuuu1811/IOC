import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, Building2, Camera, ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, CircleHelp, MapPin, Search, WifiOff, X } from 'lucide-react';
import { STATUS, byName, camStatus, countCenters, fold, lastSeen, useCenters } from './centers';

const TONES = {
  amber: 'bg-amber-50 dark:bg-amber-950/50 border-amber-200/70 dark:border-amber-800/60 text-amber-600 dark:text-amber-400',
  rose: 'bg-rose-50 dark:bg-rose-950/50 border-rose-200/70 dark:border-rose-800/60 text-rose-600 dark:text-rose-400',
};

function Rules({ title, rows, foot, down = false }) {
  const [open, setOpen] = useState(false); const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const h = (e) => { if (!ref.current?.contains(e.target)) setOpen(false); };
    const k = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } };
    document.addEventListener('mousedown', h); document.addEventListener('keydown', k, true);
    return () => { document.removeEventListener('mousedown', h); document.removeEventListener('keydown', k, true); };
  }, [open]);
  return (
    <div ref={ref} className="relative">
      {open && (
        <div className={`absolute ${down ? 'left-0 top-full mt-2.5' : 'right-0 bottom-full mb-2.5'} w-[min(420px,80vw)] p-4 rounded-[0.75rem] bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shadow-xl z-20 text-left`}>
          <div className="text-sm font-bold text-slate-900 dark:text-white mb-2.5">{title}</div>
          <ul className="m-0 list-none p-0 space-y-2 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {rows.map(([dot, name, text]) => <li key={name} className="flex items-start gap-2"><span className={`w-2 h-2 rounded-full mt-1 shrink-0 ${dot}`} aria-hidden /><div><strong className="text-slate-800 dark:text-slate-100">{name}:</strong> {text}</div></li>)}
          </ul>
          {foot && <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-700 text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{foot}</div>}
        </div>
      )}
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 font-medium transition-colors cursor-pointer"><CircleHelp size={14} aria-hidden /><span>Quy ước trạng thái</span></button>
    </div>
  );
}

/** Giải thích ba trạng thái của trung tâm; `down`: mở xuống dưới (dùng ở thanh trên cùng). */
export const CenterRules = ({ down }) => (
  <Rules down={down} title="Quy ước phân loại trạng thái trung tâm" rows={[
        [STATUS.active.dot, 'Đang hoạt động', 'Có ít nhất 1 camera đang hoạt động truyền hình ảnh.'],
        [STATUS.off.dot, 'Đang tắt', 'Hiện 0 camera hoạt động nhưng có camera hoạt động trong 7 ngày gần đây (hoặc trung tâm tạm tắt / chưa gắn camera).'],
        [STATUS.disconnected.dot, 'Mất kết nối', 'Toàn bộ camera mất kết nối liên tục trên 7 ngày.'],
      ]} foot={<><strong className="text-slate-700 dark:text-slate-200">Phân loại từng camera:</strong> Camera ngoại tuyến ≤ 7 ngày tính là Đang tắt; ngoại tuyến liên tục &gt; 7 ngày (hoặc chưa từng ghi nhận) tính là Mất kết nối.</>} />
);

/** Khung hộp thoại: tiêu đề, ô tìm, tab trạng thái, nội dung, chân. */
function Frame({ title, sub, badge, icon: Icon, tone, size, onClose, query, onQuery, placeholder, region, tabs, tab, onTab, extra, foot, rules, children }) {
  const input = useRef(null); const box = useRef(null); const close = useRef(onClose); close.current = onClose;
  useEffect(() => {
    const back = document.activeElement; const old = document.body.style.overflow; document.body.style.overflow = 'hidden'; box.current?.focus();
    const k = (e) => {
      if (e.key === 'Escape') close.current();
      if (e.key !== 'Tab') return;
      const f = [...box.current.querySelectorAll('button, input, select, [tabindex="0"]')]; const first = f[0]; const last = f.at(-1);
      if (e.shiftKey && (document.activeElement === first || document.activeElement === box.current)) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', k);
    return () => { document.body.style.overflow = old; document.removeEventListener('keydown', k); back?.focus?.(); };
  }, []);
  return createPortal(
    <div onClick={(e) => { if (e.target === e.currentTarget) onClose(); }} className="exam-modal fixed inset-0 z-[1200] flex items-center justify-center p-3 sm:p-6 bg-slate-900/55 backdrop-blur-[2px] select-text">
      <div ref={box} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} data-testid="exam-modal" className={`w-[95vw] ${size} max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 rounded-2xl shadow-2xl border border-slate-200/90 dark:border-slate-700/80 overflow-hidden outline-none`}>
        <div className="flex items-center justify-between gap-4 px-6 py-4 sm:py-5 border-b border-slate-100 dark:border-slate-800 shrink-0">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className={`w-11 h-11 rounded-[0.75rem] border flex items-center justify-center shrink-0 ${TONES[tone]}`}><Icon size={20} aria-hidden /></div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap"><h2 className="m-0 text-lg font-bold text-slate-900 dark:text-white leading-snug truncate">{title}</h2>
                {badge && <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-xs font-semibold text-blue-700 dark:text-blue-300 truncate max-w-[220px]">{badge}</span>}</div>
              <p className="m-0 text-sm text-slate-500 dark:text-slate-400 mt-0.5 truncate">{sub}</p>
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Đóng" title="Đóng" className="inline-flex items-center justify-center w-9 h-9 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"><X size={20} aria-hidden /></button>
        </div>
        <div className="flex flex-wrap items-center gap-3 px-6 py-3.5 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 shrink-0">
          <div className="relative flex-1 min-w-[220px]">
            <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" aria-hidden />
            <input ref={input} type="text" value={query} onChange={(e) => onQuery(e.target.value)} placeholder={placeholder} aria-label={placeholder} className="w-full h-10 pl-10 pr-9 rounded-[0.75rem] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 text-sm text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 transition-colors" />
            {query && <button type="button" aria-label="Xóa" onClick={() => { onQuery(''); input.current?.focus(); }} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"><X size={15} aria-hidden /></button>}
          </div>
          {region && (
            <select value={region.value} onChange={(e) => region.onChange(e.target.value)} aria-label="Lọc theo khu vực" data-testid="exam-modal-region" className="h-10 px-3.5 rounded-[0.75rem] border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/90 text-sm font-medium text-slate-700 dark:text-slate-200 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 cursor-pointer shrink-0">
              <option value="">Tất cả khu vực</option>{region.options.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
            </select>
          )}
          <div role="tablist" aria-label="Trạng thái" className="inline-flex flex-wrap items-center gap-1 p-1 rounded-[0.75rem] bg-slate-100/90 dark:bg-slate-800/90 border border-slate-200/80 dark:border-slate-700/80">
            {tabs.map(([key, label, count, dot]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => onTab(key)} className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-xs sm:text-sm transition-all cursor-pointer whitespace-nowrap ${tab === key ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white font-bold shadow-2xs border border-slate-200/80 dark:border-slate-700' : 'text-slate-600 dark:text-slate-300 font-medium hover:text-slate-900 dark:hover:text-white border border-transparent'}`}>
                {dot && <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} aria-hidden />}<span>{label}</span><span className={`font-mono tabular-nums ${tab === key ? 'text-slate-600 dark:text-slate-300' : 'text-slate-400 dark:text-slate-500'}`}>({count})</span>
              </button>
            ))}
          </div>
          {extra}
        </div>
        {children}
        <div className="flex items-center justify-between gap-4 px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/90 text-sm text-slate-500 dark:text-slate-400 shrink-0"><span>{foot}</span>{rules}</div>
      </div>
    </div>, document.body);
}

const Badge = ({ status, className }) => <span className={`inline-flex items-center rounded-full border font-semibold whitespace-nowrap shrink-0 ${STATUS[status].badge} ${className}`}><span className={`w-1.5 h-1.5 rounded-full shrink-0 ${STATUS[status].dot}`} aria-hidden /><span>{STATUS[status].label}</span></span>;

export function CentersModal({ initial, onClose, onOpen }) {
  const { centers, regions, region } = useCenters(); const [reg, setReg] = useState(region?.id ?? '');
  const [q, setQ] = useState(''); const [tab, setTab] = useState(initial);
  const found = centers.filter((c) => (!reg || c.region === reg) && fold(`${c.name} ${c.regionName} ${c.address}`).includes(fold(q))); const n = countCenters(found);
  const rows = tab === 'all' ? found : found.filter((c) => c.status === tab);
  const num = 'py-3.5 px-2.5 text-right font-mono tabular-nums'; const zero = 'text-slate-400 dark:text-slate-500 font-normal';
  const th = 'py-3.5 whitespace-nowrap';
  return (
    <Frame title="Trung tâm sát hạch đang quản lý" sub={`${centers.length} trung tâm · ${regions.length} khu vực`} region={{ value: reg, onChange: setReg, options: byName(regions) }} icon={Building2} tone="amber" size="max-w-[1360px] h-[88vh]" onClose={onClose}
      query={q} onQuery={setQ} placeholder="Tìm theo tên trung tâm..." tab={tab} onTab={setTab}
      tabs={[['all', 'Tất cả', n.total], ['active', 'Đang hoạt động', n.active, STATUS.active.dot], ['resting', 'Đang tắt', n.resting, STATUS.off.dot], ['disconnected', 'Mất kết nối', n.disconnected, STATUS.disconnected.dot]]}
      foot={`Hiển thị ${rows.length}/${centers.length} trung tâm`}
      rules={<CenterRules />}>
      <div className="flex-1 min-h-0 overflow-auto">
        <table className="w-full text-left border-collapse">
          <thead className="sticky top-0 z-10 bg-slate-50/95 dark:bg-slate-800/95 border-b border-slate-200/80 dark:border-slate-700/80">
            <tr className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              <th scope="col" className={`${th} pl-5 pr-2 w-12 text-center`}>STT</th><th scope="col" className={`${th} px-3 min-w-[220px]`}>Tên trung tâm</th><th scope="col" className={`${th} px-3 min-w-[140px]`}>Khu vực</th>
              {['Tổng camera', 'Hoạt động', 'Đang tắt', 'Mất kết nối'].map((x) => <th key={x} scope="col" className={`${th} px-2.5 text-right`}>{x}</th>)}
              <th scope="col" className={`${th} px-3`}>Hoạt động lần cuối</th><th scope="col" className={`${th} pl-3 pr-5`}>Trạng thái</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
            {rows.map((c, i) => (
              <tr key={c.id} role="button" tabIndex={0} aria-label={`${c.name}, mở Giám sát trực tiếp`} title="Bấm để lọc và mở Giám sát trực tiếp trung tâm này" onClick={() => onOpen(c)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(c); } }}
                className="group transition-colors cursor-pointer select-none hover:bg-blue-50/70 dark:hover:bg-blue-950/30 focus-visible:outline-none focus-visible:bg-blue-50/80 dark:focus-visible:bg-blue-950/40">
                <td className="py-3.5 pl-5 pr-2 text-center font-mono tabular-nums text-slate-400 dark:text-slate-500">{i + 1}</td>
                <td className="py-3.5 px-3 max-w-[320px] font-semibold text-slate-800 dark:text-slate-100"><div className="flex items-center gap-2 min-w-0"><span className="leading-snug group-hover:text-blue-700 dark:group-hover:text-blue-300 transition-colors">{c.name}</span><ArrowUpRight size={14} className="shrink-0 text-blue-500 opacity-0 group-hover:opacity-100 transition-opacity" aria-hidden /></div></td>
                <td className="py-3.5 px-3 max-w-[220px] text-slate-500 dark:text-slate-400"><span className="block truncate">{c.regionName || '—'}</span></td>
                <td className={`${num} font-semibold text-slate-700 dark:text-slate-200`}>{c.n.total}</td>
                <td className={`${num} ${c.n.active ? 'font-bold text-emerald-600 dark:text-emerald-400' : zero}`}>{c.n.active}</td>
                <td className={`${num} ${c.n.off ? 'font-bold text-slate-600 dark:text-slate-300' : zero}`}>{c.n.off}</td>
                <td className={`${num} ${c.n.disconnected ? 'font-bold text-rose-600 dark:text-rose-400' : zero}`}>{c.n.disconnected}</td>
                <td className="py-3.5 px-3 text-slate-600 dark:text-slate-300 whitespace-nowrap">{lastSeen(c.lastAt)}</td>
                <td className="py-3.5 pl-3 pr-5 whitespace-nowrap"><div className="inline-flex items-center gap-2"><Badge status={c.status} className="gap-1.5 px-3 py-1 text-xs" /><ChevronRight size={15} className="text-slate-300 dark:text-slate-600 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-all shrink-0" aria-hidden /></div></td>
              </tr>
            ))}
            {!rows.length && <tr><td colSpan={9} className="py-16 px-6 text-center text-sm text-slate-500 dark:text-slate-400">Không tìm thấy trung tâm sát hạch phù hợp.</td></tr>}
          </tbody>
        </table>
      </div>
    </Frame>
  );
}

const EMPTY = { disconnected: 'Không có camera mất kết nối liên tục trên 7 ngày.', off: 'Không có camera đang tắt trong vòng 7 ngày.', all: 'Không có camera ngoại tuyến phù hợp bộ lọc.' };

export function CamerasModal({ initial, onClose }) {
  const { scoped, regions, scopeName } = useCenters(); const [reg, setReg] = useState('');
  const [q, setQ] = useState(''); const [tab, setTab] = useState(initial); const [closed, setClosed] = useState({});
  const scope = useMemo(() => scoped.filter((c) => !reg || c.region === reg).map((c) => ({ ...c, down: c.cams.map((x) => ({ ...x, st: camStatus(x) })).filter((x) => x.st !== 'active' && fold(`${x.name} ${x.code} ${c.name}`).includes(fold(q))) })), [scoped, reg, q]);
  const count = (k) => scope.reduce((s, c) => s + c.down.filter((x) => k === 'all' || x.st === k).length, 0);
  const groups = scope.map((c) => ({ ...c, down: c.down.filter((x) => tab === 'all' || x.st === tab) })).filter((c) => c.down.length);
  const tree = byName(regions).map((r) => ({ ...r, key: `site:${r.id}`, groups: groups.filter((g) => g.region === r.id) })).filter((r) => r.groups.length);
  const keys = [...tree.map((r) => r.key), ...groups.map((g) => g.id)]; const allClosed = keys.length > 0 && keys.every((k) => closed[k]);
  const toggle = (k) => setClosed((c) => ({ ...c, [k]: !c[k] }));
  const renderCenter = (g) => {
    const open = !closed[g.id]; const lost = g.down.filter((x) => x.st === 'disconnected').length; const off = g.down.length - lost; const Chev = open ? ChevronDown : ChevronRight;
    return (
      <div key={g.id}>
        <button type="button" aria-expanded={open} onClick={() => toggle(g.id)} className="w-full flex items-center justify-between gap-3 py-2.5 px-3 rounded-[0.75rem] bg-slate-50/90 dark:bg-slate-800/65 hover:bg-slate-100/90 dark:hover:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80 transition-colors text-left cursor-pointer">
          <span className="flex items-center gap-2 min-w-0 flex-1"><Chev size={16} className="text-slate-400 shrink-0" aria-hidden /><MapPin size={14} className="text-blue-600 dark:text-blue-400 shrink-0" aria-hidden /><span className="text-sm font-bold text-slate-900 dark:text-white truncate">{g.name}</span><Badge status={g.status} className="gap-1 px-2 py-0.5 text-nano" /></span>
          <span className="flex items-center gap-2 shrink-0 text-xs font-mono tabular-nums">
            {lost > 0 && <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-200/70 dark:border-rose-800/60 font-bold">{lost} Mất kết nối</span>}
            {off > 0 && <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700 font-bold">{off} Đang tắt</span>}
          </span>
        </button>
        {open && (
          <div className="mt-1.5 ml-4 sm:ml-6 pl-3 border-l-2 border-slate-200/80 dark:border-slate-700/70 space-y-1">
            {g.down.map((x) => (
              <div key={x.key} className="flex items-center justify-between gap-3 py-2.5 px-3 rounded-[0.75rem] hover:bg-slate-50/90 dark:hover:bg-slate-800/50 transition-colors border border-transparent hover:border-slate-200/70 dark:hover:border-slate-700/60">
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <span className={`w-2 h-2 rounded-full shrink-0 ${STATUS[x.st].dot}`} aria-hidden />
                  <div className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 border ${x.st === 'disconnected' ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200/80 dark:border-rose-800/60 text-rose-600 dark:text-rose-400' : 'bg-slate-100 dark:bg-slate-800 border-slate-200/80 dark:border-slate-700 text-slate-500 dark:text-slate-400'}`}><Camera size={13} aria-hidden /></div>
                  <div className="flex items-center gap-2 flex-wrap min-w-0"><span className="text-sm font-semibold text-slate-800 dark:text-slate-100 truncate">{x.name}</span><span className="font-mono text-nano font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200/80 dark:border-slate-700">{x.code}</span></div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <div className="text-right hidden sm:block"><div className="text-nano uppercase !tracking-wider text-slate-400 dark:text-slate-500 font-semibold">Hoạt động lần cuối</div><div className="text-xs font-medium text-slate-600 dark:text-slate-300 whitespace-nowrap">{lastSeen(x.since)}</div></div>
                  <Badge status={x.st} className="gap-1.5 px-2.5 py-1 text-xs" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };
  return (
    <Frame title="Camera mất kết nối & đang tắt theo trung tâm" sub={`${count('disconnected')} camera mất kết nối (> 7 ngày) · ${count('off')} camera đang tắt (< 7 ngày)`} badge={scopeName} region={!scopeName && { value: reg, onChange: setReg, options: byName(regions) }} icon={WifiOff} tone="rose" size="max-w-[1280px] h-[86vh]" onClose={onClose}
      query={q} onQuery={setQ} placeholder="Tìm theo tên camera, mã hoặc trung tâm..." tab={tab} onTab={setTab}
      tabs={[['disconnected', 'Mất kết nối (> 7 ngày)', count('disconnected'), STATUS.disconnected.dot], ['off', 'Đang tắt (< 7 ngày)', count('off'), STATUS.off.dot], ['all', 'Tất cả ngoại tuyến', count('all')]]}
      extra={groups.length > 0 && (
        <button type="button" onClick={() => setClosed(allClosed ? {} : Object.fromEntries(keys.map((k) => [k, true])))} className="inline-flex items-center gap-1.5 h-10 px-3 rounded-[0.75rem] border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0">
          {allClosed ? <ChevronsUpDown size={14} aria-hidden /> : <ChevronsDownUp size={14} aria-hidden />}<span>{allClosed ? 'Mở rộng' : 'Thu gọn'}</span>
        </button>
      )}
      foot={`Hiển thị ${groups.reduce((s, g) => s + g.down.length, 0)} camera tại ${groups.length} trung tâm`}
      rules={<Rules title="Phân loại từng camera" rows={[[STATUS.disconnected.dot, 'Mất kết nối (> 7 ngày)', 'Camera không kết nối được liên tục trên 7 ngày hoặc chưa từng ghi nhận hoạt động.'], [STATUS.off.dot, 'Đang tắt (< 7 ngày)', 'Camera đang tắt nhưng vẫn ghi nhận hoạt động trong vòng 7 ngày gần đây.']]} />}>
      <div className="flex-1 min-h-0 overflow-auto px-6 py-4 space-y-4">
        {!groups.length && <div className="py-16 px-6 text-center flex flex-col items-center justify-center gap-2 text-slate-500 dark:text-slate-400"><Camera size={28} className="text-slate-300 dark:text-slate-600" aria-hidden /><p className="m-0 text-sm font-medium">{EMPTY[tab]}</p></div>}
        {tree.map((r) => {
          const shut = !!closed[r.key]; const Arrow = shut ? ChevronRight : ChevronDown;
          return (
            <section key={r.key} className="space-y-2">
              <button type="button" aria-expanded={!shut} onClick={() => toggle(r.key)} className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-[0.75rem] bg-slate-100/90 dark:bg-slate-800/90 hover:bg-slate-200/70 dark:hover:bg-slate-800 border border-slate-200/90 dark:border-slate-700 transition-colors text-left cursor-pointer">
                <span className="flex items-center gap-2 min-w-0"><Arrow size={16} className="text-slate-500 shrink-0" aria-hidden /><Building2 size={15} className="text-amber-600 dark:text-amber-400 shrink-0" aria-hidden /><span className="text-sm font-extrabold text-slate-900 dark:text-white truncate">{r.name}</span><span className="text-xs font-medium text-slate-500 dark:text-slate-400 whitespace-nowrap">({r.groups.length} trung tâm)</span></span>
                <span className="text-xs font-mono tabular-nums font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0">{r.groups.reduce((s, g) => s + g.down.length, 0)} camera</span>
              </button>
              {!shut && <div className="space-y-2.5 ml-3 sm:ml-4 pl-2.5 border-l-2 border-slate-200/80 dark:border-slate-700/70">{r.groups.map(renderCenter)}</div>}
            </section>
          );
        })}
      </div>
    </Frame>
  );
}
