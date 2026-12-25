// /playback — Phát lại (bản gốc: chunk Playback): thanh trên có menu chọn camera (lọc địa điểm/khu vực/phân khu,
// tìm kiếm, "Chỉ có bản ghi") và bộ chọn ngày; khung phát đen toàn chiều rộng với thẻ "Không có bản ghi",
// thanh điều khiển trong khung (tốc độ, âm lượng, chuyển khối/tua, Xuất clip) và timeline 24h có thanh cuộn vùng nhìn.
// Bản mirror không có luồng VOD thật nên việc phát được mô phỏng bằng kim phát trên timeline.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera, ChevronDown, X, Search, Film, MapPin, Loader2, VolumeX, Volume1, Volume2,
  SkipBack, Rewind, Play, Pause, FastForward, SkipForward, Scissors, CheckCircle2, AlertTriangle, Info,
} from 'lucide-react';
import { useApi, listOf, unwrap } from '@/lib/api';
import { PlaybackTimeline } from './PlaybackTimeline';
import { PlaybackDatePicker, todayStr } from './PlaybackDatePicker';

const SPEEDS = ['0.5x', '1x', '2x', '4x', '8x'];
const MAX_CLIP = 3600;
const LEAD = 5;

/** 00:00 giờ Việt Nam (UTC+7) của ngày `yyyy-mm-dd`, tính bằng giây epoch. */
const dayStartTs = (date) => { const [y, m, d] = date.split('-').map(Number); return Math.floor((Date.UTC(y, m - 1, d) - 7 * 3600 * 1000) / 1000); };
const toTs = (v) => {
  if (v == null || v === '') return NaN;
  if (typeof v === 'number' && Number.isFinite(v)) return Math.floor(v > 1e12 ? v / 1000 : v);
  const ms = Date.parse(String(v).replace(/(\.\d{3})\d+/, '$1'));
  return Number.isFinite(ms) ? Math.floor(ms / 1000) : NaN;
};

/** Gộp các đoạn ghi liền nhau (cách ≤30s, khối ≤5 phút) thành khối phát như bản gốc. */
function mergeBlocks(rows) {
  const items = rows.map((r) => ({ start: toTs(r.start_time ?? r.start), end: toTs(r.end_time ?? r.end) }))
    .filter((r) => Number.isFinite(r.start) && Number.isFinite(r.end) && r.end > r.start)
    .sort((a, b) => a.start - b.start);
  const out = [];
  let cur = null;
  for (const it of items) {
    if (!cur) { cur = { start: it.start, end: it.end, pieces: [{ ...it }] }; continue; }
    if (it.start - cur.end <= 30 && !(it.end - cur.start > 300)) {
      cur.end = Math.max(cur.end, it.end);
      const last = cur.pieces[cur.pieces.length - 1];
      if (it.start <= last.end) last.end = Math.max(last.end, it.end); else cur.pieces.push({ ...it });
    } else { out.push(cur); cur = { start: it.start, end: it.end, pieces: [{ ...it }] }; }
  }
  if (cur) out.push(cur);
  return out;
}

/** Khối và thời điểm nhảy tới khi bấm lên timeline (theo seekBlockForClick của bản gốc). */
function seekBlock(blocks, t) {
  if (!blocks.length) return null;
  const last = blocks[blocks.length - 1];
  if (t > last.end) return { index: blocks.length - 1, t: Math.max(last.start, last.end - LEAD) };
  const i = blocks.findIndex((b) => t >= b.start && t <= b.end);
  if (i >= 0) return { index: i, t };
  let best = null;
  blocks.forEach((b, idx) => {
    [{ d: Math.abs(t - b.end), t: Math.max(b.start, b.end - 0.35) }, { d: Math.abs(t - b.start), t: b.start }].forEach((c) => {
      if (!best || c.d < best.d) best = { index: idx, t: c.t, d: c.d };
    });
  });
  return best;
}

