import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, Check, Maximize2, Minimize2, PanelLeft, Save, StretchHorizontal, X } from 'lucide-react';
import clsx from 'clsx';
import { CameraPicker } from '../components/CameraPicker';
import { LiveCell } from '../components/LiveCell';
import { SelectFilter } from '../components/filters';
import { Action, IconButton } from '../components/parts';
import { notify } from '../components/Toast';
import { SIZES, clear, drop, fill, isSaved, place, readLayout, resize, saveLayout } from '../data/liveLayout';
import { pad } from '../data/mockData';
import { indexBy, useExamData } from '../data/examStore';

let kept = null; // giữ bố cục chưa lưu khi sang màn khác rồi quay lại

const clockText = () => { const d = new Date(); return `${pad(d.getDate(), 2)}/${pad(d.getMonth() + 1, 2)}/${d.getFullYear()} ${[d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => pad(n, 2)).join(':')}`; };

const STAT_BADGE = 'inline-flex h-[1.57rem] min-w-[1.71rem] shrink-0 items-center justify-center whitespace-nowrap rounded-md px-1.5 text-[11px] font-semibold leading-none tabular-nums';

/** Xem nhiều camera cùng lúc: khung đồng bộ 1:1 với trang Giám sát trực tiếp của Demo ATIN HCM */
export default function LiveScreen() {
  const db = useExamData();
  const rootRef = useRef(null);
  const [layout, setLayout] = useState(() => kept ?? readLayout(db));
  const [target, setTarget] = useState(null); // ô sẽ nhận camera được chọn tiếp theo
  const [zoom, setZoom] = useState(null); // ô đang phóng to
  const [listed, setListed] = useState(true);
  const [fit, setFit] = useState('cover');
  const [centerId, setCenterId] = useState('');
  const [areaId, setAreaId] = useState('');
  const [full, setFull] = useState(false);
  const [message, setMessage] = useState('');
  const [waiting, setWaiting] = useState([]); // camera vừa chọn nhưng chưa có ô trống
  const [time, setTime] = useState(clockText);
  const [, refresh] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setTime(clockText()), 1000);
    const onFull = () => setFull(Boolean(document.fullscreenElement) && document.fullscreenElement === rootRef.current);
    document.addEventListener('fullscreenchange', onFull);
    return () => { window.clearInterval(timer); document.removeEventListener('fullscreenchange', onFull); };
  }, []);

  useEffect(() => {
    if (!full || document.fullscreenElement) return undefined;
    const onKey = (e) => e.key === 'Escape' && setFull(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [full]);

  const rows = useMemo(() => {
    const areas = indexBy(db.areas, 'id');
    const centers = indexBy(db.centers, 'id');
    return db.cameras.map((camera) => { const area = areas[camera.areaId]; return { camera, area, center: centers[area?.centerId] }; });
  }, [db]);
  const onlineCount = useMemo(() => rows.filter((r) => r.camera.status === 'online').length, [rows]);
  const offlineCount = rows.length - onlineCount;
  const listedRows = useMemo(() => rows.filter((r) => (!centerId || r.center?.id === centerId) && (!areaId || r.area?.id === areaId)), [rows, centerId, areaId]);
  const areaOptions = db.areas.filter((a) => !centerId || a.centerId === centerId).map((a) => [a.id, a.name, centerId ? undefined : db.centers.find((c) => c.id === a.centerId)?.name]);
  const filter = (center, area) => { setCenterId(center); setAreaId(area); setListed(true); };
  const isFiltering = Boolean(centerId || areaId);
  const byId = useMemo(() => new Map(rows.map((r) => [r.camera.id, r])), [rows]);

  const { size } = layout;
  const cells = layout.cells.slice(0, size).map((id) => byId.get(id));
  const shown = new Set(cells.filter(Boolean).map((r) => r.camera.id));
  const [columns, lines] = zoom === null ? SIZES[size] : [1, 1];
  const saved = isSaved(layout);

  const say = (text, ids = []) => { setMessage(text); setWaiting(ids); };
  const change = (next) => { kept = next; setLayout(next); setTarget(null); say(''); };
  const put = (index, id) => { if (byId.has(id)) change(place(layout, index, id)); };
  const pick = (id) => {
    const index = zoom ?? target ?? (shown.has(id) ? null : cells.findIndex((r) => !r));
    if (index === null) setTarget(layout.cells.indexOf(id));
    else if (index < 0) say(`Đã đủ ${size} ô. Nhấn vào ô muốn thay rồi chọn camera.`, [id]);
    else put(index, id);
  };
  const check = (ids, on) => {
    if (on && ids.length === 1) { pick(ids[0]); return; }
    if (zoom !== null) setZoom(null);
    if (!on) { change(drop(layout, ids)); return; }
    const next = fill(layout, ids.filter((id) => !shown.has(id)));
    const left = ids.filter((id) => !next.cells.slice(0, size).includes(id));
    change(next);
    if (left.length) say(`Màn hình đã đủ ${size} ô, còn ${left.length} camera chưa hiện.`, left);
  };
  const larger = waiting.length > 0 && Object.keys(SIZES).map(Number).find((n) => n > size && (n >= shown.size + waiting.length || n === 16));
  const grow = () => { setZoom(null); change(fill(resize(layout, larger), waiting)); };
  const aim = (index) => { say(''); setTarget(target === index ? null : index); };
  const remove = (index) => { change(clear(layout, index)); setZoom(null); };
  const save = () => { saveLayout(layout); notify('Đã lưu bố cục màn hình.'); refresh((n) => n + 1); };
  const fullscreen = () => {
    const el = rootRef.current;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else if (el?.requestFullscreen) el.requestFullscreen().catch(() => setFull((f) => !f));
    else setFull((f) => !f);
  };

  return (
    <div ref={rootRef} data-live={full ? undefined : ''} className={clsx('relative flex w-full min-w-0 flex-col overflow-hidden bg-white dark:bg-ioc-panel',
      full
        ? 'fixed inset-0 z-[9999] h-screen rounded-none border-0'
        : 'rounded-2xl border border-slate-200/80 shadow-xs dark:border-ioc-border xl:h-[calc(100dvh-4rem-2rem)] xl:max-h-[calc(100dvh-4rem-2rem)] xl:min-h-[38.57rem]')}>

      {/* Thanh công cụ trên cùng — gọn sát 1 hàng như /monitoring của Demo ATIN HCM */}
      <header className={clsx('relative z-20 shrink-0 border-b border-slate-200/80 bg-white px-2.5 py-1.5 dark:border-ioc-border dark:bg-ioc-panel', full && 'hidden')}>
        <div className="flex w-full min-w-0 flex-wrap items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2 whitespace-nowrap">
            <IconButton icon={PanelLeft} label={listed ? 'Ẩn danh sách camera' : 'Mở danh sách camera'} on={listed} aria-expanded={listed} onClick={() => setListed(!listed)} />

            <span className="hidden items-center gap-1.5 text-xs sm:inline-flex" aria-label={`Trực tuyến ${onlineCount}, mất kết nối ${offlineCount}, tổng ${rows.length} camera`}>
              <span title="Trực tuyến" className={clsx(STAT_BADGE, 'border border-emerald-200/80 bg-emerald-100 text-emerald-700 dark:border-emerald-800/60 dark:bg-emerald-950/70 dark:text-emerald-300')}>{onlineCount}</span>
              <span title="Mất kết nối" className={clsx(STAT_BADGE, 'border border-rose-200/80 bg-rose-100 text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/70 dark:text-rose-300')}>{offlineCount}</span>
              <span className="inline-flex h-[1.57rem] items-center gap-1 text-xs text-slate-500 dark:text-ioc-muted">
                <span>/</span>
                <span title="Tổng số camera" className="font-semibold text-slate-700 dark:text-slate-200">{rows.length}</span>
              </span>
            </span>

            <div role="group" aria-label="Lọc danh sách camera" className="flex min-w-0 flex-wrap items-center gap-1.5">
              <SelectFilter hideLabel label="Cơ sở" value={centerId} onChange={(id) => filter(id, '')} all="Tất cả cơ sở" options={db.centers.map((c) => [c.id, c.name])} className="w-[11.5rem]" />
              <SelectFilter hideLabel label="Khu vực" value={areaId} onChange={(id) => filter(id ? db.areas.find((a) => a.id === id).centerId : centerId, id)} all="Tất cả khu vực" options={areaOptions} className="w-[13rem]" />
              {isFiltering && <Action icon={X} onClick={() => { setCenterId(''); setAreaId(''); }}>Xóa lọc</Action>}
            </div>

            <span className="hidden h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100/90 px-2.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 md:inline-flex">
              <Camera size={14} className="text-[#0284c7] dark:text-sky-400" aria-hidden />
              <span>Đang xem</span>
              <span className="min-w-5 rounded-full bg-sky-100 px-1.5 py-0.5 text-center font-mono text-[11px] font-bold tabular-nums text-sky-700 dark:bg-sky-950/70 dark:text-sky-300">{shown.size}/{size}</span>
            </span>
          </div>

          <div className="ml-auto flex shrink-0 items-center justify-end gap-1.5">
            <SelectFilter hideLabel label="Số ô hiển thị" all={null} value={size} onChange={(n) => { setZoom(null); change(resize(layout, Number(n))); }} options={Object.keys(SIZES).map((n) => [n, `${n} ô`])} className="w-[6rem]" />
            <Action icon={saved ? Check : Save} iconClassName={saved && 'text-emerald-600 dark:text-emerald-400'} title="Lưu bố cục màn hình" reason={saved && 'Bố cục hiện tại đã được lưu'} onClick={save}><span className="max-sm:hidden">{saved ? 'Đã lưu' : 'Lưu'}</span></Action>
            <IconButton icon={StretchHorizontal} label="Chế độ tỉ lệ khung hình" title={fit === 'cover' ? 'Đang lấp đầy khung (bấm để xem nguyên tỉ lệ)' : 'Đang giữ nguyên tỉ lệ (bấm để lấp đầy khung)'} on={fit === 'cover'} onClick={() => setFit((f) => (f === 'contain' ? 'cover' : 'contain'))} />
            <IconButton icon={full ? Minimize2 : Maximize2} label={full ? 'Thoát toàn màn hình' : 'Toàn màn hình'} onClick={fullscreen} />
          </div>
        </div>
      </header>

      {/* Thân trang: cột cây camera bên trái + lưới video nền đen bên phải */}
      <div className="relative flex min-h-0 flex-1 flex-col overflow-hidden xl:[flex-direction:row]">
        {!full && (
          <CameraPicker collapsed={!listed} rows={listedRows} scope={centerId + areaId} shown={shown} message={message}
            grow={larger ? { label: `Đổi sang ${larger} ô`, onClick: grow } : null} full={cells.every(Boolean)}
            onPick={pick} onCheck={check} className="max-xl:order-last max-xl:border-t" />
        )}
        <section aria-label="Màn hình giám sát" className="relative min-h-0 min-w-0 flex-1 bg-black p-1">
          <ul className="m-0 grid h-full list-none gap-1 p-0" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${lines}, minmax(0, 1fr))` }}>
            {cells.map((row, i) => (
              <LiveCell key={i} index={i} row={row} time={time} fit={fit} small={size > 9 && zoom === null} targeted={target === i} zoomed={zoom === i} hidden={zoom !== null && zoom !== i}
                onTarget={() => aim(i)} onZoom={() => { setTarget(null); setZoom(zoom === i ? null : i); }} onRemove={() => remove(i)} onDropCamera={(id) => put(i, id)} />
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
