import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { RefreshCw, VideoOff } from 'lucide-react';
import { LiveViewModal } from '@/features/monitoring/components/LiveViewModal';
import { SECTORS, cameraScene, camerasOf, placeName } from './sectors';
import { sectorUrl } from './sectorChoice';
import { setCamera } from './demoState';
import { Ring, RingLegend } from './charts';
import { BTN, BTN_PLAIN, FOCUS, Panel, Segments, Switch, agoText, useNow } from './parts';

export const CAM_LABEL = { online: 'Trực tuyến', offline: 'Mất kết nối', off: 'Đang tắt' };
export const CAM_COLOR = { online: 'var(--ioc-ok)', offline: 'var(--ioc-danger)', off: 'var(--ioc-off)' };

/** Camera của các lĩnh vực kèm trạng thái hiện tại. */
export function useCameras(state, sectors) {
  return useMemo(() => sectors.flatMap((x) => camerasOf(x).map((c) => ({ ...c, ...state[x.id].cams[c.key] }))), [state, sectors]);
}
export const countCams = (cams) => cams.reduce((m, c) => ({ ...m, [c.status]: m[c.status] + 1 }), { online: 0, offline: 0, off: 0 });

/** Tổng quan: vòng trạng thái + danh sách camera đang không có hình. */
export function CameraSummary({ state, className }) {
  const now = useNow();
  const cams = useCameras(state, SECTORS);
  const n = countCams(cams);
  const down = cams.filter((c) => c.status !== 'online');
  const rows = Object.keys(CAM_LABEL).map((k) => ({ name: CAM_LABEL[k], value: n[k], color: CAM_COLOR[k] }));
  return (
    <Panel title="Trạng thái camera" className={className} aside={<Link to="/devices" className={`${BTN} ${BTN_PLAIN} !h-9`}>Quản lý</Link>}>
      <div className="grid items-center gap-x-5 sm:grid-cols-[150px_1fr]">
        <Ring rows={rows} center={`${n.online}/${cams.length}`} caption="trực tuyến" size={150} />
        <RingLegend rows={rows} />
      </div>
      <h3 className="m-0 mt-5 text-sm font-semibold text-ioc-text">Camera không có hình</h3>
      <ul className="m-0 mt-1 list-none p-0">
        {down.slice(0, 4).map((c) => (
          <li key={c.key}>
            <Link to={sectorUrl(c.sector.id)} className={`flex min-h-[44px] items-center gap-2.5 rounded-lg text-sm hover:text-ioc-accent ${FOCUS}`}>
              <VideoOff size={16} className={clsx('shrink-0', c.status === 'offline' ? 'text-ioc-danger' : 'text-ioc-off')} aria-hidden />
              <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{c.name}</span><span className="block truncate text-ioc-muted">{c.sector.name}</span></span>
              <span className="text-right"><span className={clsx('block', c.status === 'offline' ? 'text-ioc-danger' : 'text-ioc-muted')}>{CAM_LABEL[c.status]}</span><span className="block text-ioc-muted">{agoText(c.since, now)}</span></span>
            </Link>
          </li>
        ))}
        {!down.length && <li className="py-2 text-sm text-ioc-muted">Tất cả camera đang có hình.</li>}
      </ul>
      {down.length > 4 && <p className="m-0 text-sm text-ioc-muted">Và {down.length - 4} camera khác.</p>}
    </Panel>
  );
}

function Tile({ cam, alert, onOpen, now }) {
  const on = cam.status === 'online';
  const id = cam.sector.id;
  return (
    <li className={clsx('flex flex-col overflow-hidden rounded-2xl border bg-ioc-panel', alert ? 'border-ioc-danger outline outline-1 outline-ioc-danger' : 'border-ioc-border')}>
      <div className="relative aspect-[16/8] w-full bg-ioc-panel2">
        {on ? (
          <button type="button" onClick={onOpen} aria-label={`Xem ${cam.name}`} className={`block h-full w-full cursor-pointer ${FOCUS}`}>
            <img src={cameraScene(cam.scene, alert)} alt="" className="h-full w-full object-cover" />
          </button>
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1 text-sm text-ioc-muted">
            <VideoOff size={22} aria-hidden />{cam.status === 'off' ? 'Camera đang tắt' : 'Không nhận được tín hiệu'}
          </div>
        )}
        <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1.5 rounded-full bg-ioc-panel px-2.5 py-0.5 text-sm font-semibold text-ioc-text">
          <span className="h-2 w-2 rounded-full" style={{ background: alert ? 'var(--ioc-danger)' : CAM_COLOR[cam.status] }} aria-hidden />{alert ? 'Có sự cố' : CAM_LABEL[cam.status]}
        </span>
      </div>
      <div className="flex items-center gap-2 px-3 py-2">
        <div className="min-w-0 flex-1">
          <p className="m-0 truncate text-sm font-semibold text-ioc-text">{cam.name}</p>
          <p className="m-0 truncate text-sm text-ioc-muted">{on ? `${cam.code}, ${placeName(cam.sector, cam.place)}` : `Từ ${agoText(cam.since, now).toLowerCase()}`}</p>
        </div>
        {cam.status === 'offline' ? (
          <button type="button" onClick={() => setCamera(id, cam.key, 'online')} aria-label={`Kết nối lại ${cam.name}`} title="Kết nối lại" className={`${BTN} ${BTN_PLAIN} !w-10 !px-0`}><RefreshCw size={16} aria-hidden /></button>
        ) : (
          <Switch on={on} label={`Bật tắt ${cam.name}`} onChange={(v) => setCamera(id, cam.key, v ? 'online' : 'off')} />
        )}
      </div>
    </li>
  );
}

/** Màn điều hành: toàn bộ camera của lĩnh vực, lọc theo trạng thái, bật tắt từng chiếc. */
export function CameraBoard({ cams, critical, focus, className, limit = Infinity }) {
  const [all, setAll] = useState(false);
  const now = useNow();
  const [filter, setFilter] = useState('all');
  const [open, setOpen] = useState(null);
  const n = countCams(cams);
  const first = critical ?? focus;
  const shown = cams.filter((c) => filter === 'all' || c.status === filter).sort((a, b) => (b.place === first) - (a.place === first));
  const alertKey = cams.find((c) => c.place === critical && c.status === 'online')?.key;
  return (
    <Panel title="Camera" note={`${n.online}/${cams.length} trực tuyến, hình minh hoạ`} className={className}
      aside={<Segments label="Lọc camera theo trạng thái" value={filter} onChange={setFilter} items={[['all', 'Tất cả', cams.length], ...Object.entries(CAM_LABEL).map(([k, t]) => [k, t, n[k]])]} />}>
      <ul className="m-0 grid list-none gap-3 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {shown.slice(0, all ? undefined : limit).map((c) => {
          const alert = c.key === alertKey;
          return <Tile key={c.key} cam={c} alert={alert} now={now} onOpen={() => setOpen({ id: c.key, code: c.code, name: c.name, area_name: c.sector.place, status: 'ONLINE', snapshot_url: cameraScene(c.scene, alert) })} />;
        })}
      </ul>
      {shown.length > limit && <div className="mt-4 flex justify-center"><button type="button" onClick={() => setAll(!all)} className={`${BTN} ${BTN_PLAIN}`}>{all ? 'Thu gọn' : `Xem tất cả ${shown.length} camera`}</button></div>}
      {!shown.length && <p className="m-0 py-6 text-center text-sm text-ioc-muted">Không có camera nào ở trạng thái này.</p>}
      <LiveViewModal camera={open} onClose={() => setOpen(null)} />
    </Panel>
  );
}
