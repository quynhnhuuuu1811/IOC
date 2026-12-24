import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { PanelLeft, ChevronLeft, ChevronRight, Save, RefreshCw, StretchHorizontal, Maximize2, Minimize2, X } from 'lucide-react';
import { useApi, useApiMutation, listOf, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { CameraTree } from './components/CameraTree';
import { StatusCounts, FilterSelect, CameraSelector, GridSizeSelect, LayoutSelector, TOOL_BTN } from './components/ToolbarWidgets';
import { GridCell } from './components/GridCell';
import { LiveViewModal } from './components/LiveViewModal';
import { SaveLayoutModal } from './components/SaveLayoutModal';
import { GRID_CLASS, gridFor, hierarchyOptions, isOnline } from './utils';

const resize = (slots, n) => Array.from({ length: n }, (_, i) => slots[i] ?? null);

export default function LiveMonitoringPage() {
  const { organizationId } = useAuth();
  const camQ = useApi('/cameras', { limit: 500 });
  const treeQ = useApi('/user-management/hierarchy/tree', organizationId ? { organization_id: organizationId } : undefined);
  const layoutsQ = useApi('/layouts');
  const speakersQ = useApi('/speakers/options', organizationId ? { organization_id: organizationId } : undefined);
  const saveLayout = useApiMutation('POST', '/layouts', { invalidate: ['/layouts'] });

  const cameras = useMemo(() => listOf(camQ.data), [camQ.data]);
  const tree = unwrap(treeQ.data);
  const layouts = useMemo(() => listOf(layoutsQ.data).slice().sort((a, b) => (!!b.is_default - !!a.is_default)
    || new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0)), [layoutsQ.data]);
  const byId = useMemo(() => new Map(cameras.map((c) => [String(c.id), c])), [cameras]);

  const [searchParams] = useSearchParams();
  const [collapsed, setCollapsed] = useState(false);
  const [site, setSite] = useState(() => searchParams.get('site') || 'all');
  const [area, setArea] = useState(() => searchParams.get('area') || 'all');
  const [zone, setZone] = useState('all');
  const [gridSize, setGridSize] = useState(4);
  const [slots, setSlots] = useState(() => resize([], 4));
  const autoFilledRef = useRef(false);
  const [layoutId, setLayoutId] = useState(null);
  const [fit, setFit] = useState('contain');
  const [nonce, setNonce] = useState(0);
  const [full, setFull] = useState(false);
  const [viewing, setViewing] = useState(null);
  const [pickSlot, setPickSlot] = useState(null);
  const [saveOpen, setSaveOpen] = useState(false);
  const rootRef = useRef(null);

  // Như bản gốc: khi trang ở chế độ toàn màn hình thì ẩn thanh công cụ và cột camera.
  useEffect(() => {
    const onChange = () => setFull(!!document.fullscreenElement && document.fullscreenElement === rootRef.current);
    document.addEventListener('fullscreenchange', onChange);
    document.addEventListener('webkitfullscreenchange', onChange);
    return () => {
      document.removeEventListener('fullscreenchange', onChange);
      document.removeEventListener('webkitfullscreenchange', onChange);
    };
  }, []);
  // Dự phòng khi trình duyệt không hỗ trợ Fullscreen API: Esc để thoát.
  useEffect(() => {
    if (!full || document.fullscreenElement) return undefined;
    const onKey = (e) => e.key === 'Escape' && setFull(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [full]);

  const opts = useMemo(() => hierarchyOptions(tree, site, area), [tree, site, area]);
  const filtered = useMemo(() => cameras.filter((c) => (site === 'all' || String(c.site_id) === site)
    && (area === 'all' || String(c.area_id) === area) && (zone === 'all' || String(c.zone_id) === zone)), [cameras, site, area, zone]);
  const isFiltering = site !== 'all' || area !== 'all' || zone !== 'all';

  // Nếu mở từ Dashboard sát hạch với ?site / ?area, tự động nạp sẵn các camera vào lưới.
  useEffect(() => {
    if (autoFilledRef.current || !filtered.length) return;
    if (!searchParams.get('site') && !searchParams.get('area')) return;
    if (slots.some(Boolean)) return;
    autoFilledRef.current = true;
    const initIds = filtered.slice(0, gridSize).map((c) => String(c.id));
    setSlots(resize(initIds, gridSize));
  }, [filtered, gridSize, searchParams, slots]);

  const selectedIds = useMemo(() => new Set(slots.filter(Boolean).map(String)), [slots]);
  const setGrid = (n) => { setGridSize(n); setSlots((s) => resize(s.filter(Boolean), n)); };

  // Thêm / bỏ một camera: điền vào ô trống đầu tiên, tự tăng lưới nếu đầy (như bản gốc).
  const toggleCamera = (id) => {
    id = String(id);
    setSlots((s) => {
      if (s.includes(id)) return s.map((x) => (x === id ? null : x));
      const i = s.findIndex((x) => !x);
      if (i >= 0) return s.map((x, k) => (k === i ? id : x));
      const n = gridFor(s.length + 1);
      if (n > s.length) { setGridSize(n); return resize([...s, id], n); }
      return [id, ...s.slice(1)];
    });
  };
  const setGroup = (ids, on) => {
    const list = ids.map(String);
    setSlots((s) => {
      if (!on) return s.map((x) => (list.includes(x) ? null : x));
      const keep = s.filter(Boolean);
      const next = [...keep, ...list.filter((id) => !keep.includes(id))];
      const n = Math.max(gridSize, gridFor(next.length));
      setGridSize(n);
      return resize(next, n);
    });
  };
  const putInSlot = (slot, id) => setSlots((s) => s.map((x, k) => (k === slot ? String(id) : x === String(id) ? null : x)));

  // Phân trang: mỗi trang là một nhóm camera vừa đủ lưới hiện tại.
  const totalPages = Math.max(1, Math.ceil(filtered.length / gridSize));
  const page = useMemo(() => {
    for (let p = 0; p < totalPages; p += 1) {
      const ids = filtered.slice(p * gridSize, (p + 1) * gridSize).map((c) => String(c.id));
      if (ids.length && ids.every((id, i) => slots[i] === id) && slots.slice(ids.length).every((x) => !x)) return p + 1;
    }
    return null;
  }, [filtered, gridSize, slots, totalPages]);
  const goPage = (p) => setSlots(resize(filtered.slice((p - 1) * gridSize, p * gridSize).map((c) => String(c.id)), gridSize));

  const applyLayout = (l) => {
    const n = Number(l.grid_size) || gridFor((l.cameras ?? []).length);
    const next = Array.from({ length: n }, () => null);
    (l.cameras ?? []).forEach((c, i) => {
      const id = String(typeof c === 'object' ? c.camera_id ?? c.id : c);
      const slot = Number.isInteger(Number(c?.slot)) ? Number(c.slot) : i;
      if (slot < n && byId.has(id)) next[slot] = id;
    });
    setGridSize(n); setSlots(next); setLayoutId(l.id);
  };

  const toggleFullscreen = () => {
    const el = rootRef.current;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else if (el?.requestFullscreen) el.requestFullscreen().catch(() => setFull((f) => !f));
    else setFull((f) => !f);
  };
  const refresh = () => { camQ.refetch(); layoutsQ.refetch(); setNonce((n) => n + 1); };

  return (
    // Bản gốc: <main> cao đúng 100dvh, trang lấp đầy phần còn lại dưới header (h-14 / sm:h-16) trừ đệm p-4 (max-md:p-2).
    <div ref={rootRef} className={clsx('live-monitoring-page relative m-0 flex min-h-0 w-full max-w-full flex-none flex-col overflow-hidden bg-bg p-0 text-[1rem] leading-[1.6] text-ink',
      full ? 'fixed inset-0 z-[9999] h-screen' : 'h-[calc(100dvh-3.5rem-1rem)] max-h-[calc(100dvh-3.5rem-1rem)] sm:h-[calc(100dvh-4rem-1rem)] sm:max-h-[calc(100dvh-4rem-1rem)] md:h-[calc(100dvh-4rem-2rem)] md:max-h-[calc(100dvh-4rem-2rem)]')}>
      <div className={clsx('relative z-[100] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden mb-0 mt-0 shrink-0 overflow-x-auto border-b border-t border-line bg-bg-card p-1.5 px-2 sm:px-4', full && 'hidden')}>
        <div className="flex w-full min-w-0 items-center justify-between gap-2 sm:gap-2.5">
          <div className="flex min-w-max shrink-0 items-center justify-start gap-2 whitespace-nowrap sm:gap-3">
            <button type="button" data-testid="monitoring-sidebar-toggle-btn" aria-expanded={!collapsed} onClick={() => setCollapsed((c) => !c)} title={collapsed ? 'Mở danh sách camera' : 'Ẩn danh sách camera'}
              className={clsx('inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border transition-all duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] active:scale-95',
                collapsed ? 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300 dark:hover:bg-slate-800'
                  : 'border-blue-200 bg-blue-50 text-blue-600 shadow-sm dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400')}>
              <PanelLeft size={16} className={clsx('transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)]', collapsed ? 'scale-95 opacity-80' : 'scale-100 opacity-100')} />
            </button>
            <div className="hidden items-center sm:flex"><StatusCounts cameras={cameras} /></div>
            {opts.sites.length > 0 && <FilterSelect label="Địa điểm" value={site} onChange={(v) => { setSite(v); setArea('all'); setZone('all'); }} allLabel="Tất cả địa điểm" options={opts.sites} />}
            {opts.areas.length > 0 && <FilterSelect label="Khu vực" value={area} onChange={(v) => { setArea(v); setZone('all'); }} allLabel="Tất cả khu vực" options={opts.areas} />}
            {opts.zones.length > 0 && <FilterSelect label="Phân khu" value={zone} onChange={setZone} allLabel="Tất cả phân khu" options={opts.zones} />}
            {isFiltering && (
              <button type="button" onClick={() => { setSite('all'); setArea('all'); setZone('all'); }} title="Xóa bộ lọc"
                className="inline-flex h-9 shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 px-2.5 text-xs font-semibold text-slate-600 transition-all hover:bg-slate-200 hover:text-red-600">
                <X size={13} /><span>Xóa bộ lọc</span>
              </button>
            )}
            <CameraSelector cameras={filtered} selectedIds={selectedIds} gridSize={gridSize} onToggle={toggleCamera}
              onSelectAll={(ids) => setGroup(ids, true)} onClearAll={() => setSlots(resize([], gridSize))} />
            <div className="flex min-h-9 items-center gap-0 rounded-lg border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800">
              <button type="button" onClick={() => goPage((page ?? 1) - 1)} disabled={!page || page <= 1} title="Trang trước" aria-label="Trang trước"
                className="flex h-[2.125rem] w-8 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-ink-mute hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft size={16} /></button>
              <span className="flex min-w-14 items-baseline justify-center gap-0.5 px-1.5 text-xs font-semibold text-slate-700 dark:text-slate-200">
                <span className="text-blue-600">{page || '–'}</span><span className="font-normal text-ink-soft">/</span><span className="font-normal text-ink-soft">{totalPages}</span>
              </span>
              <button type="button" onClick={() => goPage((page ?? 0) + 1)} disabled={page != null && page >= totalPages} title="Trang sau" aria-label="Trang sau"
                className="flex h-[2.125rem] w-8 cursor-pointer items-center justify-center rounded-md border-0 bg-transparent p-0 text-ink-mute hover:bg-blue-50 hover:text-blue-600 disabled:cursor-not-allowed disabled:opacity-40"><ChevronRight size={16} /></button>
            </div>
          </div>
          <div className="flex shrink-0 items-center justify-end gap-3">
            <GridSizeSelect value={gridSize} onChange={setGrid} />
            <div className="flex shrink-0 items-center gap-1.5">
              <button type="button" onClick={() => setSaveOpen(true)} title="Lưu bố cục" aria-label="Lưu bố cục" className={TOOL_BTN}><Save size={16} /></button>
              <LayoutSelector layouts={layouts} loading={layoutsQ.isLoading} activeId={layoutId} onApply={applyLayout} />
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              <button type="button" onClick={refresh} disabled={camQ.isFetching} title="Làm mới" aria-label="Làm mới" className={TOOL_BTN}><RefreshCw size={16} className={camQ.isFetching ? 'animate-spin' : ''} /></button>
              <button type="button" onClick={() => setFit((f) => (f === 'fill' ? 'contain' : 'fill'))} title={fit === 'fill' ? 'Tỉ lệ chuẩn video (Contain)' : 'Dãn đầy khung video (Fill)'}
                aria-label="Chế độ hiển thị" className={clsx(TOOL_BTN, fit === 'fill' && '!border-blue-500 !bg-blue-600 !text-white hover:!bg-blue-500')}><StretchHorizontal size={16} /></button>
              <button type="button" onClick={toggleFullscreen} data-testid="monitoring-fullscreen-btn" title="Toàn màn hình" aria-label="Toàn màn hình" className={TOOL_BTN}>{full ? <Minimize2 size={16} /> : <Maximize2 size={16} />}</button>
            </div>
          </div>
        </div>
      </div>

      <div className="relative flex h-0 max-h-full min-h-0 w-full min-w-0 flex-1 overflow-hidden">
        {!full && <CameraTree collapsed={collapsed} cameras={filtered} hierarchy={tree} selectedIds={selectedIds}
          onToggle={toggleCamera} onToggleGroup={setGroup} onOpen={setViewing} />}
        <div className={clsx(`live-video-grid grid-size-${gridSize} relative z-0 grid h-full min-h-0 min-w-0 flex-1 gap-0.5 bg-black p-0.5 max-lg:overflow-y-auto lg:overflow-hidden`, GRID_CLASS[gridSize] ?? GRID_CLASS[4])}>
          {slots.map((id, i) => (
            <GridCell key={i} index={i} camera={id ? byId.get(id) : null} gridSize={gridSize} fit={fit} nonce={nonce} active={pickSlot === i}
              onPick={() => setPickSlot(i)} onOpen={setViewing} onRemove={() => setSlots((s) => s.map((x, k) => (k === i ? null : x)))}
              onDropCamera={(cid) => putInSlot(i, cid)} />
          ))}
        </div>
      </div>

      {pickSlot !== null && (
        <SlotPicker cameras={filtered} selectedIds={selectedIds} slot={pickSlot}
          onPick={(id) => { putInSlot(pickSlot, id); setPickSlot(null); }} onClose={() => setPickSlot(null)} />
      )}
      {viewing && <LiveViewModal camera={viewing} speakers={unwrap(speakersQ.data)} onClose={() => setViewing(null)} />}
      <SaveLayoutModal open={saveOpen} gridSize={gridSize} count={selectedIds.size} saving={saveLayout.isPending} error={saveLayout.error?.message}
        onClose={() => setSaveOpen(false)}
        onSave={(v) => saveLayout.mutate({ ...v, grid_size: gridSize, cameras: slots.map((id, slot) => (id ? { slot, camera_id: id } : null)).filter(Boolean) },
          { onSuccess: (res) => { setSaveOpen(false); setLayoutId(unwrap(res)?.id ?? null); } })} />
    </div>
  );
}

/** Chọn camera cho một ô trống */
function SlotPicker({ cameras, selectedIds, slot, onPick, onClose }) {
  const [q, setQ] = useState('');
  const list = cameras.filter((c) => !q.trim() || `${c.name} ${c.code}`.toLowerCase().includes(q.trim().toLowerCase()));
  return createPortal(
    <div className="fixed inset-0 z-[10000] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label="Chọn Camera" className="flex max-h-[70vh] w-full max-w-sm flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#0f172a]">
        <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
          <span className="text-sm font-bold text-slate-800 dark:text-slate-100">Chọn Camera · Ô #{slot + 1}</span>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-md p-1 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"><X size={16} /></button>
        </div>
        <div className="border-b border-slate-200 p-2.5 dark:border-slate-800">
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm camera..." className="h-8 w-full rounded-lg border border-slate-200 bg-white px-3 text-xs text-slate-800 outline-none focus:border-blue-500 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
        </div>
        <div className="flex-1 overflow-y-auto p-1.5">
          {list.length ? list.map((c) => (
            <button key={c.id} type="button" onClick={() => onPick(c.id)}
              className={clsx('flex w-full items-center gap-2 rounded-lg p-2 px-2.5 text-left text-xs transition-colors',
                selectedIds.has(String(c.id)) ? 'bg-blue-50 font-semibold text-blue-900 dark:bg-blue-950/60 dark:text-blue-300' : 'text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-slate-800')}>
              <span className={clsx('h-2 w-2 shrink-0 rounded-full', isOnline(c) ? 'bg-emerald-500' : 'bg-slate-400')} />
              <span className="min-w-0 flex-1 truncate">{c.name || c.code}</span>
              <span className="shrink-0 font-mono text-[10px] text-slate-400">{c.code}</span>
            </button>
          )) : <p className="p-4 text-center text-xs italic text-slate-500">Không có camera</p>}
        </div>
      </div>
    </div>,
    document.body,
  );
}
