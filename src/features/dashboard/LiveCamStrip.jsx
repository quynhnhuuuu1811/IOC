// Dải "CAMERA TRỰC TIẾP" (LiveCamWidget gốc): 6 khung camera, làm mới, quản lý bố cục (lưu/nạp layout),
// thu gọn, chọn camera cho từng khung.
import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Aperture, ArrowRightLeft, Camera, Check, ChevronDown, ChevronRight, ChevronUp, LayoutGrid, Maximize2, Play, Plus,
  RefreshCw, RotateCcw, Save, Search, Trash2, X,
} from 'lucide-react';
import { assetUrl } from '@/lib/api';

const SLOTS = 6;
const MAX = 300;

function alertTag(cam) {
  const raw = cam?.rawCamera || cam;
  const mods = (Array.isArray(raw?.ai_modules) ? raw.ai_modules : []).map((m) => (typeof m === 'string' ? m : m?.code || m?.name || '').toUpperCase());
  const type = String(cam?.type || raw?.camera_type || raw?.device_filters?.camera_type || '').toLowerCase();
  const txt = `${cam?.code || ''} ${cam?.name || ''} ${cam?.zone_name || ''} ${raw?.device_type || ''} ${type}`.toLowerCase();
  if (mods.some((u) => ['PLATE', 'ITS', 'LPR', 'ANPR', 'TRAFFIC', 'VEHICLE', 'CAR', 'SPEED'].includes(u)) || ['traffic', 'its', 'lpr', 'xe', 'phuongtien', 'tocdo', 'bienso'].some((u) => txt.includes(u))) return 'GIAO THÔNG';
  if (mods.some((u) => ['FIRE', 'SMOKE', 'PCCC', 'FLAME', 'THERMAL', 'FIRE_SMOKE'].includes(u)) || ['fire', 'smoke', 'pccc', 'chay', 'khoi', 'nhiet'].some((u) => txt.includes(u))) return 'PCCC';
  if (mods.some((u) => ['ENVIRONMENT', 'PM25', 'NOISE', 'AQI', 'SENSOR', 'WATER'].includes(u)) || ['env', 'moitruong', 'bui', 'on', 'nuoc'].some((u) => txt.includes(u))) return 'MÔI TRƯỜNG';
  return 'AN NINH';
}

const readJson = (k, fb) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : fb; } catch { return fb; } };
const blankSlots = () => Array(MAX).fill(null);
const fillSlots = (arr) => { const r = blankSlots(); (arr || []).slice(0, MAX).forEach((v, i) => { r[i] = v; }); return r; };
const HOVER_BTN = 'w-7 h-7 rounded-md bg-slate-900/80 border border-ioc-border text-white hover:bg-ioc-accent hover:border-ioc-accent hover:text-slate-950 flex items-center justify-center transition cursor-pointer shadow-md';
const HEAD_BTN = 'bg-ioc-panel2 border border-ioc-border hover:border-ioc-accent text-ioc-muted hover:text-ioc-text rounded-lg';
const BAR_BTN = 'bg-ioc-panel border border-ioc-border hover:border-ioc-accent text-ioc-muted hover:text-ioc-text rounded px-2 py-0.5 flex items-center gap-1 text-[11px] font-semibold font-[inherit] transition cursor-pointer';
const FILTER_BTN = (on) => `px-2.5 py-1 rounded-ioc-1 text-[11px] font-semibold transition cursor-pointer border ${on ? 'bg-ioc-accent text-ioc-accent-ink border-ioc-accent shadow-xs' : 'bg-ioc-panel border-ioc-border text-ioc-muted hover:text-ioc-text hover:border-ioc-border2'}`;

