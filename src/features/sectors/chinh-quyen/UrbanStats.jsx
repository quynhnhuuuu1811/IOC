import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Activity, Bell, Cctv, CircleCheck, Table2 } from 'lucide-react';
import { countCams } from '@/features/dashboard/CameraStatus';
import { Legend, Meters, Ring, RingLegend, SeriesBars } from '@/features/dashboard/charts';
import { CLOSED_TODAY, RANGES, TOPICS, topicOf, urbanSummary } from './urbanData';
import { placeName } from '@/features/dashboard/sectors';
import { BTN, BTN_PLAIN, CARD, Delta, FOCUS, IconDot, KpiCard, Panel, PillSelect, Segments, agoText, useNow } from '@/features/dashboard/parts';

const opened = Date.now();
const fmt = (v) => v.toLocaleString('vi-VN');
const PREV = { day: 'Hôm qua', week: '7 ngày trước đó', month: '30 ngày trước đó' };
const add = (list, k = 'value') => list.reduce((s, x) => s + x[k], 0);

/** Thẻ chuyên đề, đồng thời là nút lọc toàn trang. */
function TopicCard({ t, on, dim, range, onClick }) {
  return (
    <button type="button" aria-pressed={on} onClick={onClick}
      className={clsx('flex cursor-pointer flex-col items-start p-4 text-left transition-colors', CARD, FOCUS, on ? '!border-ioc-accent !bg-ioc-accent-bg' : 'hover:border-ioc-accent', dim && 'opacity-60')}>
      <span className="flex w-full items-center gap-2.5"><IconDot icon={t.icon} /><span className="min-w-0"><span className="block truncate text-sm font-semibold text-ioc-text">{t.name}</span><span className="block truncate text-sm text-ioc-muted">{t.hint}</span></span></span>
      <span className="mt-2 flex flex-wrap items-center gap-2"><span className="text-xl font-semibold tabular-nums text-ioc-text">{fmt(t.value)}</span>{t.prev > 0 && <Delta cur={t.value} prev={t.prev} better={t.alert ? 'down' : undefined} />}</span>
      <span className="text-sm text-ioc-muted">{PREV[range]} {fmt(t.prev)}</span>
    </button>
  );
}

