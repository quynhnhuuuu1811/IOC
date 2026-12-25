import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Activity, AlertCircle, Pause, Play, Video, Gauge, Download, Server, Radio, Cpu, Box, Square, Circle } from 'lucide-react';
import { api, ApiError } from '@/lib/api';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Field';
import { EmptyState } from '@/components/ui/EmptyState';
import { Panel, Kpi, Td, MiniTable, SourceNotice, SeriesChart, level as lv, num, bps, hms, summarize, flattenPlayers, toCsv } from './components/PerformanceParts';

const MAX_SAMPLES = 450;
const INTERVALS = [1000, 2000, 5000];
const WINDOWS = [60, 300, 900];
const STATUS = { playing: 'Đang phát', connecting: 'Đang kết nối', error: 'Lỗi', suspended: 'Tạm dừng', unknown: '—', ready: 'Sẵn sàng', idle: 'Chờ' };
const BOX_STATUS = { ONLINE: 'Trực tuyến', OFFLINE: 'Mất kết nối', MAINTENANCE: 'Bảo trì' };

// Phản hồi gốc không bọc { data }; MSW trả danh sách rỗng khi chưa ghi → coi như snapshot trống.
const snapOf = (b) => (b && typeof b === 'object' && b.data && !Array.isArray(b.data) ? b.data : b && !Array.isArray(b.data) ? b : {});

