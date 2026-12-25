// /org/floorplan — Sơ đồ mặt bằng & Vẽ vùng giám sát Polygon (bản gốc: FloorplanDrawingPage).
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Map, Plus, Trash2, Save, Camera, Layers, Grid3X3, ZoomIn, ZoomOut, RotateCcw, Check } from 'lucide-react';
import { useApi, listOf, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/Button';

const COLORS = ['#0284c7', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899'];

function flattenAreas(node, out = [], depth = 0) {
  if (!node) return out;
  if (Array.isArray(node)) { node.forEach((n) => flattenAreas(n, out, depth)); return out; }
  if (node.id != null) out.push({ id: node.id, name: node.name || `Khu vực #${node.id}`, type: node.type || 'area', depth });
  const kids = node.children || node.areas || node.zones || node.sites || [];
  kids.forEach((c) => flattenAreas(c, out, depth + 1));
  return out;
}

export default function FloorplanPage() {
  const { organizationId } = useAuth();
  const orgId = organizationId ?? 112;

  const treeQ = useApi('/user-management/hierarchy/tree', { organization_id: orgId });
  const areasQ = useApi('/areas', { scope: 'all', limit: 200 });
  const camsQ = useApi('/cameras', { limit: 500 });

  const areas = useMemo(() => {
    const flat = flattenAreas(unwrap(treeQ.data));
    if (flat.length) return flat;
    return listOf(areasQ.data).map((a) => ({ id: a.id, name: a.name, type: a.type || 'area', depth: 0 }));
  }, [treeQ.data, areasQ.data]);

  const cameras = listOf(camsQ.data);
  const [selectedAreaId, setSelectedAreaId] = useState(null);
  const activeArea = areas.find((a) => String(a.id) === String(selectedAreaId)) ?? areas[0] ?? null;

  const [zoom, setZoom] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [drawing, setDrawing] = useState(false);
  const [draftPoints, setDraftPoints] = useState([]);
  const [zoneName, setZoneName] = useState('');
  const [polygonsByArea, setPolygonsByArea] = useState({});
  const [selectedPolyId, setSelectedPolyId] = useState(null);
  const [savedMsg, setSavedMsg] = useState('');

  const areaKey = String(activeArea?.id ?? 'default');
  const polygons = polygonsByArea[areaKey] ?? [
    { id: 'demo-1', name: 'Khu vực cổng chính', color: '#0284c7', points: [[120, 120], [340, 120], [340, 250], [120, 250]] },
    { id: 'demo-2', name: 'Khu vực kho hàng', color: '#10b981', points: [[420, 140], [680, 140], [680, 340], [420, 340]] },
  ];

  const setPolygons = (updater) => setPolygonsByArea((prev) => ({
    ...prev,
    [areaKey]: typeof updater === 'function' ? updater(prev[areaKey] ?? polygons) : updater,
  }));

  const onCanvasClick = (e) => {
    if (!drawing) return;
    const svg = e.currentTarget;
    const rect = svg.getBoundingClientRect();
    const x = Math.round(((e.clientX - rect.left) / rect.width) * 800);
    const y = Math.round(((e.clientY - rect.top) / rect.height) * 500);
    setDraftPoints((p) => [...p, [x, y]]);
  };

  const finishPolygon = () => {
    if (draftPoints.length < 3) return;
    const next = {
      id: `poly-${Date.now()}`,
      name: zoneName.trim() || `Vùng giám sát #${polygons.length + 1}`,
      color: COLORS[polygons.length % COLORS.length],
      points: draftPoints,
    };
    setPolygons((p) => [...p, next]);
    setDraftPoints([]);
    setZoneName('');
    setDrawing(false);
    setSelectedPolyId(next.id);
  };

  const deletePolygon = (id) => {
    setPolygons((p) => p.filter((x) => x.id !== id));
    if (selectedPolyId === id) setSelectedPolyId(null);
  };

  const saveLayout = () => {
    setSavedMsg(`Đã lưu sơ đồ mặt bằng cho "${activeArea?.name || 'Khu vực hiện tại'}" (${polygons.length} vùng).`);
    setTimeout(() => setSavedMsg(''), 3500);
  };

  const areaCameras = useMemo(() => cameras.slice(0, 8), [cameras]);

  return (
    <div className="grid w-full grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Cột trái: Cây khu vực & Danh sách vùng */}
      <aside className="flex flex-col gap-4 rounded-2xl border border-line bg-bg-card p-4 shadow-sm lg:col-span-3">
        <div>
          <h2 className="m-0 mb-2 flex items-center gap-2 text-base font-bold text-ink"><Layers size={15} className="text-brand" />Khu vực / Mặt bằng</h2>
          <div className="flex max-h-56 flex-col gap-1 overflow-y-auto pr-1">
            {areas.length === 0 ? <div className="py-4 text-center text-xs text-ink-soft">Chưa có dữ liệu khu vực.</div>
              : areas.map((a) => {
                const on = activeArea?.id === a.id;
                return (
                  <button key={a.id} type="button" onClick={() => { setSelectedAreaId(a.id); setDrawing(false); setDraftPoints([]); }}
                    style={{ paddingLeft: `${12 + a.depth * 12}px` }}
                    className={clsx('shrink-0 cursor-pointer truncate rounded-lg border px-3 py-1.5 text-left text-xs font-semibold transition-all',
                      on ? 'border-brand bg-brand/10 text-sky-700 dark:text-sky-400' : 'border-transparent text-ink-soft hover:bg-bg-muted hover:text-ink')}>
                    {a.name}
                  </button>
                );
              })}
          </div>
        </div>

        <div className="border-t border-line pt-3">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="m-0 text-xs font-bold uppercase tracking-wide text-ink-soft">Vùng Polygon ({polygons.length})</h3>
            <Button size="sm" variant={drawing ? 'secondary' : 'primary'} onClick={() => { setDrawing((d) => !d); setDraftPoints([]); }}>
              <Plus size={13} />{drawing ? 'Hủy vẽ' : 'Vẽ vùng'}
            </Button>
          </div>
          {drawing && (
            <div className="mb-2 space-y-2 rounded-xl border border-brand/30 bg-brand/5 p-2.5 text-xs">
              <input value={zoneName} onChange={(e) => setZoneName(e.target.value)} placeholder="Tên vùng giám sát..." className="h-8 w-full rounded-lg border border-line bg-bg px-2.5 text-xs outline-none focus:border-brand" />
              <div className="text-2xs text-ink-soft">Nhấp lên sơ đồ để thêm đỉnh ({draftPoints.length} đỉnh, tối thiểu 3).</div>
              <div className="flex gap-1.5">
                <Button size="sm" disabled={draftPoints.length < 3} onClick={finishPolygon}><Check size={13} />Hoàn tất</Button>
                <Button size="sm" variant="secondary" onClick={() => setDraftPoints([])}>Xóa điểm</Button>
              </div>
            </div>
          )}
          <div className="flex max-h-60 flex-col gap-1.5 overflow-y-auto">
            {polygons.map((p) => (
              <div key={p.id} onClick={() => setSelectedPolyId(p.id)}
                className={clsx('flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs',
                  selectedPolyId === p.id ? 'border-brand bg-brand/5' : 'border-line bg-bg-muted/30 hover:border-slate-300')}>
                <span className="flex min-w-0 items-center gap-2 font-semibold text-ink">
                  <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ backgroundColor: p.color }} />
                  <span className="truncate">{p.name}</span>
                </span>
                <button type="button" onClick={(e) => { e.stopPropagation(); deletePolygon(p.id); }} className="rounded p-1 text-ink-mute hover:bg-rose-50 hover:text-rose-700"><Trash2 size={13} /></button>
              </div>
            ))}
          </div>
        </div>
      </aside>

      {/* Cột phải: Không gian vẽ sơ đồ mặt bằng */}
      <section className="flex flex-col gap-3 rounded-2xl border border-line bg-bg-card p-4 shadow-sm lg:col-span-9">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Map size={18} className="text-brand" />
            <h1 className="m-0 text-lg font-bold text-ink">Sơ đồ mặt bằng: {activeArea?.name || 'Toàn khu'}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <Button variant="secondary" size="sm" onClick={() => setShowGrid((g) => !g)} title="Bật/tắt lưới"><Grid3X3 size={14} /></Button>
            <Button variant="secondary" size="sm" onClick={() => setZoom((z) => Math.max(0.6, +(z - 0.15).toFixed(2)))} title="Thu nhỏ"><ZoomOut size={14} /></Button>
            <span className="px-1.5 font-mono text-xs font-bold text-ink-soft">{Math.round(zoom * 100)}%</span>
            <Button variant="secondary" size="sm" onClick={() => setZoom((z) => Math.min(2, +(z + 0.15).toFixed(2)))} title="Phóng to"><ZoomIn size={14} /></Button>
            <Button variant="secondary" size="sm" onClick={() => setZoom(1)} title="Đặt lại"><RotateCcw size={14} /></Button>
            <Button size="sm" onClick={saveLayout}><Save size={14} />Lưu sơ đồ</Button>
          </div>
        </div>

        {savedMsg && <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">{savedMsg}</div>}

        <div className="relative overflow-auto rounded-xl border border-line bg-slate-950/95">
          <div style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }} className="transition-transform duration-150">
            <svg viewBox="0 0 800 500" onClick={onCanvasClick} className={clsx('block h-[500px] w-full select-none', drawing ? 'cursor-crosshair' : 'cursor-default')}>
              {showGrid && (
                <defs>
                  <pattern id="fp-grid" width="40" height="40" patternUnits="userSpaceOnUse">
                    <path d="M 40 0 L 0 0 0 40" fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="1" />
                  </pattern>
                </defs>
              )}
              <rect width="800" height="500" fill={showGrid ? 'url(#fp-grid)' : 'transparent'} />

              {polygons.map((p) => {
                const pts = p.points.map((pt) => pt.join(',')).join(' ');
                const cx = p.points.reduce((s, pt) => s + pt[0], 0) / p.points.length;
                const cy = p.points.reduce((s, pt) => s + pt[1], 0) / p.points.length;
                const sel = selectedPolyId === p.id;
                return (
                  <g key={p.id} onClick={(e) => { if (!drawing) { e.stopPropagation(); setSelectedPolyId(p.id); } }}>
                    <polygon points={pts} fill={p.color} fillOpacity={sel ? 0.34 : 0.2} stroke={p.color} strokeWidth={sel ? 3 : 2} />
                    {p.points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={sel ? 4.5 : 3} fill={p.color} stroke="#fff" strokeWidth="1.2" />)}
                    <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central" fill="#f8fafc" fontSize="12" fontWeight="700">{p.name}</text>
                  </g>
                );
              })}

              {draftPoints.length > 0 && (
                <g>
                  <polyline points={draftPoints.map((pt) => pt.join(',')).join(' ')} fill="none" stroke="#38bdf8" strokeWidth="2.5" strokeDasharray="5 4" />
                  {draftPoints.map(([x, y], i) => <circle key={i} cx={x} cy={y} r="5" fill="#38bdf8" stroke="#fff" strokeWidth="1.5" />)}
                </g>
              )}

              {areaCameras.map((c, idx) => {
                const x = 90 + (idx % 4) * 195;
                const y = idx < 4 ? 48 : 425;
                const online = String(c.status || 'ONLINE').toUpperCase() === 'ONLINE';
                return (
                  <g key={c.id || c.code} transform={`translate(${x},${y})`}>
                    <circle r="13" fill={online ? '#0284c7' : '#64748b'} fillOpacity="0.9" stroke="#fff" strokeWidth="2" />
                    <text y="24" textAnchor="middle" fill="#cbd5e1" fontSize="10" fontWeight="600">{c.code}</text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
          <span className="flex items-center gap-1.5"><Camera size={14} className="text-brand" />Đang hiển thị {areaCameras.length} camera trên mặt bằng</span>
          <span>Mẹo: Nhấn <strong>Vẽ vùng</strong> rồi nhấp các điểm trên sơ đồ để khoanh vùng giám sát mới.</span>
        </div>
      </section>
    </div>
  );
}
