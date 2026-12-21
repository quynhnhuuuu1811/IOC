// /playback — Phát lại video NVR (bản gốc: Playback): chọn camera, ngày ghi hình, khung phát, thanh timeline 24h, danh sách đoạn clip.
import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { PlayCircle, Camera, Search, Calendar, Play, Pause, SkipBack, SkipForward, Volume2, VolumeX, RefreshCw, Film, Clock } from 'lucide-react';
import { useApi, listOf, unwrap } from '@/lib/api';
import { vnDay } from '@/lib/format';
import { Button } from '@/components/ui/Button';

const SPEEDS = [0.5, 1, 2, 4];
const fmtSec = (s) => {
  const n = Math.max(0, Math.min(86399, Math.floor(s)));
  const h = String(Math.floor(n / 3600)).padStart(2, '0');
  const m = String(Math.floor((n % 3600) / 60)).padStart(2, '0');
  const sec = String(n % 60).padStart(2, '0');
  return `${h}:${m}:${sec}`;
};

export default function PlaybackPage() {
  const [search, setSearch] = useState('');
  const [date, setDate] = useState(() => vnDay());
  const [selectedCode, setSelectedCode] = useState('');
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [cursorSec, setCursorSec] = useState(9 * 3600); // 09:00:00

  const camsQ = useApi('/cameras', { limit: 500 });
  const withRecQ = useApi('/recordings/cameras-with-recordings', { date });

  const cameras = useMemo(() => {
    const t = search.trim().toLowerCase();
    return listOf(camsQ.data).filter((c) => !t || `${c.name || ''} ${c.code || ''}`.toLowerCase().includes(t));
  }, [camsQ.data, search]);

  const activeCam = useMemo(() => cameras.find((c) => c.code === selectedCode) ?? cameras[0] ?? null, [cameras, selectedCode]);
  const camCode = activeCam?.code || '';

  const datesQ = useApi(camCode ? '/recordings/recorded-dates' : null, camCode ? { camera_code: camCode } : undefined);
  const recsQ = useApi(camCode ? '/recordings' : null, camCode ? { camera_code: camCode, date, limit: 0, order: 'ASC' } : undefined);

  const recCodes = new Set(unwrap(withRecQ.data)?.camera_codes ?? []);
  const recordedDates = unwrap(datesQ.data)?.dates ?? [];
  const segments = listOf(recsQ.data);

  useEffect(() => {
    if (!playing) return undefined;
    const t = setInterval(() => setCursorSec((s) => (s + speed >= 86400 ? 0 : s + speed)), 1000);
    return () => clearInterval(t);
  }, [playing, speed]);

  return (
    <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Cột trái: Danh sách camera & ngày */}
      <aside className="flex flex-col gap-3 rounded-2xl border border-line bg-bg-card p-4 shadow-sm lg:col-span-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="m-0 flex items-center gap-2 text-sm font-bold text-ink"><Camera size={16} className="text-brand" />Danh sách Camera ({cameras.length})</h2>
          <button type="button" onClick={() => camsQ.refetch()} className="rounded-lg p-1.5 text-ink-soft hover:bg-bg-muted hover:text-brand" title="Làm mới"><RefreshCw size={14} className={camsQ.isFetching ? 'animate-spin' : ''} /></button>
        </div>

        <label className="flex flex-col gap-1 text-xs font-semibold text-ink-soft">
          <span className="flex items-center gap-1"><Calendar size={13} className="text-brand" />Ngày phát lại</span>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="h-9 rounded-lg border border-line bg-bg px-3 text-sm text-ink outline-none focus:border-brand" />
        </label>

        {recordedDates.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {recordedDates.slice(0, 6).map((d) => (
              <button key={d} type="button" onClick={() => setDate(d)} className={clsx('rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold', date === d ? 'border-brand bg-brand text-white' : 'border-line bg-bg text-ink-soft hover:border-brand')}>{d}</button>
            ))}
          </div>
        )}

        <div className="relative">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-mute" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm camera..." className="h-9 w-full rounded-lg border border-line bg-bg pl-8 pr-3 text-xs text-ink outline-none focus:border-brand" />
        </div>

        <div className="flex max-h-[520px] flex-col gap-1 overflow-y-auto pr-1">
          {camsQ.isLoading ? <div className="py-8 text-center text-xs text-ink-soft">Đang tải danh sách camera...</div>
            : cameras.length === 0 ? <div className="py-8 text-center text-xs text-ink-soft">Không tìm thấy camera.</div>
              : cameras.map((c) => {
                const on = activeCam?.code === c.code;
                const hasRec = recCodes.has(c.code);
                return (
                  <button key={c.id || c.code} type="button" onClick={() => { setSelectedCode(c.code); setPlaying(false); }}
                    className={clsx('flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-all',
                      on ? 'border-brand bg-brand/10 text-brand' : 'border-transparent hover:bg-bg-muted')}>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold">{c.name || c.code}</div>
                      <div className="truncate font-mono text-[11px] text-ink-soft">{c.code}</div>
                    </div>
                    <span className={clsx('h-2 w-2 shrink-0 rounded-full', hasRec ? 'bg-emerald-500' : String(c.status || '').toUpperCase() === 'ONLINE' ? 'bg-sky-500' : 'bg-slate-400')} title={hasRec ? 'Có bản ghi trong ngày' : c.status} />
                  </button>
                );
              })}
        </div>
      </aside>

      {/* Cột phải: Khung phát lại + Timeline + Danh sách đoạn ghi */}
      <section className="flex flex-col gap-4 lg:col-span-9">
        <div className="overflow-hidden rounded-2xl border border-line bg-bg-card shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
            <div className="flex items-center gap-2">
              <PlayCircle size={18} className="text-brand" />
              <span className="text-sm font-bold text-ink">{activeCam ? `${activeCam.name || activeCam.code} (${activeCam.code})` : 'Chưa chọn camera'}</span>
            </div>
            <span className="font-mono text-xs font-semibold text-ink-soft">{date} · {fmtSec(cursorSec)}</span>
          </div>

          <div className="relative flex aspect-video w-full flex-col items-center justify-center bg-slate-950 p-6 text-center text-slate-300">
            <Film size={44} className="mb-3 text-slate-600" />
            <div className="text-sm font-semibold text-slate-200">{activeCam ? `Phát lại: ${activeCam.name || activeCam.code}` : 'Chọn một camera bên trái để xem lại'}</div>
            <p className="mt-1 max-w-md text-xs text-slate-400">Bản mirror không kết nối luồng video NVR thật. Thanh thời gian và danh sách đoạn ghi hình bên dưới lấy trực tiếp từ API đã ghi.</p>
            <div className="mt-3 rounded-lg bg-slate-900/90 px-3 py-1 font-mono text-xs text-sky-400">{date} {fmtSec(cursorSec)} · {speed}x {playing ? '▶ Đang chạy mô phỏng' : '⏸ Tạm dừng'}</div>
          </div>

          {/* Điều khiển + Timeline 24h */}
          <div className="flex flex-col gap-3 border-t border-line bg-bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-1.5">
                <Button variant="secondary" size="sm" onClick={() => setCursorSec((s) => Math.max(0, s - 10))} title="Lùi 10 giây"><SkipBack size={14} /></Button>
                <Button size="sm" onClick={() => setPlaying((p) => !p)}>{playing ? <Pause size={14} /> : <Play size={14} />}<span>{playing ? 'Tạm dừng' : 'Phát'}</span></Button>
                <Button variant="secondary" size="sm" onClick={() => setCursorSec((s) => Math.min(86399, s + 10))} title="Tua 10 giây"><SkipForward size={14} /></Button>
                <Button variant="secondary" size="sm" onClick={() => setMuted((m) => !m)} title={muted ? 'Bật tiếng' : 'Tắt tiếng'}>{muted ? <VolumeX size={14} /> : <Volume2 size={14} />}</Button>
              </div>
              <div className="flex items-center gap-1">
                {SPEEDS.map((sp) => (
                  <button key={sp} type="button" onClick={() => setSpeed(sp)}
                    className={clsx('cursor-pointer rounded-md border px-2 py-1 font-mono text-xs font-bold', speed === sp ? 'border-brand bg-brand text-white' : 'border-line bg-bg text-ink-soft hover:text-ink')}>{sp}x</button>
                ))}
              </div>
            </div>

            <div className="space-y-1">
              <input type="range" min={0} max={86399} value={cursorSec} onChange={(e) => setCursorSec(Number(e.target.value))} aria-label="Thanh thời gian 24 giờ" className="w-full cursor-pointer accent-brand" />
              <div className="flex justify-between font-mono text-[10px] text-ink-mute">
                {['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', '23:59'].map((t) => <span key={t}>{t}</span>)}
              </div>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-line bg-bg-card p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="m-0 flex items-center gap-2 text-sm font-bold text-ink"><Clock size={15} className="text-brand" />Danh sách đoạn ghi hình trong ngày ({segments.length})</h3>
            <Button variant="secondary" size="sm" onClick={() => recsQ.refetch()} disabled={recsQ.isFetching}><RefreshCw size={13} className={recsQ.isFetching ? 'animate-spin' : ''} /> Tải lại</Button>
          </div>
          {recsQ.isLoading ? <div className="py-8 text-center text-xs text-ink-soft">Đang tải danh sách đoạn ghi hình...</div>
            : segments.length === 0 ? <div className="rounded-xl border border-dashed border-line py-8 text-center text-xs text-ink-soft">Không có đoạn ghi hình nào cho camera <strong>{camCode || '—'}</strong> vào ngày {date}.</div>
              : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {segments.map((seg, i) => (
                    <button key={seg.id || i} type="button" onClick={() => setPlaying(true)}
                      className="flex cursor-pointer items-center justify-between rounded-xl border border-line bg-bg-muted/40 px-3 py-2 text-left text-xs hover:border-brand">
                      <span className="font-mono font-bold text-ink">{seg.start_time || `Đoạn #${i + 1}`}</span>
                      <span className="font-mono text-ink-soft">{seg.duration ? `${seg.duration}s` : 'Clip'}</span>
                    </button>
                  ))}
                </div>
              )}
        </div>
      </section>
    </div>
  );
}
