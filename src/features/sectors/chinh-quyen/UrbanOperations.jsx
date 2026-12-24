import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Bell, Cctv, Inbox, Siren, Square, Volume2 } from 'lucide-react';
import { PointMap } from '@/features/dashboard/PlaceMap';
import { CameraBoard, countCams } from '@/features/dashboard/CameraStatus';
import { TaskList, statusByPlace, tasksByPlace } from '@/features/dashboard/TaskList';
import { GROUPS, camGroup, taskGroup, urbanSummary } from './urbanData';
import { placeName } from '@/features/dashboard/sectors';
import { announce, stopVoice } from '@/features/dashboard/speech';
import { BTN, BTN_PLAIN, BTN_PRIMARY, FOCUS, KpiCard, Panel, PillSelect, Segments, clock } from '@/features/dashboard/parts';

const MESSAGES = [
  ['Trật tự vỉa hè', 'Đề nghị bà con không để hàng hoá, xe cộ lấn chiếm vỉa hè.'],
  ['Giữ gìn vệ sinh', 'Đề nghị bà con bỏ rác đúng nơi quy định.'],
  ['Giải tán đám đông', 'Khu vực đang quá đông người, đề nghị mọi người di chuyển để giữ lối đi chung.'],
];

/** Loa phường: chọn khu vực, chọn nội dung, phát bằng giọng đọc của máy tính. */
function SpeakerPanel({ sector, area }) {
  const [target, setTarget] = useState('');
  const [msg, setMsg] = useState(0);
  const [log, setLog] = useState([]);
  const [error, setError] = useState('');
  const place = area ?? target;
  const play = () => {
    const ok = announce(MESSAGES[msg][1]);
    setError(ok ? '' : 'Trình duyệt này không đọc được thông báo.');
    if (ok) setLog((l) => [{ at: Date.now(), name: MESSAGES[msg][0], place: place ? placeName(sector, place) : 'Toàn phường' }, ...l].slice(0, 3));
  };
  return (
    <Panel title="Loa phường" note="Phát qua loa máy tính, chưa nối loa thật">
      <div className="flex flex-col gap-3">
        <PillSelect label="Khu vực phát loa" value={place ?? ''} onChange={setTarget} options={area ? [[area, placeName(sector, area)]] : [['', 'Toàn phường'], ...sector.places.map((p) => [p.id, p.name])]} />
        <div role="radiogroup" aria-label="Nội dung thông báo" className="flex flex-col gap-2">
          {MESSAGES.map(([name, text], i) => (
            <label key={name} className={clsx('flex cursor-pointer gap-3 rounded-2xl border px-3.5 py-2.5', msg === i ? 'border-ioc-accent bg-ioc-accent-bg' : 'border-ioc-border hover:border-ioc-accent')}>
              <input type="radio" name="loa-phuong" checked={msg === i} onChange={() => setMsg(i)} className={`mt-1 h-4 w-4 accent-[var(--ioc-accent)] ${FOCUS}`} />
              <span><span className="block text-sm font-semibold text-ioc-text">{name}</span><span className="block text-sm text-ioc-muted">{text}</span></span>
            </label>
          ))}
        </div>
        <div className="flex gap-2">
          <button type="button" onClick={play} className={`${BTN} ${BTN_PRIMARY} flex-1`}><Volume2 size={16} aria-hidden />Phát thông báo</button>
          <button type="button" onClick={stopVoice} className={`${BTN} ${BTN_PLAIN}`}><Square size={14} aria-hidden />Dừng</button>
        </div>
        <div role="status" className="text-sm text-ioc-muted">
          {error && <p className="m-0 text-ioc-danger">{error}</p>}
          {log.map((x) => <p key={x.at} className="m-0 py-0.5"><span className="tabular-nums">{clock(x.at)}</span> {x.name}, {x.place}</p>)}
          {!log.length && !error && <p className="m-0">Chưa phát thông báo nào.</p>}
        </div>
      </div>
    </Panel>
  );
}

/** Dashboard An ninh đô thị, màn Điều hành: bản đồ, việc cần xử lý, camera, loa phường. */
export function UrbanOperations({ sector, demo, tasks, cams, onSpeak }) {
  const [area, setArea] = useState(null);
  const [group, setGroup] = useState('all');
  const pick = (id) => setArea((cur) => (id === cur ? null : id));
  const inGroup = useMemo(() => cams.filter((c) => group === 'all' || camGroup(c) === group), [cams, group]);
  const work = useMemo(() => tasks.filter((t) => group === 'all' || taskGroup(t) === group), [tasks, group]);
  const info = useMemo(() => tasksByPlace(work), [work]);
  const status = useMemo(() => statusByPlace(inGroup), [inGroup]);
  const here = (x) => !area || x.place === area;
  const shownCams = inGroup.filter(here); const shownWork = work.filter(here);
  const n = countCams(shownCams);
  const critical = work.find((t) => t.level === 'critical')?.place ?? null;
  const urgent = shownWork.filter((t) => t.level !== 'medium').length;
  const extra = demo.step >= 2 ? [{ topic: sector.scenario.topic, place: sector.scenario.place }] : [];
  const topics = urbanSummary('day', area, extra).topics
    .filter((t) => t.alert && (group === 'all' || taskGroup({ topic: t.key }) === group));
  const today = topics.reduce((s, t) => s + t.value, 0); const prev = topics.reduce((s, t) => s + t.prev, 0);
  const cols = 'grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]';

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <PillSelect label="Chọn khu vực" value={area ?? ''} onChange={(v) => setArea(v || null)} options={[['', `Tất cả khu vực (${sector.places.length})`], ...sector.places.map((p) => [p.id, p.name])]} />
        <Segments label="Nhóm nhiệm vụ" value={group} onChange={setGroup} items={GROUPS.map(([k, t]) => [k, t, cams.filter((c) => here(c) && (k === 'all' || camGroup(c) === k)).length])} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Camera trực tuyến" value={n.online} of={shownCams.length} icon={Cctv} bar={shownCams.length ? (n.online / shownCams.length) * 100 : 0} note={`${n.offline} mất kết nối, ${n.off} đang tắt`} />
        <KpiCard label="Chờ tiếp nhận" value={shownWork.filter((t) => t.state === 'new').length} icon={Inbox} note={`${shownWork.filter((t) => t.state !== 'new').length} việc đang xử lý`} />
        <KpiCard label="Mức cao và khẩn cấp" value={urgent} icon={Siren} tone={critical && here({ place: critical }) ? 'danger' : 'warn'} note={`Trên ${shownWork.length} việc đang mở`} />
        <KpiCard label="Cảnh báo hôm nay" value={today} icon={Bell} cur={today} prev={prev || undefined} better="down" note={`Hôm qua ${prev} cảnh báo`} />
      </div>
      <div className={`${cols} xl:h-[500px]`}>
        <Panel title="Bản đồ địa bàn" note="Bấm vào khu vực để lọc toàn trang"><PointMap places={sector.places} info={info} camStatus={status} selected={area} onSelect={pick} /></Panel>
        <TaskList sector={sector} tasks={work} filter={area} onClear={() => setArea(null)} onSpeak={onSpeak} />
      </div>
      <div className={`${cols} items-start`}>
        <CameraBoard cams={shownCams} critical={critical} focus={area} limit={6} />
        <SpeakerPanel sector={sector} area={area} />
      </div>
    </>
  );
}
