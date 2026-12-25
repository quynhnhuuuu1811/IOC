// Thành phần con của màn Hiệu năng hệ thống (/admin/performance).
import clsx from 'clsx';
import { AlertCircle } from 'lucide-react';
import { ResponsiveContainer, LineChart, CartesianGrid, XAxis, YAxis, Tooltip, Legend, Line } from 'recharts';
import { EmptyState } from '@/components/ui/EmptyState';

export const LEVEL = { ok: 'text-emerald-700 dark:text-emerald-400', warn: 'text-amber-700 dark:text-amber-400', bad: 'text-rose-700 dark:text-rose-400' };
const COLORS = ['#2563eb', '#10b981', '#f59e0b', '#ef4444'];

/** Mức cảnh báo theo ngưỡng; higherWorse=false khi giá trị thấp là xấu (FPS). */
export function level(v, warn, bad, higherWorse = true) {
  if (v == null || !Number.isFinite(Number(v))) return null;
  const n = Number(v);
  return higherWorse ? (n >= bad ? 'bad' : n >= warn ? 'warn' : 'ok') : (n <= bad ? 'bad' : n <= warn ? 'warn' : 'ok');
}
export function num(v, unit = '', d = 1) {
  if (v == null || !Number.isFinite(Number(v))) return '—';
  const n = Number(v);
  return `${Number.isInteger(n) ? String(n) : n.toFixed(d)}${unit}`;
}
export function bps(v) {
  if (v == null || !Number.isFinite(Number(v))) return '—';
  const n = Number(v);
  return n < 1e3 ? `${Math.round(n)} b/s` : n < 1e6 ? `${(n / 1e3).toFixed(0)} Kb/s` : `${(n / 1e6).toFixed(2)} Mb/s`;
}
export const hms = (ts) => new Date(ts).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export function Panel({ title, icon: Icon, actions, children, className }) {
  return (
    <section className={clsx('card', className)}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3">
        <h2 className="flex items-center gap-2 text-base font-bold text-ink">{Icon && <Icon className="h-4 w-4 text-brand" aria-hidden />}{title}</h2>
        {actions}
      </header>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function Kpi({ icon: Icon, label, value, sub, lv }) {
  return (
    <div className="card flex h-full flex-col justify-between gap-2 p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-bold text-ink-soft">{label}</span>
        <Icon className="h-4 w-4 text-brand" aria-hidden />
      </div>
      <div className={clsx('text-xl font-bold', lv ? LEVEL[lv] : 'text-ink')}>{value}</div>
      {sub && <div className="text-xs text-ink-soft">{sub}</div>}
    </div>
  );
}

export const Td = ({ value, lv, mono = true }) => (
  <td className={clsx('whitespace-nowrap px-3 py-2', mono && 'font-mono', lv && LEVEL[lv])}>{value}</td>
);

export function MiniTable({ columns, empty, emptyTitle, children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs text-ink">
        <thead><tr className="border-b border-line text-left text-ink-soft">{columns.map((c) => <th key={c} className="whitespace-nowrap px-3 py-2 font-semibold">{c}</th>)}</tr></thead>
        {!empty && <tbody className="divide-y divide-line">{children}</tbody>}
      </table>
      {empty && <EmptyState title={emptyTitle} />}
    </div>
  );
}

export function SourceNotice({ source }) {
  if (!source || source.ok) return null;
  return (
    <div className="mb-3 flex items-center gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-700 dark:border-amber-900 dark:bg-amber-950/40 dark:text-amber-300">
      <AlertCircle className="h-3.5 w-3.5" aria-hidden />
      {source.error === 'not_configured' ? 'Nguồn này chưa được cấu hình trên máy chủ' : `Không kết nối được nguồn dữ liệu (${source.error || ''})`}
    </div>
  );
}

export function SeriesChart({ data, series, unit }) {
  if (data.length < 2) return <div className="flex h-48 items-center justify-center text-xs text-ink-soft">Đang thu thập dữ liệu cho biểu đồ...</div>;
  return (
    <div className="h-48">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" opacity={0.25} />
          <XAxis dataKey="ts" tickFormatter={hms} tick={{ fontSize: 11 }} minTickGap={40} stroke="#94a3b8" />
          <YAxis tick={{ fontSize: 11 }} stroke="#94a3b8" unit={unit} width={56} />
          <Tooltip labelFormatter={hms} contentStyle={{ fontSize: 12 }} />
          <Legend wrapperStyle={{ fontSize: 11 }} />
          {series.map((s, i) => <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={COLORS[i % COLORS.length]} dot={false} strokeWidth={2} isAnimationActive={false} connectNulls />)}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---- Tổng hợp số liệu từ /performance/snapshot (giống bản gốc) ----
const avg = (a) => { const f = a.filter((x) => typeof x === 'number' && Number.isFinite(x)); return f.length ? f.reduce((s, x) => s + x, 0) / f.length : null; };
const sum = (a) => a.reduce((s, x) => (typeof x === 'number' && Number.isFinite(x) ? s + x : s), 0);
const rnd = (v, d = 1) => (v == null || !Number.isFinite(v) ? null : Math.round(v * 10 ** d) / 10 ** d);

export const flattenPlayers = (clients = []) => clients.flatMap((c) => (c.players || []).map((p) => ({ ...p, clientId: c.client_id, username: c.username, page: c.page })));

export function summarize(snap) {
  const clients = snap?.clients || [];
  const players = flattenPlayers(clients);
  const playing = players.filter((p) => p.status === 'playing');
  const sv = snap?.server || {}; const mtx = snap?.mediamtx || {}; const fr = snap?.frigate || {}; const ab = snap?.ai_boxes || {};
  const renderMin = Math.min(...clients.map((c) => c.page_metrics?.renderFps ?? Infinity));
  return {
    clients: clients.length, players: players.length, playersPlaying: playing.length, playersError: players.filter((p) => p.status === 'error').length,
    clientFpsAvg: rnd(avg(playing.map((p) => p.fps))), clientBitrateMbps: rnd(sum(players.map((p) => p.bitrateBps)) / 1e6, 2),
    droppedFpsTotal: rnd(sum(players.map((p) => p.droppedFps))), lossPctAvg: rnd(avg(playing.map((p) => p.packetLossPct)), 2),
    jitterMsAvg: rnd(avg(playing.map((p) => p.jitterBufferMs))), ttffMsAvg: rnd(avg(players.map((p) => p.ttffMs)), 0),
    renderFpsMin: Number.isFinite(renderMin) ? rnd(renderMin) : null, longTaskMsTotal: rnd(sum(clients.map((c) => c.page_metrics?.longTaskMs)), 0),
    cpu: sv.cpu_percent ?? null, ram: sv.ram_percent ?? null, gpu: sv.gpu_percent ?? null,
    mtxOk: !!mtx.ok, mtxReady: mtx.totals?.ready ?? null, mtxPaths: mtx.totals?.paths ?? null, mtxReaders: mtx.totals?.readers ?? null,
    mtxInMbps: mtx.totals ? rnd((mtx.totals.inbound_bps || 0) / 1e6, 2) : null, mtxOutMbps: mtx.totals ? rnd((mtx.totals.outbound_bps || 0) / 1e6, 2) : null,
    frigateOk: !!fr.ok, detectionFps: fr.totals?.detection_fps ?? null, skippedFps: fr.totals?.skipped_fps ?? null,
    inferenceMs: rnd(avg((fr.detectors || []).map((d) => d.inference_speed_ms))),
    boxesTotal: ab.totals?.boxes ?? null, boxesOnline: ab.totals?.online ?? null,
  };
}

export const CSV_COLS = ['ts', 'clients', 'players', 'playersPlaying', 'playersError', 'clientFpsAvg', 'clientBitrateMbps', 'droppedFpsTotal', 'lossPctAvg', 'jitterMsAvg', 'ttffMsAvg', 'renderFpsMin', 'longTaskMsTotal', 'cpu', 'ram', 'gpu', 'mtxReady', 'mtxReaders', 'mtxInMbps', 'mtxOutMbps', 'detectionFps', 'skippedFps', 'inferenceMs', 'boxesOnline'];
export function toCsv(samples) {
  const cell = (v) => { if (v == null) return ''; let s = String(v); if (/^[\t\r ]*[=+\-@]/.test(s)) s = `'${s}`; return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  return [CSV_COLS.join(','), ...samples.map((r) => CSV_COLS.map((c) => (c === 'ts' ? new Date(r.ts).toISOString() : cell(r[c]))).join(','))].join('\n');
}