function LiveCamWidget({ cameras = [], onSelectCamera = () => {}, storageKeyPrefix, isCollapsed, onToggleCollapse, isLayoutBarOpen, onToggleLayoutBar, toast }) {
  const K_SLOTS = `${storageKeyPrefix}_custom_slots`;
  const K_SAVED = `${storageKeyPrefix}_saved_layout`;
  const K_NAMED = `${storageKeyPrefix}_named_layouts`;
  const saved = useMemo(() => { const r = readJson(K_SAVED, null); return r && typeof r === 'object' ? r : null; }, [K_SAVED]);
  const [hidden, setHidden] = useState(() => (Array.isArray(saved?.hiddenCameraIds) ? saved.hiddenCameraIds : []));
  const [slots, setSlots] = useState(() => (Array.isArray(saved?.customSlots) ? fillSlots(saved.customSlots) : fillSlots(readJson(K_SLOTS, []))));
  const [picker, setPicker] = useState(null);
  const [q, setQ] = useState('');
  const [pf, setPf] = useState('all');
  const [refreshAt, setRefreshAt] = useState(() => Date.now());
  const [tileRefresh, setTileRefresh] = useState({});
  const [layoutName, setLayoutName] = useState('');
  const [chosen, setChosen] = useState('');
  const [named, setNamed] = useState(() => { const r = readJson(K_NAMED, {}); return r && typeof r === 'object' ? r : {}; });
  const gridRef = useRef(null);
  const notify = toast || (() => {});

  useEffect(() => {
    const g = gridRef.current; if (!g) return undefined;
    const h = (e) => { if (e.shiftKey || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return; if (Math.abs(e.deltaY) > 0 && g.scrollWidth > g.clientWidth) { e.preventDefault(); g.scrollLeft += e.deltaY; } };
    g.addEventListener('wheel', h, { passive: false });
    return () => g.removeEventListener('wheel', h);
  });
  const closeBar = useCallback(() => onToggleLayoutBar?.(false), [onToggleLayoutBar]);
  useEffect(() => {
    if (!isLayoutBarOpen) return undefined;
    const k = (e) => e.key === 'Escape' && closeBar();
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [isLayoutBarOpen, closeBar]);

  const all = useMemo(() => cameras.map((c) => {
    const on = String(c.status || '').toUpperCase() === 'ONLINE' || c.status == null;
    return { id: c.id, code: c.code || c.id, name: c.name || c.code || 'Không có dữ liệu', zone_name: c.zone_name || c.rawCamera?.zone_name || c.areaName || '', status: on ? 'ONLINE' : 'OFFLINE', alertTag: alertTag(c), snapshotUrl: c.snapshot_url || c.rawCamera?.snapshot_url || null, rawCamera: c.rawCamera || c };
  }), [cameras]);
  const auto = useMemo(() => all.filter((c) => !hidden.includes(c.id)), [all, hidden]);
  const layout = useMemo(() => {
    const used = new Set();
    return Array.from({ length: SLOTS }, (_, i) => {
      const s = slots[i];
      if (s === '__EMPTY__') return { slotIndex: i, cam: null, isCustom: true };
      if (s) {
        const c = all.find((x) => String(x.id) === String(s));
        if (c) { used.add(String(c.id)); return { slotIndex: i, cam: c, isCustom: true }; }
        return { slotIndex: i, cam: { id: s, name: `Camera ${s}`, code: String(s), status: 'OFFLINE' }, isCustom: true };
      }
      const next = auto.find((x) => !used.has(String(x.id))) || null;
      if (next?.id) used.add(String(next.id));
      return { slotIndex: i, cam: next, isCustom: false };
    });
  }, [slots, all, auto]);
  const onScreen = useMemo(() => { const m = new Map(); layout.forEach(({ slotIndex, cam }) => cam?.id && m.set(String(cam.id), slotIndex + 1)); return m; }, [layout]);
  const available = all.filter((c) => !onScreen.has(String(c.id))).length;

  const persistSlots = (next) => { try { localStorage.setItem(K_SLOTS, JSON.stringify(next)); } catch { /* bỏ qua */ } };
  const openPicker = (i) => { setPicker(i); setQ(''); setPf(available > 0 ? 'available' : 'all'); };
  const assign = (i, id) => {
    if (i === null) return;
    let from = null; let prev = null;
    if (id && id !== '__EMPTY__') { const at = onScreen.get(String(id)); if (at != null && at - 1 !== i) { from = at - 1; prev = layout[i]?.cam?.id || null; } }
    setSlots((s) => {
      const d = [...s];
      if (id === '__EMPTY__') d[i] = '__EMPTY__';
      else if (id) { if (from !== null) d[from] = prev && String(prev) !== String(id) ? prev : '__EMPTY__'; d[i] = id; }
      persistSlots(d);
      return d;
    });
    setPicker(null);
    if (id && id !== '__EMPTY__') {
      const c = all.find((x) => String(x.id) === String(id));
      if (from !== null) notify(`Đã chuyển ${c?.name || c?.code || 'Camera'} từ Khung #${from + 1} sang Khung #${i + 1}`, 'success');
      else notify(`Đã cập nhật · ${c?.name || c?.code || `Khung #${i + 1}`}`, 'success');
    } else notify(`Đã cập nhật · Đã gỡ khỏi Khung #${i + 1}`, 'info');
  };
  const saveLayout = () => {
    const n = layoutName.trim();
    if (!n) { notify('Nhập tên layout trước khi lưu', 'error'); return; }
    const rec = { version: 1, selectedRow: 1, customSlots: slots, hiddenCameraIds: hidden, savedAt: new Date().toISOString() };
    const next = { ...named, [n]: rec };
    setNamed(next); setChosen(n); setLayoutName('');
    try { localStorage.setItem(K_NAMED, JSON.stringify(next)); localStorage.setItem(K_SAVED, JSON.stringify(rec)); persistSlots(slots); } catch { /* bỏ qua */ }
    notify('Đã lưu bố cục camera thành công', 'success');
  };
  const loadLayout = (n) => {
    setChosen(n); if (!n) return;
    const r = named[n]; if (!r) return;
    if (Array.isArray(r.customSlots)) setSlots(fillSlots(r.customSlots));
    if (Array.isArray(r.hiddenCameraIds)) setHidden(r.hiddenCameraIds);
    try { localStorage.setItem(K_SAVED, JSON.stringify(r)); if (Array.isArray(r.customSlots)) persistSlots(r.customSlots); } catch { /* bỏ qua */ }
    notify(`Đã nạp layout "${n}"`, 'info');
  };
  const deleteLayout = () => {
    if (!chosen) return;
    const next = { ...named }; delete next[chosen];
    setNamed(next); setChosen('');
    try { localStorage.setItem(K_NAMED, JSON.stringify(next)); } catch { /* bỏ qua */ }
    notify(`Đã xóa layout "${chosen}"`, 'info');
  };
  const resetLayout = () => {
    try { localStorage.removeItem(K_SAVED); localStorage.removeItem(K_SLOTS); } catch { /* bỏ qua */ }
    setSlots(blankSlots()); setHidden([]); setChosen(''); closeBar();
    notify('Đã khôi phục bố cục mặc định', 'info');
  };
  const pickList = useMemo(() => {
    const s = q.trim().toLowerCase();
    return all.filter((c) => {
      const on = onScreen.has(String(c.id));
      if ((pf === 'available' && on) || (pf === 'onScreen' && !on)) return false;
      return !s || `${c.name} ${c.code} ${c.zone_name}`.toLowerCase().includes(s);
    });
  }, [all, q, pf, onScreen]);

  const tile = (cam, slotIndex) => {
    const live = cam.status === 'ONLINE';
    return (
      <div key={`custom-slot-${slotIndex}-${cam.id}`} data-testid={`live-camera-tile-${cam.id}`} onClick={() => onSelectCamera(cam.rawCamera || cam)}
        className="bg-black border-2 border-red-500 border-ioc-danger shadow-md shadow-red-500/30 rounded-ioc-3 overflow-hidden flex flex-col justify-between h-full w-full aspect-video relative group cursor-pointer transition-all hover:scale-[1.01] hover:border-red-400">
        <div className="absolute top-1.5 left-1.5 right-1.5 z-20 flex items-center justify-between gap-1 pointer-events-none">
          <div className="flex items-center gap-1">
            <div className={`flex items-center gap-1 bg-black/85 backdrop-blur-xs px-1.5 py-0.5 rounded text-[9px] font-bold ${live ? 'text-emerald-400' : 'text-slate-400'}`}>
              <span className={`w-1.5 h-1.5 rounded-full ${live ? 'bg-emerald-400 animate-pulse' : 'bg-slate-500'}`} />
              <span>{live ? 'TRỰC TIẾP' : 'Ngoại tuyến'}</span>
            </div>
          </div>
          {cam.alertTag && <div className="bg-ioc-danger text-ioc-on-solid px-1.5 py-0.5 rounded text-[8.5px] font-extrabold tracking-wide uppercase shadow">{cam.alertTag}</div>}
        </div>
        <div className="flex-1 w-full h-full min-h-0 bg-black flex items-center justify-center relative overflow-hidden">
          {live ? (
            <div key={`${refreshAt}-${tileRefresh[cam.id] || 0}`} className="w-full h-full relative overflow-hidden bg-slate-950">
              <img
                src={cam.snapshotUrl || assetUrl(`/api/v1/cameras/${encodeURIComponent(cam.code || cam.id)}/snapshot?_t=${refreshAt}-${tileRefresh[cam.id] || 0}`)}
                alt={cam.name || cam.code}
                className="w-full h-full object-cover opacity-95"
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-1.5 text-slate-500">
              <Camera className="w-8 h-8 opacity-40" />
              <span className="text-[10px] font-mono">{cam.name || cam.code} (Ngoại tuyến)</span>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10 pointer-events-none" />
          <div className="absolute left-2 bottom-1.5 right-2 text-[10px] text-slate-200 font-medium truncate pointer-events-none drop-shadow-md z-20 transition-[bottom] duration-200 group-hover:bottom-11">
            <span className="font-semibold text-white">{cam.name}</span>
            {cam.code && <span className="text-slate-300 font-mono text-[9px] ml-1">({cam.code})</span>}
          </div>
          <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/95 to-black/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center gap-1.5 z-30 pointer-events-auto">
            <button type="button" title="Xem trực tiếp (Live Stream HD)" aria-label="Xem trực tiếp" onClick={(e) => { e.stopPropagation(); onSelectCamera(cam.rawCamera || cam); }} className="w-7 h-7 rounded-md bg-ioc-accent text-slate-950 hover:bg-white flex items-center justify-center transition cursor-pointer shadow-md"><Play className="w-3.5 h-3.5 fill-current ml-0.5" /></button>
            <button type="button" title="Làm mới camera trực tiếp" aria-label="Làm mới camera trực tiếp" onClick={(e) => { e.stopPropagation(); setTileRefresh((r) => ({ ...r, [cam.id]: Date.now() })); }} className={HOVER_BTN}><RefreshCw className="w-3.5 h-3.5" /></button>
            <button type="button" title="Chụp ảnh" data-camera-action="snapshot" onClick={(e) => { e.stopPropagation(); window.open(assetUrl(`/api/v1/cameras/${encodeURIComponent(cam.code || cam.id)}/snapshot?_t=${Date.now()}`), '_blank'); notify(`Đã cập nhật · ${cam.name || cam.code}`, 'success'); }} className={HOVER_BTN}><Aperture className="w-3.5 h-3.5" /></button>
            <button type="button" title="Phóng to camera" data-camera-action="fullscreen" onClick={(e) => { e.stopPropagation(); onSelectCamera(cam.rawCamera || cam); }} className={HOVER_BTN}><Maximize2 className="w-3.5 h-3.5" /></button>
            <button type="button" title="Đổi camera cho khung này" onClick={(e) => { e.stopPropagation(); openPicker(slotIndex); }} className={HOVER_BTN}><Search className="w-3.5 h-3.5" /></button>
            <button type="button" title="Gỡ camera khỏi khung này" onClick={(e) => { e.stopPropagation(); assign(slotIndex, '__EMPTY__'); }} className="w-7 h-7 rounded-md bg-slate-900/80 border border-ioc-border text-white hover:bg-ioc-danger hover:border-ioc-danger hover:text-white flex items-center justify-center transition cursor-pointer shadow-md"><X className="w-3.5 h-3.5" /></button>
          </div>
        </div>
      </div>
    );
  };
  const empty = (i) => (
    <div key={`empty-slot-${i}`} data-empty-slot={i} onClick={() => openPicker(i)} title="Chọn Camera"
      className="bg-black border-2 border-slate-800 hover:border-red-500/80 rounded-ioc-3 overflow-hidden flex flex-col items-center justify-center h-full w-full aspect-video relative group cursor-pointer transition-all duration-200 select-none shadow-md">
      <div className="empty-slot flex flex-col items-center justify-center gap-2 text-slate-400 group-hover:text-white transition-colors pointer-events-none">
        <Plus size={32} strokeWidth={1.5} className="text-slate-500 group-hover:text-white transition-all group-hover:scale-110 duration-200" />
        <span className="text-xs text-slate-400 group-hover:text-white font-medium transition-colors tracking-wide">Chọn Camera</span>
      </div>
    </div>
  );

  return (
    <div className="kcn-cq-root bg-ioc-panel border border-ioc-border rounded-ioc-3 flex flex-col h-full min-h-0 text-ioc-text min-w-0 overflow-visible relative shadow-lg transition-all duration-200">
      <div className="flex items-center justify-between border-b border-ioc-border px-3 py-1.5 flex-wrap gap-2 shrink-0 relative z-30">
        <div className="flex items-center gap-2">
          <h3 className="text-[11px] font-bold text-ioc-text uppercase tracking-wider flex items-center gap-1.5"><span className="w-1 h-3 bg-ioc-ok rounded-ioc-0 shrink-0" /><span>Camera trực tiếp</span></h3>
        </div>
        <div className="flex items-center gap-2 text-xs tabular-nums flex-wrap">
          <button type="button" onClick={() => { setRefreshAt(Date.now()); notify('Đã cập nhật · Camera trực tiếp', 'info'); }} title="Làm mới toàn bộ" aria-label="Làm mới toàn bộ" className={`${HEAD_BTN} px-2 py-1 flex items-center gap-1 text-[10px] font-semibold transition cursor-pointer`}>
            <RefreshCw className="w-3 h-3" /><span className="hidden md:inline">Làm mới</span>
          </button>
          <button type="button" onClick={() => onToggleLayoutBar?.()} aria-expanded={!!isLayoutBarOpen} title="Quản lý bố cục" aria-label="Quản lý bố cục"
            className={`bg-ioc-panel2 border ${isLayoutBarOpen ? 'border-ioc-accent text-ioc-text' : 'border-ioc-border text-ioc-muted'} hover:border-ioc-accent hover:text-ioc-text rounded-lg px-2 py-1 flex items-center gap-1 text-[10px] font-semibold transition cursor-pointer`}>
            <LayoutGrid className="w-3 h-3 text-[#38bdf8]" /><span>Bố cục</span>{isLayoutBarOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
          {hidden.length > 0 && (
            <button type="button" onClick={() => setHidden([])} title="Quay lại" aria-label="Quay lại" className={`${HEAD_BTN} w-6 h-6 flex items-center justify-center transition cursor-pointer`}><RotateCcw className="w-3.5 h-3.5" /></button>
          )}
          <button type="button" onClick={() => onToggleCollapse?.(!isCollapsed)} aria-label={isCollapsed ? 'Mở rộng camera wall' : 'Thu gọn camera wall'} className={`${HEAD_BTN} w-6 h-6 flex items-center justify-center text-xs font-bold transition cursor-pointer`}>
            {isCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          </button>
        </div>
      </div>
      {!isCollapsed && isLayoutBarOpen && (
        <div data-testid="livecam-layout-bar" className="flex items-center gap-2 px-3 py-1.5 bg-ioc-panel2/90 border-b border-ioc-border shrink-0 flex-wrap text-xs">
          <input type="text" value={layoutName} onChange={(e) => setLayoutName(e.target.value)} placeholder="Tên layout..." maxLength={24}
            className="bg-ioc-panel border border-ioc-border rounded px-2 py-0.5 text-[11px] font-semibold font-[inherit] text-ioc-text placeholder:text-ioc-dim placeholder:font-normal outline-none focus:border-ioc-accent w-28" />
          <button type="button" onClick={saveLayout} className={BAR_BTN}><Save className="w-3 h-3 text-sky-400" /><span>Lưu layout</span></button>
          <select value={chosen} onChange={(e) => loadLayout(e.target.value)} className="bg-ioc-panel border border-ioc-border rounded px-2 py-0.5 text-[11px] font-semibold font-[inherit] text-ioc-text outline-none focus:border-ioc-accent max-w-[140px] cursor-pointer">
            <option value="" className="font-[inherit]">— Layout đã lưu —</option>
            {Object.keys(named).map((n) => <option key={n} value={n} className="font-[inherit]">{n}</option>)}
          </select>
          {chosen && <button type="button" onClick={deleteLayout} title="Xóa layout đang chọn" aria-label="Xóa layout đang chọn" className="bg-ioc-panel border border-ioc-border hover:border-red-500 text-slate-400 hover:text-red-400 rounded p-1 transition cursor-pointer"><Trash2 className="w-3 h-3" /></button>}
          <button type="button" onClick={resetLayout} title="Khôi phục mặc định" className={`${BAR_BTN} ml-auto`}><RotateCcw className="w-3 h-3 text-[#eab308]" /><span>Mặc định</span></button>
        </div>
      )}
      {!isCollapsed && (
        <div ref={gridRef} className="kcn-cq-cam-grid gap-2 p-2 h-full w-full min-h-0 overflow-hidden flex-1 transition-all duration-200">
          {layout.every((s) => !s.cam) ? (
            <div data-testid="livecam-empty-state" className="col-span-full w-full h-full flex flex-col items-center justify-center text-center text-ioc-dim text-xs py-4 gap-1">
              <Camera className="w-8 h-8 opacity-30 mb-1" /><span className="font-medium text-ioc-text/80">Không có dữ liệu</span>
            </div>
          ) : layout.map(({ slotIndex, cam }) => (cam ? tile(cam, slotIndex) : empty(slotIndex)))}
        </div>
      )}
      {picker !== null && createPortal(
        <div className="fixed inset-0 z-[210000] flex items-center justify-center bg-black/75 backdrop-blur-xs p-4" onClick={() => setPicker(null)}>
          <div className="bg-ioc-panel border border-ioc-border2 rounded-ioc-3 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[85vh] text-ioc-text" onClick={(e) => e.stopPropagation()}>
            <div className="px-4 py-3 border-b border-ioc-border flex items-center justify-between bg-ioc-panel2">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-ioc-1 bg-ioc-accent-bg border border-ioc-accent/30 flex items-center justify-center text-ioc-accent"><Camera className="w-4 h-4" /></div>
                <div>
                  <h4 className="text-xs font-bold text-ioc-text uppercase tracking-wider flex items-center gap-1.5"><span>Chọn Camera · Khung #{picker + 1}</span></h4>
                  <p className="text-[11px] text-ioc-dim">Bấm vào camera bên dưới để hiển thị lên màn hình</p>
                </div>
              </div>
              <button type="button" onClick={() => setPicker(null)} title="Đóng" aria-label="Đóng" className="w-7 h-7 rounded-ioc-1 bg-ioc-panel hover:bg-ioc-panel2 border border-ioc-border text-ioc-muted hover:text-ioc-text flex items-center justify-center transition-colors cursor-pointer"><X className="w-3.5 h-3.5" /></button>
            </div>
            <div className="p-3 border-b border-ioc-border bg-ioc-panel2/60 space-y-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-ioc-dim pointer-events-none" />
                <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm camera theo tên, mã, phân khu..." autoFocus
                  className="w-full bg-ioc-panel border border-ioc-border rounded-ioc-1 pl-9 pr-8 py-1.5 text-xs text-ioc-text placeholder:text-ioc-dim outline-none focus:outline-none focus:ring-0 focus:border-ioc-accent transition-colors" />
                {q && <button type="button" onClick={() => setQ('')} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-ioc-dim hover:text-ioc-text cursor-pointer"><X className="w-3.5 h-3.5" /></button>}
              </div>
              <div className="flex items-center gap-1.5 pt-0.5">
                <button type="button" onClick={() => setPf('all')} className={FILTER_BTN(pf === 'all')}>Tất cả ({all.length})</button>
                <button type="button" onClick={() => setPf('available')} className={FILTER_BTN(pf === 'available')}>Chưa thêm ({available})</button>
                <button type="button" onClick={() => setPf('onScreen')} className={FILTER_BTN(pf === 'onScreen')}>Đang hiển thị ({onScreen.size})</button>
              </div>
              {layout[picker]?.cam && (
                <div className="flex items-center justify-between px-2.5 py-1.5 bg-ioc-accent-bg border border-ioc-accent/30 rounded-ioc-1 text-xs mt-1">
                  <span className="text-ioc-accent text-[11px] font-medium truncate mr-2">Đang chọn: {layout[picker].cam.name || layout[picker].cam.code}</span>
                  <button type="button" onClick={() => assign(picker, '__EMPTY__')} className="px-2 py-0.5 rounded-ioc-0 bg-ioc-danger-bg hover:bg-ioc-danger hover:text-ioc-on-solid border border-ioc-danger text-ioc-danger text-[10px] font-bold transition-colors cursor-pointer shrink-0">Để trống khung này</button>
                </div>
              )}
            </div>
            <div className="flex-1 overflow-y-auto p-2 space-y-1.5 max-h-[50vh] bg-ioc-panel">
              {pickList.length === 0 ? <div className="py-8 text-center text-ioc-dim text-xs">Không tìm thấy camera phù hợp</div> : pickList.map((c) => {
                const at = onScreen.get(String(c.id)); const here = at === picker + 1; const elsewhere = at != null && !here; const on = c.status === 'ONLINE';
                return (
                  <div key={c.id} onClick={() => !here && assign(picker, c.id)}
                    className={`flex items-center justify-between p-2.5 rounded-ioc-1 border transition-all ${here ? 'bg-ioc-accent-bg border-ioc-accent text-ioc-text shadow-xs font-medium cursor-default' : elsewhere ? 'bg-ioc-panel2/60 border-ioc-border/70 hover:bg-ioc-panel2 hover:border-ioc-border2 text-ioc-muted hover:text-ioc-text cursor-pointer' : 'bg-ioc-panel2 border-ioc-border hover:bg-ioc-panel hover:border-ioc-border2 text-ioc-text cursor-pointer'}`}>
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className={`w-2 h-2 rounded-full shrink-0 ${on ? 'bg-ioc-ok ring-2 ring-ioc-ok/20' : 'bg-ioc-dim'}`} />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate flex items-center gap-1.5"><span className="truncate text-ioc-text font-medium">{c.name || c.code}</span>{c.code && <span className="text-[10px] text-ioc-dim font-mono">({c.code})</span>}</div>
                        <div className="text-[10px] text-ioc-dim flex items-center gap-2"><span>{c.zone_name || 'Toàn khu'}</span></div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      {here ? (
                        <span className="text-[9.5px] font-bold px-2 py-0.5 rounded-ioc-0 bg-ioc-accent-bg text-ioc-accent border border-ioc-accent/40 flex items-center gap-1"><Check className="w-2.5 h-2.5 stroke-[3]" />Đang ở khung này</span>
                      ) : elsewhere ? (
                        <button type="button" onClick={(e) => { e.stopPropagation(); assign(picker, c.id); }} title={`Đang ở Khung #${at} · Bấm để chuyển sang khung này`} className="text-[10px] font-semibold px-2 py-0.5 rounded-ioc-0 bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/30 hover:bg-amber-500 hover:text-white transition cursor-pointer flex items-center gap-1 shrink-0"><ArrowRightLeft className="w-2.5 h-2.5" /><span>Chuyển</span></button>
                      ) : (
                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-ioc-0 bg-ioc-accent-bg text-ioc-accent border border-ioc-accent/30 hover:bg-ioc-accent hover:text-ioc-accent-ink transition flex items-center gap-1"><Plus className="w-2.5 h-2.5 stroke-[3]" />Chọn</span>
                      )}
                      <span className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded-ioc-0 ${on ? 'bg-ioc-ok/10 text-ioc-ok border border-ioc-ok/30' : 'bg-ioc-panel text-ioc-dim border border-ioc-border'}`}>{on ? 'Trực tuyến' : 'Ngoại tuyến'}</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="px-4 py-2.5 border-t border-ioc-border bg-ioc-panel2 flex items-center justify-between text-xs text-ioc-dim">
              <span>Tổng cộng {all.length} camera trong hệ thống</span>
              <button type="button" onClick={() => setPicker(null)} className="px-3 py-1 rounded-ioc-1 bg-ioc-panel hover:bg-ioc-panel2 text-ioc-text font-medium transition-colors cursor-pointer text-xs border border-ioc-border">Đóng</button>
            </div>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}

const MemoWidget = memo(LiveCamWidget);

/** Khung chứa dải camera (Ja gốc): chiều cao theo trạng thái thu gọn / thanh bố cục */
export default function LiveCamStrip({ cameras = [], communeName = '', onSelectCamera, isCollapsed, onToggleCollapse, toast }) {
  const [bar, setBar] = useState(false);
  const key = communeName || 'default';
  return (
    <div data-testid="xaphuong-live-camera-card" className={`w-full min-w-0 shrink-0 transition-all duration-300 ${isCollapsed ? 'h-[40px]' : bar ? 'h-[calc(19vh+78px)] min-h-[220px]' : 'h-[calc(19vh+40px)] min-h-[185px]'}`}>
      <MemoWidget key={key} cameras={cameras} onSelectCamera={(c) => onSelectCamera?.(c)} storageKeyPrefix={`smart_vms_xaphuong_livecam_${key}`}
        isCollapsed={isCollapsed} onToggleCollapse={onToggleCollapse} isLayoutBarOpen={bar} onToggleLayoutBar={(v) => setBar((b) => (typeof v === 'boolean' ? v : !b))} toast={toast} />
    </div>
  );
}