/** Dashboard An ninh đô thị, màn Số liệu. Tách cảnh báo (cần xử lý) khỏi lượt nhận diện. */
export function UrbanStats({ sector, demo, cams }) {
  const now = useNow();
  const [range, setRange] = useState('day');
  const [area, setArea] = useState(null);
  const [topic, setTopic] = useState(null);
  const [mode, setMode] = useState('alert');
  const [table, setTable] = useState(false);
  const [spot, setSpot] = useState('hot');

  const d = useMemo(() => urbanSummary(range, area, demo.step >= 2 ? [{ topic: sector.scenario.topic, place: sector.scenario.place }] : []), [range, area, demo.step, sector]);
  const picked = topic ? topicOf(topic) : null;
  const match = (x) => (!area || x.place === area) && (!topic || x.topic === topic);
  const chosen = d.topics.filter((t) => !topic || t.key === topic);
  const alerts = chosen.filter((t) => t.alert);
  const total = add(alerts); const open = demo.tasks.filter(match).length;
  const rate = total ? Math.round(((total - open) / total) * 100) : null;
  const own = cams.filter((c) => !area || c.place === area); const n = countCams(own);
  // Chọn một chuyên đề thì biểu đồ tự theo loại của chuyên đề đó
  const kind = picked ? (picked.alert ? 'alert' : 'flow') : mode;
  const series = d.topics.filter((t) => !!t.alert === (kind === 'alert') && (!topic || t.key === topic));
  const share = d.topics.filter((t) => t.alert).map((t) => ({ name: t.name, value: t.value, color: t.color }));
  const hot = d.byArea((topic ? [topic] : TOPICS.filter((t) => t.alert).map((t) => t.key))).map((x) => ({ ...x, name: placeName(sector, x.id) })).sort((a, b) => b.value - a.value);
  const infra = sector.places.map((p) => { const c = cams.filter((x) => x.place === p.id); const on = countCams(c).online; return { name: p.name, value: (on / c.length) * 100, text: `${on}/${c.length}` }; });
  const list = [
    ...demo.tasks.map((t) => ({ ...t, status: t.state === 'new' ? 'Chờ tiếp nhận' : 'Đang xử lý' })),
    ...demo.closed.map((t) => ({ ...t, status: 'Đã xử lý' })),
    ...CLOSED_TODAY.map((t) => ({ ...t, at: opened - t.ago * 60e3, status: 'Đã xử lý' })),
  ].filter(match);
  const cols = 'grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]';
  const cell = 'whitespace-nowrap border-t border-ioc-border px-3 py-2 text-right text-sm tabular-nums text-ioc-text';

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <PillSelect label="Chọn khu vực" value={area ?? ''} onChange={(v) => setArea(v || null)} options={[['', `Tất cả khu vực (${sector.places.length})`], ...sector.places.map((p) => [p.id, p.name])]} />
        <Segments label="Kỳ thống kê" value={range} onChange={setRange} items={RANGES} />
        {picked && <button type="button" onClick={() => setTopic(null)} className={`${BTN} ${BTN_PLAIN} !h-9`}>Bỏ lọc {picked.name}</button>}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label={picked ? picked.name : 'Tổng sự kiện AI'} value={fmt(add(chosen))} icon={Activity} cur={add(chosen)} prev={add(chosen, 'prev') || undefined} better={picked?.alert ? 'down' : undefined} note={`${PREV[range]} ${fmt(add(chosen, 'prev'))}`} />
        <KpiCard label="Cảnh báo an ninh trật tự" value={fmt(total)} icon={Bell} cur={total} prev={add(alerts, 'prev') || undefined} better="down" note={picked && !picked.alert ? 'Chuyên đề này chỉ thống kê lượt' : `${PREV[range]} ${fmt(add(alerts, 'prev'))}`} />
        <KpiCard label="Tỉ lệ đã xử lý" value={rate == null ? '--' : `${rate}%`} icon={CircleCheck} bar={rate ?? 0} note={rate == null ? 'Không có cảnh báo' : `${fmt(total - open)} đã xử lý, ${open} đang mở`} />
        <KpiCard label="Camera địa bàn" value={n.online} of={own.length} icon={Cctv} bar={(n.online / own.length) * 100} note={`${n.offline} mất kết nối, ${n.off} đang tắt`} />
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-3 2xl:grid-cols-6">
        {d.topics.map((t) => <TopicCard key={t.key} t={t} range={range} on={topic === t.key} dim={!!topic && topic !== t.key} onClick={() => setTopic(topic === t.key ? null : t.key)} />)}
      </div>
      <div className={cols}>
        <Panel title={kind === 'alert' ? 'Diễn biến cảnh báo' : 'Diễn biến lượt nhận diện'} note={range === 'day' ? 'Theo giờ, ngày mẫu' : 'Theo ngày'}
          aside={<div className="flex flex-wrap items-center gap-2">
            {!picked && <Segments label="Loại số liệu" value={mode} onChange={setMode} items={[['alert', 'Cảnh báo'], ['flow', 'Lượt nhận diện']]} />}
            <button type="button" aria-pressed={table} onClick={() => setTable(!table)} className={`${BTN} ${BTN_PLAIN}`}><Table2 size={15} aria-hidden />{table ? 'Ẩn bảng' : 'Bảng số liệu'}</button>
          </div>}>
          <Legend items={series.map((x) => [x.name, x.color])} />
          <div className="mt-3"><SeriesBars rows={d.rows} series={series} stack={kind === 'alert'} height={300} /></div>
          {table && (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse">
                <thead><tr><th scope="col" className="px-3 py-2 text-left text-sm text-ioc-muted">Chuyên đề</th>{d.rows.map((r) => <th key={r.t} scope="col" className="px-3 py-2 text-right text-sm text-ioc-muted">{r.t}</th>)}<th scope="col" className="px-3 py-2 text-right text-sm text-ioc-muted">Tổng</th></tr></thead>
                <tbody>{series.map((x) => <tr key={x.key}><td className={`${cell} !text-left font-semibold`}>{x.name}</td>{d.rows.map((r) => <td key={r.t} className={cell}>{fmt(r[x.key])}</td>)}<td className={`${cell} font-semibold`}>{fmt(x.value)}</td></tr>)}</tbody>
              </table>
            </div>
          )}
        </Panel>
        <Panel title="Cơ cấu cảnh báo" note="Không tính lượt nhận diện">
          <Ring rows={share} center={fmt(add(share))} caption="cảnh báo" size={200} />
          <RingLegend rows={share} />
        </Panel>
      </div>
      <div className={cols}>
        <Panel title="Vụ việc hôm nay" note="Luôn hiện trong ngày, không theo kỳ đang chọn" aside={<span className="text-sm tabular-nums text-ioc-muted">{list.length} vụ</span>}>
          <ul className="m-0 list-none divide-y divide-ioc-border p-0">
            {list.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-2.5 text-sm">
                <IconDot icon={topicOf(t.topic).icon} tone={t.level === 'critical' && t.status !== 'Đã xử lý' ? 'danger' : 'accent'} />
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-ioc-text">{t.title}</span><span className="block truncate text-ioc-muted">{topicOf(t.topic).name}, {placeName(sector, t.place)}, {agoText(t.at, now).toLowerCase()}</span></span>
                <span className={clsx('shrink-0 font-semibold', t.status === 'Đã xử lý' ? 'text-ioc-ok dark:text-emerald-400' : t.status === 'Đang xử lý' ? 'text-ioc-accent' : 'text-ioc-warn')}>{t.status}</span>
              </li>
            ))}
            {!list.length && <li className="py-6 text-center text-sm text-ioc-muted">Không có vụ việc nào.</li>}
          </ul>
        </Panel>
        <Panel title="Theo khu vực" aside={<Segments label="Nội dung theo khu vực" value={spot} onChange={setSpot} items={[['hot', 'Điểm nóng'], ['cam', 'Camera']]} />}>
          {spot === 'hot' ? <Meters rows={hot} /> : <Meters rows={infra} max={100} />}
          <p className="m-0 mt-4 text-sm text-ioc-muted">{spot === 'hot' ? `Số ${picked ? picked.name.toLowerCase() : 'cảnh báo'} của từng khu vực trong kỳ.` : 'Số camera có hình trên tổng số.'}</p>
        </Panel>
      </div>
    </>
  );
}
