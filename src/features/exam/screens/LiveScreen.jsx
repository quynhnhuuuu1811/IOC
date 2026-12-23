import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, LayoutGrid, Maximize, PanelLeft, Save } from 'lucide-react';
import clsx from 'clsx';
import { CameraPicker } from '../components/CameraPicker';
import { LiveCell } from '../components/LiveCell';
import { Action, IconButton, PANEL, Pill, SELECT } from '../components/parts';
import { notify } from '../components/Toast';
import { Select } from '../components/Select';
import { SIZES, clear, drop, fill, isSaved, place, readLayout, resize, saveLayout } from '../data/liveLayout';
import { pad } from '../data/mockData';
import { indexBy, useExamData } from '../data/examStore';

let kept = null; // giữ bố cục chưa lưu khi sang màn khác rồi quay lại

const clockText = () => { const d = new Date(); return `${pad(d.getDate(), 2)}/${pad(d.getMonth() + 1, 2)}/${d.getFullYear()} ${[d.getHours(), d.getMinutes(), d.getSeconds()].map((n) => pad(n, 2)).join(':')}`; };

/** Xem nhiều camera cùng lúc: danh sách camera bên trái, lưới ô bên phải */
export default function LiveScreen({ page }) {
  const db = useExamData();
  const wall = useRef(null);
  const [layout, setLayout] = useState(() => kept ?? readLayout(db));
  const [target, setTarget] = useState(null); // ô sẽ nhận camera được chọn tiếp theo
  const [zoom, setZoom] = useState(null); // ô đang phóng to
  const [listed, setListed] = useState(true);
  const [centerId, setCenterId] = useState('');
  const [areaId, setAreaId] = useState('');
  const [full, setFull] = useState(false);
  const [message, setMessage] = useState('');
  const [waiting, setWaiting] = useState([]); // camera vừa chọn nhưng chưa có ô trống
  const [time, setTime] = useState(clockText);
  const [, refresh] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => setTime(clockText()), 1000);
    const onFull = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFull);
    return () => { window.clearInterval(timer); document.removeEventListener('fullscreenchange', onFull); };
  }, []);

  const rows = useMemo(() => {
    const areas = indexBy(db.areas, 'id');
    const centers = indexBy(db.centers, 'id');
    return db.cameras.map((camera) => { const area = areas[camera.areaId]; return { camera, area, center: centers[area?.centerId] }; });
  }, [db]);
  // Hai ô lọc trên đầu chỉ thu gọn danh sách camera, các ô đang xem giữ nguyên
  const listedRows = useMemo(() => rows.filter((r) => (!centerId || r.center?.id === centerId) && (!areaId || r.area?.id === areaId)), [rows, centerId, areaId]);
  const areaOptions = db.areas.filter((a) => !centerId || a.centerId === centerId).map((a) => [a.id, a.name, centerId ? undefined : db.centers.find((c) => c.id === a.centerId)?.name]);
  const filter = (center, area) => { setCenterId(center); setAreaId(area); setListed(true); };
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
    if (index === null) setTarget(layout.cells.indexOf(id)); // camera đã có trên màn hình thì chỉ ra ô của nó
    else if (index < 0) say(`Đã đủ ${size} ô. Nhấn vào ô muốn thay rồi chọn camera.`, [id]);
    else put(index, id);
  };
  /** Tích, bỏ tích một camera hoặc cả nhóm. Hết ô trống thì đưa vào vừa đủ rồi báo số camera chưa hiện. */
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
  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : wall.current.requestFullscreen());

  return (
    <div className="flex flex-col gap-3 xl:h-[calc(100dvh-88px)] xl:min-h-[560px]">
      <header className={clsx(PANEL, 'flex flex-wrap items-center justify-between gap-3 px-4 py-2.5')}>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-[18px] font-semibold tracking-tight text-ink">{page.label}</h1>
          <Pill tone={shown.size ? 'success' : 'neutral'}>Đang xem {shown.size}/{size} ô</Pill>
          <div role="group" aria-label="Lọc danh sách camera" className="flex flex-wrap items-center gap-2 max-sm:w-full">
            <Select aria-label="Cơ sở" value={centerId} onChange={(id) => filter(id, '')} options={[['', 'Tất cả cơ sở'], ...db.centers.map((c) => [c.id, c.name])]} className={clsx(SELECT, '!h-9 w-[150px] !py-0 max-sm:flex-1')} />
            <Select aria-label="Khu vực" value={areaId} onChange={(id) => filter(id ? db.areas.find((a) => a.id === id).centerId : centerId, id)} options={[['', 'Tất cả khu vực'], ...areaOptions]} className={clsx(SELECT, '!h-9 w-[180px] !py-0 max-sm:flex-1')} />
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-2 text-[13px] text-ink-soft" title="Thiết lập màn hình"><LayoutGrid size={16} aria-hidden /><span className="max-[1439px]:hidden">Thiết lập màn hình</span>
            <Select aria-label="Thiết lập màn hình" value={size} onChange={(n) => { setZoom(null); change(resize(layout, Number(n))); }} options={Object.keys(SIZES).map((n) => [n, `${n} ô`])} className={clsx(SELECT, '!h-9 !py-0')} />
          </div>
          <Action icon={saved ? Check : Save} reason={saved ? 'Bố cục này đã được lưu.' : null} onClick={save}>{saved ? 'Đã lưu' : 'Lưu'}</Action>
          <IconButton icon={Maximize} label="Toàn màn hình" onClick={fullscreen} />
          <IconButton icon={PanelLeft} label={listed ? 'Ẩn danh sách camera' : 'Hiện danh sách camera'} aria-pressed={listed} onClick={() => setListed(!listed)} />
        </div>
      </header>
      <div className={clsx('grid min-h-0 flex-1 gap-3', listed && 'xl:grid-cols-[340px_minmax(0,1fr)]')}>
        {listed && <CameraPicker rows={listedRows} scope={centerId + areaId} shown={shown} message={message} grow={larger ? { label: `Đổi sang ${larger} ô`, onClick: grow } : null} full={cells.every(Boolean)} onPick={pick} onCheck={check} className="max-xl:order-last" />}
        <section ref={wall} aria-label="Màn hình giám sát" className={clsx('relative min-h-0 min-w-0 bg-[#050a14] p-1.5', !full && 'rounded-xl')}>
          <ul className="grid h-full gap-1.5" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridTemplateRows: `repeat(${lines}, minmax(0, 1fr))` }}>
            {cells.map((row, i) => (
              <LiveCell key={i} index={i} row={row} time={time} small={size > 9 && zoom === null} targeted={target === i} zoomed={zoom === i} hidden={zoom !== null && zoom !== i}
                onTarget={() => aim(i)} onZoom={() => { setTarget(null); setZoom(zoom === i ? null : i); }} onRemove={() => remove(i)} onDropCamera={(id) => put(i, id)} />
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
