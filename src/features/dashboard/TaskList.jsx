import clsx from 'clsx';
import { Volume2 } from 'lucide-react';
import { placeName } from './sectors';
import { acceptTask, finishTask } from './demoState';
import { BTN, BTN_PLAIN, BTN_PRIMARY, FOCUS, Panel, agoText, useNow } from './parts';

/** Việc của lĩnh vực, lọc theo vị trí. Trên màn rộng danh sách tự cuộn theo chiều cao hàng. */
export function TaskList({ sector, tasks, filter, onClear, onSpeak }) {
  const now = useNow();
  const shown = filter ? tasks.filter((t) => t.place === filter) : tasks;
  return (
    <Panel title={filter ? `Việc tại ${placeName(sector, filter)}` : 'Việc cần xử lý'} className="lg:min-h-0 [&>div]:-mx-2 [&>div]:overflow-y-auto [&>div]:px-2"
      aside={filter ? <button type="button" onClick={onClear} className={`cursor-pointer rounded px-1 py-1.5 text-sm font-semibold text-ioc-accent hover:underline ${FOCUS}`}>Xem tất cả</button> : <span className="text-sm tabular-nums text-ioc-muted">{tasks.length} việc</span>}>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {shown.map((t) => (
          <li key={t.id} className={clsx('rounded-2xl border p-3.5', t.level === 'critical' ? 'border-ioc-danger bg-ioc-danger-bg' : 'border-ioc-border')}>
            <div className="flex justify-between gap-3 text-sm">
              <span className={clsx(t.level === 'critical' ? 'font-semibold text-ioc-danger' : t.level === 'high' ? 'font-semibold text-ioc-warn' : 'text-ioc-muted')}>{{ critical: 'Khẩn cấp', high: 'Mức cao', medium: 'Trung bình' }[t.level]}</span>
              <span className="text-ioc-muted">{agoText(t.at, now)}</span>
            </div>
            <p className="m-0 mt-0.5 text-base font-semibold leading-snug text-ioc-text">{t.title}</p>
            <p className="m-0 text-sm text-ioc-muted">{placeName(sector, t.place)}. {t.state === 'new' ? 'Chưa có người nhận' : `${t.owner} đang xử lý`}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {t.state === 'new' ? <button type="button" onClick={() => acceptTask(sector.id, t.id)} className={`${BTN} ${BTN_PRIMARY}`}>Tiếp nhận</button>
                : <button type="button" onClick={() => finishTask(sector.id, t.id)} className={`${BTN} ${BTN_PLAIN}`}>Đánh dấu xong</button>}
              {t.level === 'critical' && <button type="button" onClick={onSpeak} className={`${BTN} ${BTN_PLAIN}`}><Volume2 size={15} aria-hidden />Phát loa</button>}
            </div>
          </li>
        ))}
        {!shown.length && <li className="py-6 text-center text-sm text-ioc-muted">Không có việc nào đang chờ.</li>}
      </ul>
    </Panel>
  );
}

/** Gom việc theo vị trí cho bản đồ: { [vị trí]: { count, critical } } */
export function tasksByPlace(tasks) {
  const m = {};
  tasks.forEach((t) => { m[t.place] = { count: (m[t.place]?.count ?? 0) + 1, critical: m[t.place]?.critical || t.level === 'critical' }; });
  return m;
}
/** Một vị trí có nhiều camera: chỉ cần một chiếc còn hình thì coi là có hình. */
export const statusByPlace = (cams) => cams.reduce((m, c) => ({ ...m, [c.place]: m[c.place] === 'online' ? 'online' : c.status }), {});