export default function AdminPerformance() {
  const [snap, setSnap] = useState(null);
  const [samples, setSamples] = useState([]);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState(null);
  const [paused, setPaused] = useState(false);
  const [interval, setIntervalMs] = useState(2000);
  const [windowSec, setWindowSec] = useState(300);
  const [onlyActive, setOnlyActive] = useState(true);
  const [recording, setRecording] = useState(false);
  const [recCount, setRecCount] = useState(0);
  const [latency, setLatency] = useState(null);
  const rec = useRef([]);
  const recRef = useRef(false);
  recRef.current = recording;

  const fetchOnce = useCallback(async (ctl) => {
    const t0 = performance.now();
    try {
      const body = snapOf(await api.get('/performance/snapshot'));
      if (ctl.cancelled) return;
      setLatency(Math.round(performance.now() - t0));
      setSnap(body); setErr(null);
      const sample = { ts: Number(body?.ts) ? Number(body.ts) * 1000 : Date.now(), ...summarize(body) };
      setSamples((prev) => [...prev.slice(Math.max(0, prev.length - MAX_SAMPLES + 1)), sample]);
      if (recRef.current) { rec.current.push(sample); setRecCount(rec.current.length); }
    } catch (e) {
      if (!ctl.cancelled) setErr(e instanceof ApiError && e.status === 403 ? 'forbidden' : 'failed');
    } finally {
      if (!ctl.cancelled) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (paused) return undefined;
    const ctl = { cancelled: false };
    let timer = null;
    const tick = async () => { await fetchOnce(ctl); if (!ctl.cancelled) timer = window.setTimeout(tick, interval); };
    tick();
    return () => { ctl.cancelled = true; window.clearTimeout(timer); };
  }, [paused, interval, fetchOnce]);

  const toggleRecord = () => { if (!recording) { rec.current = []; setRecCount(0); } setRecording((r) => !r); };
  const exportCsv = () => {
    const blob = new Blob([toCsv(rec.current.length ? rec.current : samples)], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `aioc-performance-${new Date().toISOString().replace(/[:.]/g, '-')}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  const k = useMemo(() => (snap ? summarize(snap) : null), [snap]);
  const chartData = useMemo(() => { const from = Date.now() - windowSec * 1000; return samples.filter((s) => s.ts >= from); }, [samples, windowSec]);
  const players = useMemo(() => flattenPlayers(snap?.clients || []), [snap]);
  const paths = useMemo(() => {
    const all = snap?.mediamtx?.paths || [];
    return [...(onlyActive ? all.filter((p) => p.ready || p.readers > 0) : all)].sort((a, b) => (b.outbound_bps || 0) - (a.outbound_bps || 0));
  }, [snap, onlyActive]);

  if (err === 'forbidden') return <EmptyState icon={AlertCircle} title="Chỉ System Admin được xem trang hiệu năng hệ thống" />;
  const mtx = snap?.mediamtx; const fr = snap?.frigate; const boxes = snap?.ai_boxes; const clients = snap?.clients || [];

  return (
    <div className="space-y-4">
      <div className="card flex flex-wrap items-center justify-between gap-3 p-3">
        <div className="flex flex-wrap items-center gap-3 text-xs text-ink-soft">
          {paused
            ? <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 font-semibold text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-400"><Circle className="h-2 w-2 fill-current" />Đã tạm dừng</span>
            : <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-400"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />Đang cập nhật</span>}
          <span>Trình duyệt đang mở trang Giám sát trực tiếp sẽ tự gửi số liệu trong lúc trang này mở (tối đa 15 giây để xuất hiện).</span>
          {snap && <span className="font-mono">Cập nhật {hms(Number(snap.ts) ? snap.ts * 1000 : Date.now())} · API {latency ?? '—'} ms</span>}
          {err === 'failed' && <span className="text-rose-700 dark:text-rose-300">Không tải được số liệu, đang thử lại...</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Select className="h-8 w-auto py-1 text-xs" title="Chu kỳ cập nhật" value={interval} onChange={(v) => setIntervalMs(Number(v))}
            options={INTERVALS.map((v) => ({ value: v, label: `Mỗi ${v / 1000} giây` }))} />
          <Select className="h-8 w-auto py-1 text-xs" title="Khoảng thời gian biểu đồ" value={windowSec} onChange={(v) => setWindowSec(Number(v))}
            options={WINDOWS.map((v) => ({ value: v, label: `${v / 60} phút gần nhất` }))} />
          <Button size="sm" variant="secondary" icon={paused ? Play : Pause} onClick={() => setPaused((p) => !p)}>{paused ? 'Tiếp tục' : 'Tạm dừng'}</Button>
          <Button size="sm" variant={recording ? 'danger' : 'secondary'} icon={recording ? Square : Radio} onClick={toggleRecord}
            title="Ghi lại các mẫu đo từ lúc bấm đến lúc dừng để xuất CSV">{recording ? `Dừng ghi (${recCount} mẫu)` : 'Ghi phiên đo'}</Button>
          <Button size="sm" variant="secondary" icon={Download} onClick={exportCsv} disabled={!samples.length}>Xuất CSV</Button>
        </div>
      </div>

      {loading && !snap ? (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="card h-24 animate-pulse bg-bg-muted" />)}</div>
      ) : k && (
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          <Kpi icon={Video} label="Ô đang phát / tổng" value={`${k.playersPlaying}/${k.players}`} sub={`${k.clients} trình duyệt · ${k.playersError} ô lỗi`} lv={k.playersError > 0 ? 'warn' : null} />
          <Kpi icon={Gauge} label="FPS trung bình trên trình duyệt" value={num(k.clientFpsAvg)} sub={`Bỏ khung ${num(k.droppedFpsTotal)}/s · jitter ${num(k.jitterMsAvg, ' ms', 0)}`} lv={lv(k.clientFpsAvg, 15, 8, false)} />
          <Kpi icon={Download} label="Băng thông trình duyệt nhận" value={num(k.clientBitrateMbps, ' Mb/s', 2)} sub={`Mất gói ${num(k.lossPctAvg, '%', 2)} · lên hình ${num(k.ttffMsAvg, ' ms', 0)}`} lv={lv(k.lossPctAvg, 1, 5)} />
          <Kpi icon={Activity} label="FPS vẽ trang thấp nhất" value={num(k.renderFpsMin, ' fps')} sub={`Long task ${num(k.longTaskMsTotal, ' ms', 0)} mỗi chu kỳ`} lv={lv(k.renderFpsMin, 45, 25, false)} />
          <Kpi icon={Server} label="Máy chủ CPU · RAM" value={`${num(k.cpu, '%')} · ${num(k.ram, '%')}`} sub={`GPU ${num(k.gpu, '%')}`} lv={lv(Math.max(k.cpu ?? 0, k.ram ?? 0), 70, 90)} />
          <Kpi icon={Radio} label="MediaMTX phát ra" value={k.mtxOk ? num(k.mtxOutMbps, ' Mb/s', 2) : '—'} sub={`${k.mtxReady ?? '—'}/${k.mtxPaths ?? '—'} luồng sẵn sàng · ${k.mtxReaders ?? '—'} người xem · vào ${num(k.mtxInMbps, ' Mb/s', 2)}`} />
          <Kpi icon={Cpu} label="Thời gian suy luận AI" value={k.frigateOk ? num(k.inferenceMs, ' ms') : '—'} sub={`Detect ${num(k.detectionFps)} fps · bỏ ${num(k.skippedFps)} fps`} lv={lv(k.inferenceMs, 50, 100)} />
          <Kpi icon={Box} label="AI box trực tuyến / tổng" value={`${k.boxesOnline ?? '—'}/${k.boxesTotal ?? '—'}`} sub="Theo trạng thái edge node" lv={k.boxesTotal && k.boxesOnline < k.boxesTotal ? 'warn' : null} />
        </div>
      )}

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title="Trình duyệt (trang Giám sát)" icon={Video}><SeriesChart data={chartData} series={[{ key: 'clientFpsAvg', label: 'FPS trung bình' }, { key: 'clientBitrateMbps', label: 'Bitrate (Mb/s)' }, { key: 'droppedFpsTotal', label: 'Bỏ khung/s' }]} /></Panel>
        <Panel title="Tài nguyên máy chủ" icon={Server}><SeriesChart unit="%" data={chartData} series={[{ key: 'cpu', label: 'CPU' }, { key: 'ram', label: 'RAM' }, { key: 'gpu', label: 'GPU' }]} /></Panel>
        <Panel title="Máy chủ media (MediaMTX)" icon={Radio}><SeriesChart data={chartData} series={[{ key: 'mtxInMbps', label: 'Vào (Mb/s)' }, { key: 'mtxOutMbps', label: 'Ra (Mb/s)' }, { key: 'mtxReaders', label: 'Người xem' }]} /></Panel>
        <Panel title="AI (Frigate)" icon={Cpu}><SeriesChart data={chartData} series={[{ key: 'inferenceMs', label: 'Suy luận (ms)' }, { key: 'detectionFps', label: 'Detect FPS' }, { key: 'skippedFps', label: 'Skipped FPS' }]} /></Panel>
      </div>

      <Panel title={`Luồng trên trình duyệt (${clients.length} trình duyệt)`} icon={Video}>
        {clients.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {clients.map((c) => (
              <span key={c.client_id} className="rounded-md border border-line px-2 py-1 text-xs text-ink-soft">
                <span className="font-semibold text-ink">{c.username || String(c.client_id).slice(0, 8)}</span>
                {` · ${(c.players || []).length} ô · vẽ ${num(c.page_metrics?.renderFps)} fps · long task ${num(c.page_metrics?.longTaskMs, ' ms', 0)} · heap ${num(c.page_metrics?.heapUsedMb, ' MB', 0)} · ${c.page_metrics?.hardwareConcurrency ?? '—'} lõi`}
                {c.page_metrics?.visible === false && ' · tab đang ẩn'}
              </span>
            ))}
          </div>
        )}
        <MiniTable empty={!players.length} emptyTitle="Chưa có trình duyệt nào đang xem trang Giám sát trực tiếp"
          columns={['Người dùng', 'Camera', 'Giao thức', 'Trạng thái', 'Độ phân giải', 'FPS', 'Bỏ khung/s', 'Bitrate', 'Mất gói', 'Jitter', 'Giải mã', 'RTT', 'Lên hình', 'Nối lại']}>
          {players.map((p) => (
            <tr key={`${p.clientId}-${p.id}`}>
              <Td mono={false} value={p.username || '—'} /><Td mono={false} value={p.camera || '—'} /><Td value={(p.protocol || '—').toUpperCase()} />
              <Td mono={false} value={STATUS[p.status || 'unknown'] ?? p.status} lv={p.status === 'error' ? 'bad' : p.status === 'connecting' ? 'warn' : 'ok'} />
              <Td value={p.width && p.height ? `${p.width}×${p.height}${p.codec ? ` ${p.codec}` : ''}` : '—'} />
              <Td value={num(p.fps)} lv={lv(p.fps, 15, 8, false)} /><Td value={num(p.droppedFps)} lv={lv(p.droppedFps, 1, 5)} /><Td value={bps(p.bitrateBps)} />
              <Td value={num(p.packetLossPct, '%', 2)} lv={lv(p.packetLossPct, 1, 5)} /><Td value={num(p.jitterBufferMs, ' ms', 0)} lv={lv(p.jitterBufferMs, 300, 600)} />
              <Td value={num(p.decodeMs, ' ms', 2)} lv={lv(p.decodeMs, 20, 40)} /><Td value={num(p.rttMs, ' ms', 0)} lv={lv(p.rttMs, 150, 400)} />
              <Td value={num(p.ttffMs, ' ms', 0)} lv={lv(p.ttffMs, 3000, 8000)} /><Td value={p.reconnects ?? 0} lv={p.reconnects > 0 ? 'warn' : null} />
            </tr>
          ))}
        </MiniTable>
      </Panel>

      <Panel title={`Luồng MediaMTX (${paths.length})`} icon={Radio}
        actions={<label className="flex items-center gap-2 text-xs text-ink-soft"><input type="checkbox" checked={onlyActive} onChange={(e) => setOnlyActive(e.target.checked)} />Chỉ luồng đang hoạt động</label>}>
        <SourceNotice source={mtx} />
        <MiniTable empty={!paths.length} emptyTitle="Không có luồng nào" columns={['Luồng', 'Trạng thái', 'Track', 'Người xem', 'Vào', 'Ra']}>
          {paths.map((p) => (
            <tr key={p.name}>
              <Td value={p.name} /><Td mono={false} value={p.ready ? 'Sẵn sàng' : 'Chờ'} lv={p.ready ? 'ok' : null} /><Td value={(p.tracks || []).join(', ') || '—'} />
              <Td value={p.readers ? `${p.readers} (${Object.entries(p.reader_types || {}).map(([a, b]) => `${a}:${b}`).join(', ')})` : 0} />
              <Td value={bps(p.inbound_bps)} /><Td value={bps(p.outbound_bps)} />
            </tr>
          ))}
        </MiniTable>
      </Panel>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        <Panel title={`Camera Frigate (${fr?.cameras?.length ?? 0})`} icon={Cpu}
          actions={fr?.ok ? <span className="font-mono text-xs text-ink-soft">{(fr.detectors || []).map((d) => `${d.name}: ${num(d.inference_speed_ms, ' ms')}`).join(' · ')}{fr.version ? ` · v${fr.version}` : ''}</span> : null}>
          <SourceNotice source={fr} />
          <MiniTable empty={!fr?.cameras?.length} emptyTitle="Frigate trung tâm chưa xử lý camera nào" columns={['Camera', 'Camera FPS', 'Process FPS', 'Detect FPS', 'Skipped FPS']}>
            {(fr?.cameras || []).map((c) => (
              <tr key={c.name}><Td value={c.name} /><Td value={num(c.camera_fps)} lv={lv(c.camera_fps, 5, 1, false)} /><Td value={num(c.process_fps)} /><Td value={num(c.detection_fps)} /><Td value={num(c.skipped_fps)} lv={lv(c.skipped_fps, 0.5, 2)} /></tr>
            ))}
          </MiniTable>
        </Panel>
        <Panel title={`AI box (${boxes?.boxes?.length ?? 0})`} icon={Box}>
          <SourceNotice source={boxes} />
          <MiniTable empty={!boxes?.boxes?.length} emptyTitle="Chưa có AI box nào" columns={['Tên', 'Trạng thái', 'Camera', 'CPU', 'RAM', 'GPU', 'Nhiệt độ GPU', 'Heartbeat']}>
            {(boxes?.boxes || []).map((b) => (
              <tr key={b.id}>
                <Td mono={false} value={b.name} /><Td mono={false} value={b.status ? BOX_STATUS[String(b.status).toUpperCase()] ?? b.status : '—'} lv={String(b.status).toUpperCase() === 'ONLINE' ? 'ok' : 'bad'} />
                <Td value={b.cameras ?? '—'} /><Td value={num(b.cpu_percent, '%')} lv={lv(b.cpu_percent, 70, 90)} /><Td value={num(b.ram_percent, '%')} lv={lv(b.ram_percent, 75, 90)} />
                <Td value={num(b.gpu_percent, '%')} lv={lv(b.gpu_percent, 80, 95)} /><Td value={num(b.gpu_temp_c, '°C', 0)} lv={lv(b.gpu_temp_c, 75, 85)} />
                <Td value={b.last_heartbeat_at ? new Date(b.last_heartbeat_at).toLocaleString('vi-VN') : '—'} />
              </tr>
            ))}
          </MiniTable>
        </Panel>
      </div>
    </div>
  );
}
