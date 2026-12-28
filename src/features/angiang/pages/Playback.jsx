import { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { Film, Volume2, VolumeX, SkipBack, SkipForward, Rewind, FastForward, Play, Pause, Scissors, ZoomIn, ZoomOut } from 'lucide-react';
import { useDb, log } from '../store';
import { startOfDay } from '../data';
import { Btn, IconBtn, Select, Input, Field, Modal, Scene, Empty, isoDay, fmtDate, toast, download, T2, T3, LINE } from '../ui';

const hms = (s) => [s / 3600, (s / 60) % 60, s % 60].map((x) => String(Math.floor(x)).padStart(2, '0')).join(':');
/** Khoảng đã ghi (giây trong ngày), suy từ lịch ghi hình của camera; chưa bật ghi thì không có đoạn nào. */
function segments(cam, day) {
  if (!cam?.rec.on || !cam.rec.since) return [];
  const row = cam.rec.grid[new Date(day).getDay()]; const lo = Math.max(0, (cam.rec.since - day) / 1000); const hi = Math.min(86400, (Date.now() - day) / 1000); const out = [];
  row.forEach((v, h) => { if (!v) return; const a = Math.max(lo, h * 3600), b = Math.min(hi, (h + 1) * 3600); if (b <= a) return; const l = out[out.length - 1]; if (l && l[1] === a) l[1] = b; else out.push([a, b]); });
  return out;
}

export default function Playback() {
  const db = useDb(); const [id, setId] = useState(db.cams[0]?.id); const [day, setDay] = useState(isoDay(Date.now())); const [pos, setPos] = useState(0); const [play, setPlay] = useState(false); const [rate, setRate] = useState(1); const [vol, setVol] = useState(0); const [mute, setMute] = useState(false); const [clip, setClip] = useState(null); const bar = useRef(null); const [win, setWin] = useState([0, 86400]);
  const cam = db.cams.find((c) => c.id === id); const t0 = startOfDay(new Date(`${day}T00:00`)); const segs = useMemo(() => segments(cam, t0), [cam, t0]); const has = segs.length > 0;
  useEffect(() => { setPlay(false); setPos(segs[0]?.[0] ?? 0); }, [segs]);
  useEffect(() => { if (!play) return undefined; const i = setInterval(() => setPos((p) => { const n = p + rate * 0.25; if (segs.some(([a, b]) => n >= a && n < b)) return n; const nx = segs.find(([a]) => a > p); if (nx) return nx[0]; setPlay(false); return p; }), 250); return () => clearInterval(i); }, [play, rate, segs]);
  const jump = (d) => setPos((p) => Math.min(86399, Math.max(0, p + d))); const live = segs.some(([a, b]) => pos >= a && pos < b);
  const [w0, w1] = win; const span = w1 - w0; const at = (s) => ((s - w0) / span) * 100;
  const view = (a, len) => { const l = Math.min(86400, Math.max(3600, len)); const s = Math.min(86400 - l, Math.max(0, a)); setWin([s, s + l]); };
  const zoom = (k) => { const l = span * k; const c = pos >= w0 && pos <= w1 ? pos : w0 + span / 2; view(c - l / 2, l); };
  useEffect(() => { if (pos < w0 || pos > w1) view(pos - span / 2, span); }, [pos]); // eslint-disable-line react-hooks/exhaustive-deps
  const step = [300, 600, 900, 1800, 3600, 7200].find((x) => span / x <= 13); const marks = Array.from({ length: Math.floor(86400 / step) + 1 }, (_, i) => i * step).filter((s) => s >= w0 && s <= w1);
  const drag = (e) => { const el = e.currentTarget.parentElement; const x0 = e.clientX, a0 = w0; e.preventDefault(); const mv = (v) => view(a0 + ((v.clientX - x0) / el.clientWidth) * 86400, span); const up = () => { window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); }; window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); };
  const Ctl = ({ icon: I, label, big, ...x }) => <button type="button" aria-label={label} title={label} disabled={!has} {...x} className={clsx('flex items-center justify-center rounded-full text-white disabled:cursor-not-allowed disabled:opacity-40', big ? 'h-11 w-11 bg-sky-600 hover:bg-sky-700' : 'h-9 w-9 hover:bg-white/15')}><I size={big ? 20 : 18} aria-hidden /></button>;
  return (
    <div className={clsx('flex min-h-full flex-col overflow-hidden rounded-xl border bg-white dark:bg-ioc-panel', LINE)}>
      <div className={clsx('flex flex-wrap items-center justify-between gap-3 border-b p-2.5', LINE)}><Select aria-label="Camera" className="w-72" value={id} onChange={setId} options={db.cams.map((c) => [c.id, c.name])} /><Input type="date" aria-label="Ngày" className="!w-44" value={day} max={isoDay(Date.now())} onChange={(e) => e.target.value && setDay(e.target.value)} /></div>
      <div className="dark flex min-h-[24rem] flex-1 flex-col bg-black">
        <div className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden">
          {has ? <>{live ? <Scene kind={cam.scene} className="absolute inset-0 !bg-transparent [object-fit:contain]" /> : <p className="text-sm text-slate-300">Không có bản ghi tại thời điểm này</p>}<span className="absolute left-3 top-3 rounded bg-ioc-media-scrim px-2 py-1 text-xs font-semibold text-white">{cam.name}</span><span className="absolute right-3 top-3 rounded bg-ioc-media-scrim px-2 py-1 text-xs tabular-nums text-white">{hms(pos)} {fmtDate(t0)}</span></>
            : <div className="m-4 rounded-xl border border-slate-700 bg-slate-900"><Empty icon={Film} className="!py-8" title="Không có bản ghi cho ngày này" text={`Không tìm thấy video ghi hình cho ${cam?.name ?? 'camera'} vào ngày ${fmtDate(t0)}. Bật ghi hình trong Quản lý thiết bị để lưu video.`} /></div>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-slate-950 px-3 py-2">
          <div className="flex items-center gap-2 text-white sm:w-72"><Select aria-label="Tốc độ phát" className="w-20" value={rate} onChange={(v) => setRate(+v)} options={[0.5, 1, 2, 4, 8].map((x) => [x, `${x}x`])} /><button type="button" aria-label={mute || !vol ? 'Bật tiếng' : 'Tắt tiếng'} title={mute || !vol ? 'Bật tiếng' : 'Tắt tiếng'} className="p-1.5" onClick={() => { if (!vol) { setVol(70); setMute(false); } else setMute(!mute); }}>{mute || !vol ? <VolumeX size={18} aria-hidden /> : <Volume2 size={18} aria-hidden />}</button><input type="range" aria-label="Âm lượng" min="0" max="100" value={mute ? 0 : vol} onChange={(e) => { setVol(+e.target.value); setMute(false); }} className="w-20 accent-sky-500" /><span className="text-xs tabular-nums text-slate-300">{mute ? 0 : vol}%</span></div>
          <div className="flex items-center gap-1"><Ctl icon={SkipBack} label="Về đầu" onClick={() => setPos(segs[0][0])} /><Ctl icon={Rewind} label="Lùi 10 giây" onClick={() => jump(-10)} /><Ctl big icon={play ? Pause : Play} label={play ? 'Tạm dừng' : 'Phát'} onClick={() => setPlay(!play)} /><Ctl icon={FastForward} label="Tiến 10 giây" onClick={() => jump(10)} /><Ctl icon={SkipForward} label="Đến cuối" onClick={() => setPos(segs[segs.length - 1][1] - 1)} /></div>
          <div className="flex justify-end sm:w-72"><Btn icon={Scissors} disabled={!has} onClick={() => setClip({ a: hms(pos), b: hms(Math.min(86399, pos + 60)) })}>Xuất clip</Btn></div>
        </div>
      </div>
      <div className={clsx('border-t px-4 pb-3 pt-2', LINE)}>
        <div className="mb-1.5 flex items-center justify-between"><span className={clsx('text-xs font-semibold tabular-nums', T2)}>{hms(pos)} {fmtDate(t0)}</span><span className="flex gap-1"><IconBtn icon={ZoomOut} label="Thu nhỏ dòng thời gian" disabled={span >= 86400} onClick={() => zoom(2)} /><IconBtn icon={ZoomIn} label="Phóng to dòng thời gian" disabled={span <= 3600} onClick={() => zoom(0.5)} /></span></div>
        <div ref={bar} id="ag-timeline" role="slider" tabIndex={0} aria-label="Dòng thời gian" aria-valuemin={0} aria-valuemax={86400} aria-valuenow={Math.round(pos)} aria-valuetext={hms(pos)} onKeyDown={(e) => { if (e.key === 'ArrowRight') jump(60); if (e.key === 'ArrowLeft') jump(-60); }} onClick={(e) => { const r = bar.current.getBoundingClientRect(); setPos(Math.min(86399, Math.max(0, w0 + ((e.clientX - r.left) / r.width) * span))); }} className={clsx('relative h-14 cursor-pointer overflow-hidden rounded-md border bg-slate-50 dark:bg-ioc-panel2', LINE)}>
          {segs.map(([a, b]) => <span key={a} className="absolute bottom-0 h-6 bg-sky-500/60" style={{ left: `${at(a)}%`, width: `${((b - a) / span) * 100}%` }} />)}
          {marks.map((s, i) => <span key={s} className={clsx('absolute top-0 h-full border-l', LINE)} style={{ left: `${at(s)}%` }}>{at(s) < 97 && <span className={clsx('absolute left-1 top-1 text-2xs tabular-nums', T3, i % 2 && 'max-sm:hidden')}>{hms(s).slice(0, 5)}</span>}</span>)}
          <span className="absolute inset-y-0 w-0.5 bg-rose-600" style={{ left: `${at(pos)}%` }}><span className="absolute -left-1 top-0 h-2.5 w-2.5 rounded-full bg-rose-600" /></span>
        </div>
        <div className="mt-2 h-2 rounded-full bg-slate-200 dark:bg-slate-700"><div role="scrollbar" aria-label="Kéo để chuyển khoảng giờ" aria-controls="ag-timeline" aria-valuenow={Math.round(w0)} aria-valuemin={0} aria-valuemax={86400} tabIndex={0} onKeyDown={(e) => { if (e.key === 'ArrowRight') view(w0 + span / 4, span); if (e.key === 'ArrowLeft') view(w0 - span / 4, span); }} onPointerDown={drag} className={clsx('h-2 rounded-full bg-sky-500', span < 86400 && 'cursor-grab')} style={{ marginLeft: `${w0 / 864}%`, width: `${span / 864}%` }} /></div>
      </div>
      {clip && <Modal title="Xuất clip" size="max-w-md" onClose={() => setClip(null)} footer={<><Btn onClick={() => setClip(null)}>Hủy</Btn><Btn variant="primary" disabled={clip.a >= clip.b} onClick={() => { download(`clip_${cam.code}_${day}.txt`, `Bản mô phỏng, chưa có video thật.\nCamera: ${cam.name}\nNgày: ${fmtDate(t0)}\nTừ ${clip.a} đến ${clip.b}`, 'text/plain'); log('data', 'Bản ghi', `Xuất clip ${cam.name} ${clip.a}–${clip.b}`, 'POST', '/api/v1/recordings/export'); toast('Đã xuất thông tin clip'); setClip(null); }}>Xuất</Btn></>}><div className="grid grid-cols-2 gap-3">{[['a', 'Từ'], ['b', 'Đến']].map(([k, l]) => <Field key={k} label={l}><Input type="time" step="1" value={clip[k]} onChange={(e) => setClip({ ...clip, [k]: e.target.value })} /></Field>)}</div>{clip.a >= clip.b && <p className="mt-2 text-xs text-rose-700 dark:text-rose-300">Giờ kết thúc phải sau giờ bắt đầu.</p>}</Modal>}
      <span className="sr-only" aria-live="polite">{play ? 'Đang phát' : 'Đã dừng'}</span>
    </div>
  );
}