function useToast() {
  const [toast, setToast] = useState(null);
  const show = useCallback((message, tone = 'success') => setToast({ message, tone, k: Date.now() }), []);
  useEffect(() => {
    if (!toast) return undefined;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  const tones = {
    error: 'border-rose-200 bg-rose-50 text-rose-700',
    warning: 'border-amber-200 bg-amber-50 text-amber-700',
    info: 'border-sky-200 bg-sky-50 text-sky-700',
    success: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  };
  const Icon = toast?.tone === 'success' ? CheckCircle2 : toast?.tone === 'info' ? Info : AlertTriangle;
  const node = toast && (
    <div role="status" className={`fixed bottom-6 right-6 z-[300000] flex max-w-sm items-start gap-2 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg ${tones[toast.tone] || tones.info}`}>
      <Icon className="mt-0.5 h-4 w-4 shrink-0" /><span>{toast.message}</span>
    </div>
  );
  return [show, node];
}

const uniqOpts = (cams, key) => [...new Set(cams.map((c) => c[key]).filter(Boolean))].map((v) => ({ value: v, label: v }));
const selCls = 'w-full h-7 px-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded text-2xs text-slate-900 dark:text-slate-100 truncate focus:outline-none focus:border-blue-500 cursor-pointer';
const ctlBtn = 'w-8 h-8 p-0 rounded-lg hover:bg-white/15 text-white/80 hover:text-white transition-all border-0 flex items-center justify-center cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed hover:scale-105 active:scale-95';

export default function PlaybackPage() {
  const [showToast, toastNode] = useToast();
  const [camId, setCamId] = useState(null);
  const [date, setDate] = useState(() => todayStr());
  const [menuOpen, setMenuOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [onlyRec, setOnlyRec] = useState(false);
  const [site, setSite] = useState('all');
  const [area, setArea] = useState('all');
  const [zone, setZone] = useState('all');
  const [speed, setSpeed] = useState('1x');
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [block, setBlock] = useState(-1);
  const [cur, setCur] = useState(0); // giây trong ngày của kim phát
  const [clipIn, setClipIn] = useState(null);
  const [clipOut, setClipOut] = useState(null);
  const [exporting, setExporting] = useState(false);
  const menuRef = useRef(null);
  const abortRef = useRef(null);

  const camsQ = useApi('/cameras', { limit: 500 });
  const cameras = useMemo(() => listOf(camsQ.data), [camsQ.data]);
  const camera = useMemo(() => cameras.find((c) => c.id === camId) ?? cameras[0] ?? null, [cameras, camId]);
  const code = camera?.code || '';

  const withRecQ = useApi('/recordings/cameras-with-recordings', { date });
  const datesQ = useApi(code ? '/recordings/recorded-dates' : null, code ? { camera_code: code } : undefined);
  const recsQ = useApi(code ? '/recordings' : null, code ? { camera_code: code, date, limit: 0, order: 'ASC' } : undefined);

  const recCodes = useMemo(() => {
    const b = withRecQ.data;
    const arr = b?.camera_codes ?? unwrap(b)?.camera_codes ?? (Array.isArray(unwrap(b)) ? unwrap(b) : []);
    return new Set((Array.isArray(arr) ? arr : []).map((x) => String(x ?? '').trim().toLowerCase()).filter(Boolean));
  }, [withRecQ.data]);
  const hasRec = useCallback((c) => !!c && (recCodes.has(String(c.code || '').trim().toLowerCase()) || recCodes.has(String(c.mediamtx_path || '').trim().toLowerCase())), [recCodes]);
  const recordedDates = unwrap(datesQ.data)?.dates ?? datesQ.data?.dates ?? [];

  const day0 = dayStartTs(date);
  const blocks = useMemo(() => mergeBlocks(listOf(recsQ.data)).map((b) => ({
    start: b.start - day0, end: b.end - day0, pieces: b.pieces.map((p) => ({ start: p.start - day0, end: p.end - day0 })),
  })), [recsQ.data, day0]);
  const segments = useMemo(() => blocks.flatMap((b, bi) => b.pieces.map((p, i) => ({ id: `${b.start}-${p.start}-${i}`, startTime: p.start, endTime: p.end, type: 'recording', blockIndex: bi }))), [blocks]);
  const loadingRecs = recsQ.isLoading && !!code;
  const noRec = blocks.length === 0;

  // Bộ lọc địa điểm / khu vực / phân khu + tìm kiếm + "Chỉ có bản ghi"
  const opts = useMemo(() => ({
    sites: uniqOpts(cameras, 'site_name'),
    areas: uniqOpts(cameras.filter((c) => site === 'all' || c.site_name === site), 'area_name'),
    zones: uniqOpts(cameras.filter((c) => (site === 'all' || c.site_name === site) && (area === 'all' || c.area_name === area)), 'zone_name'),
  }), [cameras, site, area]);
  const filtering = site !== 'all' || area !== 'all' || zone !== 'all';
  const hierCams = useMemo(() => cameras.filter((c) => (site === 'all' || c.site_name === site) && (area === 'all' || c.area_name === area) && (zone === 'all' || c.zone_name === zone)), [cameras, site, area, zone]);
  const recCount = hierCams.filter(hasRec).length;
  const shown = useMemo(() => {
    let list = onlyRec ? hierCams.filter(hasRec) : hierCams;
    const q = search.trim().toLowerCase();
    if (q) list = list.filter((c) => ['name', 'code', 'admin_area_name', 'zone_name', 'area_name', 'site_name'].some((k) => c[k]?.toLowerCase?.().includes(q)));
    return list;
  }, [hierCams, onlyRec, hasRec, search]);

  useEffect(() => {
    const onDown = (e) => { if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false); };
    document.addEventListener('mousedown', onDown);
    return () => document.removeEventListener('mousedown', onDown);
  }, []);

  // Đổi camera/ngày: xoá vùng clip, tự phát khối đầu tiên nếu có bản ghi (giống bản gốc).
  useEffect(() => {
    setClipIn(null); setClipOut(null);
    if (blocks.length) { setBlock(0); setCur(blocks[0].start); setPlaying(true); } else { setBlock(-1); setCur(0); setPlaying(false); }
  }, [blocks]);

  // Mô phỏng phát: kim chạy theo tốc độ, hết khối thì sang khối kế tiếp.
  useEffect(() => {
    if (!playing || block < 0) return undefined;
    const rate = parseFloat(speed) || 1;
    const id = setInterval(() => {
      setCur((t) => {
        const nt = t + 0.2 * rate;
        const b = blocks[block];
        if (!b || nt < b.end) return nt;
        if (block + 1 < blocks.length) { setBlock(block + 1); return blocks[block + 1].start; }
        setPlaying(false);
        return b.end;
      });
    }, 200);
    return () => clearInterval(id);
  }, [playing, block, blocks, speed]);

  const playBlock = (i) => { if (i < 0 || i >= blocks.length) return; setBlock(i); setCur(blocks[i].start); setPlaying(true); };
  const nudge = (d) => { const b = blocks[block]; if (!b) return; setCur((t) => Math.max(b.start, Math.min(b.end, t + d))); };
  const togglePlay = () => {
    if (playing) { setPlaying(false); return; }
    if (block < 0 && blocks.length) { playBlock(blocks.length - 1); return; }
    const b = blocks[block];
    if (b && cur >= b.end - 0.25) setCur(Math.max(b.start, b.end - LEAD));
    setPlaying(true);
  };
  const onSeek = (t) => {
    if (!blocks.length) { setCur(t); return t; }
    const s = seekBlock(blocks, t);
    if (!s) return null;
    setBlock(s.index); setCur(s.t); setPlaying(true);
    return s.t;
  };

  const setVol = (v) => { setVolume(v); setMuted(v === 0); };
  const toggleMute = () => { if (muted) { setMuted(false); if (volume === 0) setVolume(1); } else setMuted(true); };
  const volPct = Math.round((muted ? 0 : volume) * 100);

  const exportClip = async () => {
    if (!camera || clipIn == null || clipOut == null) return;
    const dur = clipOut - clipIn;
    if (dur > MAX_CLIP) { showToast('Clip tối đa 1 giờ (3600 giây)', 'error'); return; }
    if (dur <= 0) { showToast('Thời gian kết thúc phải sau thời gian bắt đầu', 'error'); return; }
    const ctl = new AbortController();
    abortRef.current = ctl;
    setExporting(true);
    try {
      const qs = new URLSearchParams({ camera_code: camera.code, start_ts: String(Math.floor(day0 + clipIn)), end_ts: String(Math.floor(day0 + clipOut)) });
      const res = await fetch(`/api/v1/recordings/export?${qs}`, { signal: ctl.signal });
      const type = res.headers.get('content-type') || '';
      if (res.status === 404 || (res.ok && !/video|octet-stream/.test(type))) { showToast('Không tìm thấy dữ liệu video trong khoảng thời gian đã chọn', 'warning'); return; }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const url = URL.createObjectURL(await res.blob());
      const a = document.createElement('a');
      a.href = url; a.download = `${camera.code}_clip.mp4`;
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      URL.revokeObjectURL(url);
      showToast('Xuất clip thành công!', 'success');
    } catch (e) {
      if (e.name === 'AbortError') showToast('Đã hủy xuất clip', 'info');
      else showToast(`Lỗi xuất clip: ${e.message}`, 'error');
    } finally {
      abortRef.current = null;
      setExporting(false);
    }
  };

  if (camsQ.isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-[calc(100dvh-7rem)] gap-3 text-ink-soft">
        <Loader2 className="animate-spin text-brand" size={32} />
        <p className="text-sm font-medium">Đang tải danh sách camera...</p>
      </div>
    );
  }

  const hasClip = clipIn != null && clipOut != null;
  const camLabel = camera ? camera.name || camera.code : 'Chọn camera';

  return (
    <div className="flex flex-col h-[calc(100dvh-6rem)] min-h-[560px] w-full bg-ioc-bg gap-4 box-border overflow-hidden select-none transition-all duration-300 !pb-0">
      {/* Thanh trên: chọn camera + chọn ngày */}
      <div className="flex items-center justify-between flex-wrap gap-2 sm:gap-4 p-2 sm:p-3 bg-ioc-panel border border-ioc-border rounded-xl shrink-0 z-40 relative">
        <div className="flex items-center gap-2">
          <div className="relative" ref={menuRef}>
            <button type="button" onClick={() => setMenuOpen((o) => !o)}
              className="flex items-center gap-2 px-3 py-2 bg-ioc-panel2 border border-ioc-border rounded-lg text-sm font-medium text-ioc-text cursor-pointer hover:border-ioc-border2 transition-all whitespace-nowrap">
              <Camera size={16} className="text-[#3b82f6] shrink-0" />
              <span className="truncate max-w-[160px] sm:max-w-[240px]">{camLabel}</span>
              <ChevronDown size={14} className={`transition-transform duration-200 shrink-0 ${menuOpen ? 'rotate-180' : ''}`} />
            </button>
            {menuOpen && (
              <div className="absolute top-full left-0 mt-2 w-80 sm:w-96 max-sm:fixed max-sm:top-16 max-sm:left-2 max-sm:right-2 max-sm:w-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-2xl z-[100] p-2.5 flex flex-col gap-2 opacity-100">
                {(opts.sites.length > 0 || opts.areas.length > 0 || opts.zones.length > 0) && (
                  <div className="p-1.5 bg-slate-50 dark:bg-slate-800/60 rounded-lg border border-slate-200/80 dark:border-slate-700/60 flex flex-col gap-1.5">
                    <div className={`grid grid-cols-1 ${opts.areas.length > 0 ? 'sm:grid-cols-3' : 'sm:grid-cols-2'} gap-1.5 text-xs`}>
                      {opts.sites.length > 0 && (
                        <select value={site} onChange={(e) => { setSite(e.target.value); setArea('all'); setZone('all'); }} className={selCls} title="Tất cả địa điểm">
                          <option value="all">Tất cả địa điểm</option>
                          {opts.sites.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      )}
                      {opts.areas.length > 0 && (
                        <select value={area} onChange={(e) => { setArea(e.target.value); setZone('all'); }} className={selCls} title="Tất cả khu vực">
                          <option value="all">Tất cả khu vực</option>
                          {opts.areas.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      )}
                      {opts.zones.length > 0 && (
                        <select value={zone} onChange={(e) => setZone(e.target.value)} className={selCls} title="Tất cả phân khu">
                          <option value="all">Tất cả phân khu</option>
                          {opts.zones.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
                        </select>
                      )}
                    </div>
                    {filtering && (
                      <div className="flex items-center justify-between text-2xs px-0.5">
                        <span className="text-blue-700 dark:text-blue-400 font-medium">{shown.length} camera</span>
                        <button type="button" onClick={() => { setSite('all'); setArea('all'); setZone('all'); }} className="text-slate-500 hover:text-rose-700 dark:text-slate-400 dark:hover:text-rose-400 flex items-center gap-1 cursor-pointer">
                          <X size={11} /> Xóa bộ lọc
                        </button>
                      </div>
                    )}
                  </div>
                )}
                <div className="relative">
                  <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                  <input type="text" placeholder="Tìm kiếm camera..." value={search} onChange={(e) => setSearch(e.target.value)} autoFocus
                    className="w-full pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:border-blue-500" />
                </div>
                <div className="flex items-center justify-between gap-1.5 px-0.5 py-1 border-b border-slate-100 dark:border-slate-800/80">
                  <button type="button" onClick={() => {
                    const next = !onlyRec;
                    if (next && !hasRec(camera)) { const c = hierCams.find(hasRec) || cameras.find(hasRec); if (c) setCamId(c.id); }
                    setOnlyRec(next);
                  }}
                    className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-2xs font-medium transition-all cursor-pointer border ${onlyRec ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-700 dark:text-emerald-300 font-semibold' : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'}`}>
                    <span className={`w-2 h-2 rounded-full shrink-0 ${onlyRec ? 'bg-emerald-500 ring-2 ring-emerald-500/30' : 'bg-slate-400'}`} />
                    <span>Chỉ có bản ghi</span>
                    <span className={`text-2xs font-mono px-1.5 rounded-full font-bold ${onlyRec ? 'bg-emerald-500/25 text-emerald-700 dark:text-emerald-300' : 'bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-400'}`}>{recCount}</span>
                  </button>
                  <span className="text-2xs text-slate-500 dark:text-slate-400">{shown.length} camera</span>
                </div>
                <div className="max-h-64 overflow-y-auto flex flex-col gap-1 pr-1">
                  {shown.length === 0 ? (
                    <div className="py-6 px-3 text-center flex flex-col items-center gap-2">
                      <Film size={24} className="text-slate-500 dark:text-slate-400 opacity-60" />
                      <p className="text-xs text-slate-500 dark:text-slate-400">{onlyRec ? 'Không có camera nào có bản ghi trong ngày này' : 'Không tìm thấy camera'}</p>
                      {onlyRec && (
                        <button type="button" onClick={() => setOnlyRec(false)} className="mt-1 px-3 py-1 bg-blue-50 hover:bg-blue-100 dark:bg-blue-600/20 dark:hover:bg-blue-600/30 text-blue-700 dark:text-blue-400 text-xs rounded-lg transition-all cursor-pointer font-medium">
                          Xem tất cả camera ({hierCams.length})
                        </button>
                      )}
                    </div>
                  ) : shown.map((c) => {
                    const rec = hasRec(c);
                    const loc = [c.site_name, c.area_name, c.zone_name].filter(Boolean).join(' › ') || c.zone_name || c.site_name || c.admin_area_name || '';
                    return (
                      <div key={c.id} onClick={() => { setCamId(c.id); setMenuOpen(false); setSearch(''); }}
                        className={`flex items-center gap-2.5 p-2 rounded-lg cursor-pointer transition-all ${camera?.id === c.id ? 'bg-blue-50 dark:bg-blue-600/20 text-blue-900 dark:text-white font-semibold border border-blue-200 dark:border-blue-500/30' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-600 dark:text-slate-100'}`}>
                        <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${rec ? 'bg-emerald-500 shadow-xs shadow-emerald-500/50 ring-2 ring-emerald-500/20' : 'bg-slate-400 opacity-40'}`} title={rec ? 'Có bản ghi trong ngày' : 'Không có bản ghi trong ngày'} />
                        <div className="flex flex-col min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-1 leading-[14px]">
                            <span className="text-xs truncate font-medium">{c.name || c.code}</span>
                            <span className="text-2xs font-mono text-slate-500 dark:text-slate-400 shrink-0">{c.code}</span>
                          </div>
                          {loc && (
                            <span className="text-2xs leading-[14px] text-slate-500 dark:text-slate-400 truncate flex items-center gap-1" title={loc}>
                              <MapPin size={10} className="shrink-0 text-slate-500 dark:text-slate-400" /><span className="truncate">{loc}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
        <div className="flex items-center gap-3">
          <PlaybackDatePicker value={date} onChange={(d) => { if (!d) return; const t = todayStr(); setDate(d > t ? t : d); }} recordedDates={recordedDates} />
        </div>
      </div>

      {/* Khung phát */}
      <div className="flex-1 min-h-0 relative flex flex-col bg-black rounded-xl overflow-hidden border border-ioc-border shadow-lg">
        <div className="relative flex-1 min-h-0 w-full flex items-center justify-center bg-black group overflow-hidden">
          {loadingRecs && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/70 text-slate-300 z-20">
              <Loader2 className="animate-spin text-blue-500" size={40} />
              <p className="text-sm font-medium">Đang tải luồng video...</p>
            </div>
          )}
          {noRec && !loadingRecs ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center z-10 p-6 text-center bg-black/40 pointer-events-none">
              <div className="flex flex-col items-center justify-center gap-3 p-6 px-8 bg-slate-950/80 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl max-w-md text-white">
                <div className="w-14 h-14 rounded-2xl bg-blue-500/15 border border-blue-500/20 text-blue-400 flex items-center justify-center mb-1 shadow-inner"><Film size={28} /></div>
                <div className="space-y-1">
                  <p className="text-base font-semibold text-white tracking-wide">Không có bản ghi cho ngày này</p>
                  <p className="text-xs text-white/70 max-w-xs leading-relaxed">
                    {camera ? `Không tìm thấy video ghi hình cho "${camera.name || camera.code}" vào ngày ${date}.` : 'Chọn camera và ngày khác để xem playback'}
                  </p>
                </div>
              </div>
            </div>
          ) : null}
          {/* Thanh điều khiển trong khung */}
          <div className="absolute bottom-0 left-0 right-0 p-3 bg-gradient-to-t from-black/85 via-black/40 to-transparent flex items-center justify-between gap-4 z-30 opacity-90 hover:opacity-100 transition-opacity">
            <div className="flex items-center gap-2">
              <select value={speed} onChange={(e) => setSpeed(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-black/60 hover:bg-white/10 border border-white/10 text-white/90 text-xs font-medium cursor-pointer focus:outline-none transition-all">
                {SPEEDS.map((s) => <option key={s} value={s} className="bg-slate-900 text-white">{s}</option>)}
              </select>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={toggleMute} title={muted || volume === 0 ? 'Bật tiếng' : 'Tắt tiếng'}
                  className="w-8 h-8 rounded-lg bg-black/60 hover:bg-white/15 text-white/85 hover:text-white transition-all border border-white/10 flex items-center justify-center cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed">
                  {muted || volume === 0 ? <VolumeX size={16} /> : volume < 0.5 ? <Volume1 size={16} /> : <Volume2 size={16} />}
                </button>
                <div className="hidden sm:flex items-center gap-2 px-2.5 py-1.5 bg-black/60 backdrop-blur-md rounded-lg border border-white/10">
                  <input type="range" min="0" max="1" step="0.05" value={muted ? 0 : volume} onChange={(e) => setVol(parseFloat(e.target.value))}
                    className="w-20 h-1.5 bg-white/20 rounded-lg appearance-none cursor-pointer accent-blue-500 hover:accent-blue-400" title={`Âm lượng: ${volPct}%`} />
                  <span className="text-xs font-mono font-medium text-white/80 w-8 text-right select-none">{volPct}%</span>
                </div>
              </div>
            </div>

            <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-1 bg-black/60 backdrop-blur-md px-2.5 py-1 rounded-xl border border-white/10 shadow-xl">
              <button type="button" className={ctlBtn} onClick={() => block > 0 && playBlock(block - 1)} disabled={block <= 0} title="Khối trước"><SkipBack size={16} /></button>
              <button type="button" className={ctlBtn} onClick={() => nudge(-10)} disabled={noRec} title="Tua lại 10 giây"><Rewind size={16} /></button>
              <button type="button" onClick={togglePlay} disabled={noRec} title={playing ? 'Tạm dừng' : 'Phát'}
                className="w-9 h-9 p-0 rounded-full bg-blue-600 hover:bg-blue-500 text-white shadow-lg flex items-center justify-center border-0 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed transition-all hover:scale-105 active:scale-95 shrink-0">
                {playing ? <Pause size={18} /> : <Play size={18} />}
              </button>
              <button type="button" className={ctlBtn} onClick={() => nudge(10)} disabled={noRec} title="Chuyển tiếp 10 giây"><FastForward size={16} /></button>
              <button type="button" className={ctlBtn} onClick={() => block < blocks.length - 1 && playBlock(block + 1)} disabled={block >= blocks.length - 1} title="Khối tiếp theo"><SkipForward size={16} /></button>
            </div>

            <div className="flex items-center gap-2">
              {hasClip && (
                <button type="button" onClick={() => { setClipIn(null); setClipOut(null); }} title="Hủy vùng chọn"
                  className="px-3 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-400 text-xs font-semibold border border-rose-500/30 cursor-pointer transition-all">
                  <span>Hủy chọn</span>
                </button>
              )}
              <button type="button" disabled={noRec || exporting} title="Xuất clip video"
                onClick={() => (hasClip ? exportClip() : showToast('Vui lòng kéo chuột trái trên timeline để bôi vùng xuất clip', 'info'))}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium cursor-pointer transition-all shadow-md disabled:opacity-40 disabled:cursor-not-allowed hover:scale-105 active:scale-95">
                <Scissors size={14} /><span>{hasClip ? 'Xuất vùng chọn' : 'Xuất clip'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <PlaybackTimeline currentTime={cur} segments={segments} activeBlock={block} clipIn={clipIn} clipOut={clipOut}
        onSeek={onSeek} onClipSelect={(a, b) => { setClipIn(a); setClipOut(b); }} />

      {exporting && createPortal(
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[210000] flex items-center justify-center p-4">
          <div className="bg-ioc-panel border border-ioc-border p-6 rounded-2xl flex flex-col items-center gap-4 text-center max-w-sm w-full shadow-2xl text-ioc-text">
            <Loader2 className="animate-spin text-brand" size={48} />
            <h3 className="text-lg font-bold m-0">Đang xuất và chuẩn bị tải xuống clip...</h3>
            <p className="text-xs text-ink-soft m-0 mb-2">Vui lòng đợi trong giây lát</p>
            <button type="button" onClick={() => abortRef.current?.abort()}
              className="px-4 py-2 rounded-lg bg-[#c81e1e]/20 hover:bg-[#c81e1e]/30 text-ioc-danger text-xs font-semibold border border-[#c81e1e]/40 cursor-pointer transition-all">Hủy xuất</button>
          </div>
        </div>,
        document.body,
      )}
      {toastNode}
    </div>
  );
}

