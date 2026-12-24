// /org/floorplan — Sơ đồ mặt bằng (bản gốc: FloorplanDrawingPage, chế độ "gis" = GisMapDrawer).
// Cột trái: tab Ranh giới / Camera / IoT, chọn Địa điểm – Khu vực – Phân khu, thẻ ranh giới Tổ chức / Site / Khu vực, danh sách Phân khu.
// Cột phải: "Bản đồ số GIS & Quản lý ranh giới GPS" — ô tọa độ, chip lớp, nút chấm Camera/IoT, bản đồ vệ tinh MapLibre.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle, Camera, Check, CheckCircle2, Crosshair, Eye, Info, Layers, Map, MapPin, Pen, Radio, RotateCcw, Sliders, Tag, Trash2, X,
} from 'lucide-react';
import { api, listOf, unwrap, useApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useSnackbar } from '@/components/ui/Snackbar';
import { ConfirmDialog } from '@/features/org/hierarchyUi';
import CameraLiveViewModal from '@/features/devices/components/CameraLiveViewModal';
import { GisMap } from './GisMap';
import { DeviceList } from './DeviceList';
import { DashboardConfigModal } from './DashboardConfigModal';
import { fmtLatLng, gpsPolygon, parseLatLng, pointInPolygon, siteCenter, zoneColor } from './gisUtils';

const DRAW_COLOR = { DRAW_ORG_POLYGON: '#10b981', DRAW_SITE_POLYGON: '#f59e0b', DRAW_AREA_POLYGON: '#8b5cf6', DRAW_ZONE_POLYGON: '#06b6d4' };
const KIND_ENDPOINT = { org: 'organizations', site: 'sites', area: 'areas', zone: 'zones' };
const KIND_LABEL = { org: 'Tổ chức', site: 'Site', area: 'Khu vực', zone: 'Phân khu' };
const SAVE_MSG = {
  org: 'Đã lưu ranh giới Tổ chức thành công!',
  site: 'Đã lưu ranh giới GPS Cơ sở thành công!',
  area: 'Đã lưu ranh giới GPS Khu vực thành công!',
  zone: 'Đã lưu ranh giới GPS Phân khu thành công!',
};

const SELECT = 'w-full px-3 py-1.5 bg-ioc-panel2 border border-ioc-border rounded-[8px] text-xs font-semibold text-ioc-text focus:outline-none focus:border-ioc-accent cursor-pointer';
const LABEL = 'text-[10px] font-bold text-ioc-muted uppercase tracking-wider';
const LINK = 'text-[10px] text-ioc-accent hover:underline font-semibold cursor-pointer';
const CARD = 'p-2.5 rounded-[10px] bg-ioc-panel2 border border-ioc-border flex flex-col gap-1.5';
const DEL_BTN = 'p-1 rounded-[8px] text-xs font-bold bg-ioc-panel hover:bg-ioc-danger-bg text-ioc-danger border border-ioc-danger/30 dark:border-ioc-border transition-all shrink-0 cursor-pointer';
const BAR_BTN = 'px-2.5 py-1 bg-ioc-panel hover:bg-ioc-border text-ioc-text border border-ioc-border rounded-[8px] text-xs font-bold flex items-center gap-1 transition-all cursor-pointer';

const numOrNull = (v) => (v == null || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

export default function FloorplanPage() {
  const { organizationId } = useAuth();
  const orgId = organizationId ?? 112;
  const qc = useQueryClient();
  const [toast, toastNode] = useSnackbar();

  const treeQ = useApi('/user-management/hierarchy/tree', { organization_id: orgId });
  const camsQ = useApi('/cameras', { organization_id: orgId, limit: 500 });
  const iotQ = useApi('/devices', { device_type: 'IOT_SENSOR', limit: 500 });

  // ── Ghi đè cục bộ sau khi lưu (đa giác, tâm, vị trí thiết bị) ──
  const [polyOv, setPolyOv] = useState({});   // `${kind}:${id}` → pts
  const [centerOv, setCenterOv] = useState({}); // `site:${id}` → [lng,lat]
  const [posOv, setPosOv] = useState({});     // `${kind}:${id}` → [lng,lat] | null
  const withPoly = useCallback((kind, node) => {
    const k = `${kind}:${node.id}`;
    return { ...node, pts: k in polyOv ? polyOv[k] : gpsPolygon(node) };
  }, [polyOv]);

  // ── Cây tổ chức → Tổ chức / Site / Khu vực / Phân khu ──
  const { org, sites, areas, zones } = useMemo(() => {
    const raw = unwrap(treeQ.data);
    const orgs = Array.isArray(raw) ? raw : listOf(treeQ.data);
    const o = orgs.find((x) => String(x.organization_id ?? x.id) === String(orgId)) ?? orgs[0];
    if (!o) return { org: null, sites: [], areas: [], zones: [] };
    const S = (o.sites ?? []).map((s) => ({ ...s, id: s.site_id ?? s.id, organization_id: o.organization_id }));
    const A = S.flatMap((s) => (s.areas ?? []).map((a) => ({ ...a, id: a.area_id ?? a.id, site_id: s.id })));
    const Z = A.flatMap((a) => (a.zones ?? []).map((z) => ({ ...z, id: z.zone_id ?? z.id, area_id: a.id, site_id: a.site_id })));
    return {
      org: withPoly('org', { ...o, id: o.organization_id ?? o.id }),
      sites: S.map((s) => withPoly('site', s)),
      areas: A.map((a) => withPoly('area', a)),
      zones: Z.map((z) => withPoly('zone', z)),
    };
  }, [treeQ.data, orgId, withPoly]);

  const allowOrgMap = !!(org?.meta?.allow_org_map);
  const canManage = true;

  // ── Lựa chọn ──
  const [tab, setTab] = useState('HIERARCHY');
  const [siteId, setSiteId] = useState('');
  const [areaId, setAreaId] = useState('');
  const [zoneId, setZoneId] = useState('');
  const siteInit = useRef(false);
  useEffect(() => {
    if (siteInit.current || !sites.length) return;
    siteInit.current = true;
    const def = sites.find((s) => s.is_default || s.meta?.is_default) ?? sites[0];
    setSiteId(String(def.id));
  }, [sites]);

  const site = sites.find((s) => String(s.id) === String(siteId)) ?? null;
  const area = areas.find((a) => String(a.id) === String(areaId)) ?? null;
  const siteAreas = useMemo(() => (siteId ? areas.filter((a) => String(a.site_id) === String(siteId)) : areas), [areas, siteId]);
  const listZones = useMemo(() => {
    if (areaId) return zones.filter((z) => String(z.area_id) === String(areaId));
    if (siteId) return zones.filter((z) => String(z.site_id) === String(siteId));
    return zones;
  }, [zones, areaId, siteId]);
  const centerOf = useCallback((s) => (s ? centerOv[`site:${s.id}`] ?? siteCenter(s) : null), [centerOv]);

  // ── Camera / IoT ──
  const enrich = useCallback((d, kind) => {
    const k = `${kind}:${d.id}`;
    let lat = numOrNull(d.latitude ?? d.lat ?? d.gps_lat ?? d.meta?.latitude);
    let lng = numOrNull(d.longitude ?? d.lng ?? d.gps_lng ?? d.meta?.longitude);
    if (k in posOv) { lng = posOv[k]?.[0] ?? null; lat = posOv[k]?.[1] ?? null; }
    const isPinned = lat != null && lng != null && (lat !== 0 || lng !== 0);
    const status = String(d.status || 'ONLINE').toUpperCase();
    let zone = d.zone_id != null ? zones.find((z) => String(z.id) === String(d.zone_id)) : null;
    if (!zone && isPinned) zone = zones.find((z) => z.pts.length >= 3 && pointInPolygon([lng, lat], z.pts)) ?? null;
    const aId = zone?.area_id ?? d.area_id;
    const ar = aId != null ? areas.find((a) => String(a.id) === String(aId)) : null;
    const sId = ar?.site_id ?? zone?.site_id ?? d.site_id;
    const st = sId != null ? sites.find((s) => String(s.id) === String(sId)) : null;
    return {
      ...d, id: String(d.id), name: d.name || d.device_name || d.code || d.device_code, code: d.code || d.device_code,
      isPinned, lat: isPinned ? lat : null, lng: isPinned ? lng : null,
      isOnline: status === 'ONLINE', isDegraded: status === 'DEGRADED',
      zone_id: zone ? String(zone.id) : d.zone_id != null ? String(d.zone_id) : null, zone_name: zone?.name ?? null,
      area_id: ar ? String(ar.id) : aId != null ? String(aId) : null, area_name: ar?.name ?? null,
      site_id: st ? String(st.id) : sId != null ? String(sId) : null, site_name: st?.name ?? null,
    };
  }, [zones, areas, sites, posOv]);

  const allCams = useMemo(() => listOf(camsQ.data).filter((c) => c.organization_id == null || String(c.organization_id) === String(orgId)).map((c) => enrich(c, 'cam')), [camsQ.data, orgId, enrich]);
  const allIots = useMemo(() => listOf(iotQ.data).filter((c) => c.organization_id == null || String(c.organization_id) === String(orgId)).map((c) => enrich(c, 'iot')), [iotQ.data, orgId, enrich]);
  const scoped = useCallback((d) => {
    if (siteId && d.site_id && String(d.site_id) !== String(siteId)) return false;
    if (areaId && d.area_id && String(d.area_id) !== String(areaId)) return false;
    if (zoneId && String(d.zone_id) !== String(zoneId)) return false;
    return true;
  }, [siteId, areaId, zoneId]);
  const cams = useMemo(() => allCams.filter(scoped), [allCams, scoped]);
  const iots = useMemo(() => allIots.filter(scoped), [allIots, scoped]);

  // ── Chế độ thao tác & bản đồ ──
  const mapRef = useRef(null);
  const [mode, setMode] = useState('VIEW');
  const [drawTarget, setDrawTarget] = useState(null); // { kind, node }
  const [draft, setDraft] = useState([]);
  const [draftClosed, setDraftClosed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [pinTarget, setPinTarget] = useState(null);   // { kind: 'cam'|'iot', dev }
  const [pinCenter, setPinCenter] = useState(null);
  const [coord, setCoord] = useState('');
  const [layers, setLayers] = useState({ orgs: true, sites: true, areas: true, zones: true, cameras: true, iotDevices: true });
  const [basemap, setBasemap] = useState('satellite');
  const [showLabels, setShowLabels] = useState(false);
  const [selCam, setSelCam] = useState('');
  const [selIot, setSelIot] = useState('');
  const [liveCam, setLiveCam] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [configOpen, setConfigOpen] = useState(false);

  // Ô tọa độ hiển thị tâm Địa điểm đang chọn
  useEffect(() => {
    if (mode === 'PIN_ORG_CENTER') return;
    setCoord(site ? fmtLatLng(centerOf(site)) : '');
  }, [siteId]); // eslint-disable-line react-hooks/exhaustive-deps

  const fit = (pts, opts) => mapRef.current?.fitPoints(pts, opts);
  const resetMode = () => { setMode('VIEW'); setDraft([]); setDraftClosed(false); setDrawTarget(null); setPinTarget(null); setPinCenter(null); };

  const fitAll = () => {
    const pts = [...(allowOrgMap ? org?.pts ?? [] : []), ...sites.flatMap((s) => s.pts), ...areas.flatMap((a) => a.pts), ...zones.flatMap((z) => z.pts)];
    if (pts.length) fit(pts, { padding: 50, maxZoom: 16.5 });
  };
  const flySite = (s) => {
    const c = centerOf(s);
    if (s?.pts.length >= 3) fit([...s.pts, ...(c ? [c] : [])], { padding: 50, maxZoom: 16.5 });
    else if (c) mapRef.current?.flyTo(c, 15.2);
  };

  // ── Vẽ ranh giới ──
  const startDraw = (kind, node) => {
    if (!node) return;
    setTab('HIERARCHY');
    setMode(`DRAW_${kind === 'org' ? 'ORG' : kind.toUpperCase()}_POLYGON`);
    setDrawTarget({ kind, node });
    setDraft(node.pts?.length >= 3 ? node.pts : []);
    setPinTarget(null);
    if (kind === 'area') setAreaId(String(node.id));
    if (kind === 'zone') setZoneId(String(node.id));
    setDraftClosed(node.pts?.length >= 3);
    if (node.pts?.length >= 3) fit(node.pts, { padding: 100, maxZoom: 18 });
    else if (kind !== 'site' && site?.pts.length >= 3) fit(site.pts, { padding: 100, maxZoom: 16.5 });
  };

  const savePolygon = async (kind, node, pts) => {
    const k = `${kind}:${node.id}`;
    const meta = { ...(node.meta ?? {}), gps_polygon: pts, points_gps: pts };
    setPolyOv((p) => ({ ...p, [k]: pts }));
    try { await api.patch(`/user-management/${KIND_ENDPOINT[kind]}/${node.id}`, { meta }); } catch { /* bản mirror: giữ thay đổi cục bộ */ }
    qc.invalidateQueries({ queryKey: ['/user-management/hierarchy/tree'] });
  };

  const finishDraw = async () => {
    if (!drawTarget || draft.length < 3) return;
    const { kind, node } = drawTarget;
    if (kind === 'area' && site?.pts.length >= 3 && draft.some((p) => !pointInPolygon(p, site.pts))) {
      toast(`Ranh giới Khu vực [${node.name}] phải nằm bên trong ranh giới Site [${site.name}]!`, 'error');
      return;
    }
    setSaving(true);
    await savePolygon(kind, node, draft);
    setSaving(false);
    toast(SAVE_MSG[kind], 'success');
    resetMode();
  };

  const askDelete = (kind, node) => setConfirm({
    title: 'Xác nhận xóa ranh giới GPS',
    description: `Bạn có chắc chắn muốn xóa ranh giới GPS của ${node.name}? Sau khi xóa, bạn sẽ phải vẽ lại từ đầu.`,
    confirmLabel: 'Xóa ranh giới GPS',
    onConfirm: async () => { setConfirm(null); await savePolygon(kind, node, []); toast(`Đã xóa ranh giới GPS ${KIND_LABEL[kind]} ${node.name}.`, 'success'); },
  });

  // ── Ghim Camera / IoT ──
  const startPin = (kind, dev) => {
    if (!dev) return;
    setTab(kind === 'cam' ? 'CAMERAS' : 'IOT_DEVICES');
    setMode(kind === 'cam' ? 'PIN_CAMERA' : 'PIN_IOT');
    setPinTarget({ kind, dev });
    setDraft([]); setDrawTarget(null);
  };

  const placeDevice = async ({ kind, dev }, lngLat) => {
    const name = dev.name || dev.code;
    const zone = dev.zone_id ? zones.find((z) => String(z.id) === String(dev.zone_id)) : null;
    const ar = dev.area_id ? areas.find((a) => String(a.id) === String(dev.area_id)) : null;
    const st = dev.site_id ? sites.find((s) => String(s.id) === String(dev.site_id)) : null;
    if (zone) {
      if (zone.pts.length < 3) { toast(`Phân khu [${zone.name}] chưa có ranh giới đa giác! Vui lòng vẽ ranh giới Phân khu trước khi di chuyển camera.`, 'error'); return; }
      if (!pointInPolygon(lngLat, zone.pts)) { toast(`Camera [${name}] thuộc Phân khu [${zone.name}] — Vị trí ghim bắt buộc phải nằm bên trong phạm vi Phân khu này!`, 'error'); return; }
    } else if (ar) {
      if (ar.pts.length < 3) { toast(`Khu vực [${ar.name}] chưa có ranh giới đa giác! Vui lòng vẽ ranh giới Khu vực trước khi di chuyển camera.`, 'error'); return; }
      if (!pointInPolygon(lngLat, ar.pts)) { toast(`Vị trí camera [${name}] bắt buộc phải nằm bên trong Khu vực [${ar.name}]!`, 'error'); return; }
    } else if (st?.pts.length >= 3 && !pointInPolygon(lngLat, st.pts)) {
      toast(`Vị trí camera [${name}] bắt buộc phải nằm bên trong Cơ sở [${st.name}]!`, 'error'); return;
    }
    setPosOv((p) => ({ ...p, [`${kind}:${dev.id}`]: lngLat }));
    const path = kind === 'cam' ? `/cameras/${dev.id}` : `/devices/${dev.id}`;
    try { await api.patch(path, { latitude: lngLat[1], longitude: lngLat[0] }); } catch { /* giữ cục bộ */ }
    toast(kind === 'cam' ? 'Đã lưu vị trí camera.' : 'Đã lưu vị trí thiết bị IoT.', 'success');
    if (kind === 'cam') setSelCam(dev.id); else setSelIot(dev.id);
    resetMode();
  };

  const unpin = (kind, dev) => setConfirm({
    title: kind === 'cam' ? 'Gỡ vị trí GPS camera' : 'Gỡ vị trí GPS thiết bị IoT',
    description: `Bạn có chắc chắn muốn gỡ vị trí GPS của ${dev.name || dev.code} khỏi bản đồ?`,
    confirmLabel: 'Gỡ vị trí',
    onConfirm: async () => {
      setConfirm(null);
      setPosOv((p) => ({ ...p, [`${kind}:${dev.id}`]: null }));
      try { await api.patch(kind === 'cam' ? `/cameras/${dev.id}` : `/devices/${dev.id}`, { latitude: null, longitude: null }); } catch { /* giữ cục bộ */ }
    },
  });

  // ── Tâm Địa điểm ──
  const startPinCenter = () => {
    if (mode === 'PIN_ORG_CENTER') { setMode('VIEW'); setPinCenter(null); return; }
    const s = site ?? sites[0];
    if (!siteId && s) setSiteId(String(s.id));
    const c = centerOf(s);
    setPinCenter(c ?? null);
    setCoord(c ? fmtLatLng(c) : '');
    setDraft([]); setDrawTarget(null); setPinTarget(null);
    setMode('PIN_ORG_CENTER');
    toast(s ? `Nhấp chuột lên bản đồ hoặc nhập tọa độ để đặt tâm cho ${s.name}` : 'Nhấp chuột lên bản đồ hoặc nhập tọa độ để đặt tâm Địa điểm', 'info');
  };
  const saveCenter = async () => {
    const c = pinCenter ?? parseLatLng(coord);
    if (!c || !site) { toast('Tọa độ không hợp lệ! Vui lòng nhập Vĩ độ, Kinh độ (VD: 20.317133, 106.558491)', 'error'); return; }
    setCenterOv((p) => ({ ...p, [`site:${site.id}`]: c }));
    try { await api.patch(`/user-management/sites/${site.id}`, { latitude: c[1], longitude: c[0], meta: { ...(site.meta ?? {}), center: c } }); } catch { /* giữ cục bộ */ }
    toast(`Đã cập nhật tọa độ cho Địa điểm ${site.name} thành công!`, 'success');
    setCoord(fmtLatLng(c));
    setMode('VIEW'); setPinCenter(null);
  };

  // ── Ô tọa độ ──
  const goTo = (text) => {
    const p = parseLatLng(text);
    if (!p) { toast('Tọa độ không hợp lệ! Vui lòng nhập Vĩ độ, Kinh độ (VD: 20.317133, 106.558491)', 'error'); return; }
    if (mode === 'PIN_ORG_CENTER') setPinCenter(p);
    mapRef.current?.flyTo(p, 17);
  };
  const addCoordPoint = () => {
    const p = parseLatLng(coord);
    if (!p) { toast('Tọa độ không hợp lệ! Vui lòng nhập Vĩ độ, Kinh độ (VD: 20.317133, 106.558491)', 'error'); return; }
    setDraft((d) => [...d, p]);
  };
  const pinByCoord = () => {
    const p = parseLatLng(coord);
    if (!p) { toast('Tọa độ không hợp lệ! Vui lòng nhập Vĩ độ, Kinh độ (VD: 20.317133, 106.558491)', 'error'); return; }
    if (pinTarget) placeDevice(pinTarget, p);
  };

  const onMapClick = (lngLat) => {
    if (mode.startsWith('DRAW_')) setDraft((d) => [...d, lngLat]);
    else if ((mode === 'PIN_CAMERA' || mode === 'PIN_IOT') && pinTarget) placeDevice(pinTarget, lngLat);
    else if (mode === 'PIN_ORG_CENTER') { setPinCenter(lngLat); setCoord(fmtLatLng(lngLat)); }
  };

  // ── Chọn Địa điểm / Khu vực / Phân khu ──
  const onSiteChange = (v) => {
    setZoneId(''); setSelCam(''); setSelIot(''); setAreaId('');
    setSiteId(v);
    if (v) {
      const s = sites.find((x) => String(x.id) === String(v));
      if (mode === 'PIN_ORG_CENTER') { const c = centerOf(s); setPinCenter(c); if (c) mapRef.current?.flyTo(c, 16); }
      else flySite(s);
    } else fitAll();
  };
  const onAreaChange = (v) => {
    setAreaId(v);
    if (v) {
      const a = areas.find((x) => String(x.id) === String(v));
      if (a?.site_id && String(a.site_id) !== String(siteId)) setSiteId(String(a.site_id));
      if (a?.pts.length >= 3) fit(a.pts, { padding: 50, maxZoom: 17 });
      else { const c = centerOf(sites.find((s) => String(s.id) === String(a?.site_id ?? siteId))); if (c) mapRef.current?.flyTo(c, 15.5); }
    } else if (site) { const c = centerOf(site); if (c) mapRef.current?.flyTo(c, 15.2); } else fitAll();
    setZoneId(''); setSelCam(''); setDraft([]); setMode('VIEW'); setDrawTarget(null);
  };
  const selectZone = (z) => {
    const id = typeof z === 'object' ? String(z.id) : String(z);
    setZoneId(id);
    const zn = zones.find((x) => String(x.id) === id);
    if (zn?.pts.length >= 3) fit(zn.pts, { padding: 60, maxZoom: 18 });
  };

  const selectCam = (d) => { setSelCam(d.id); if (d.isPinned) mapRef.current?.flyTo([d.lng, d.lat], 19); };
  const selectIot = (d) => { setSelIot(d.id); if (d.isPinned) mapRef.current?.flyTo([d.lng, d.lat], 19); };

  // ── Dữ liệu vẽ bản đồ ──
  const drawingId = (kind) => (drawTarget?.kind === kind ? String(drawTarget.node.id) : null);
  const mapOrg = useMemo(() => (allowOrgMap && layers.orgs && org && mode !== 'DRAW_ORG_POLYGON' && org.pts.length >= 3 ? { id: org.id, name: org.name, pts: org.pts } : null), [allowOrgMap, layers.orgs, org, mode]);
  const mapSites = useMemo(() => (!layers.sites ? [] : (siteId ? sites.filter((s) => String(s.id) === String(siteId)) : sites)
    .filter((s) => String(s.id) !== drawingId('site'))
    .map((s) => ({ id: s.id, name: s.name, pts: s.pts, noLabel: String(s.id) === String(siteId) }))), [layers.sites, sites, siteId, drawTarget]); // eslint-disable-line react-hooks/exhaustive-deps
  const mapAreas = useMemo(() => (!layers.areas ? [] : siteAreas.filter((a) => String(a.id) !== drawingId('area'))
    .map((a) => ({ id: a.id, name: a.name, pts: a.pts, selected: String(a.id) === String(areaId) }))), [layers.areas, siteAreas, areaId, drawTarget]); // eslint-disable-line react-hooks/exhaustive-deps
  const mapZones = useMemo(() => (!layers.zones ? [] : listZones.map((z, i) => ({ z, i })).filter(({ z }) => String(z.id) !== drawingId('zone'))
    .map(({ z, i }) => ({ id: z.id, name: z.name, pts: z.pts, color: zoneColor(z, i), selected: String(z.id) === String(zoneId) }))), [layers.zones, listZones, zoneId, drawTarget]); // eslint-disable-line react-hooks/exhaustive-deps
  const mapDraft = useMemo(() => (mode.startsWith('DRAW_') ? { pts: draft, color: DRAW_COLOR[mode], closed: draftClosed && draft.length >= 3 } : null), [mode, draft, draftClosed]);
  const markerSite = site ?? null;
  const markerCenter = pinCenter ?? centerOf(markerSite);
  const siteMarker = markerCenter ? { center: markerCenter, name: markerSite?.name || org?.name || 'Tổ chức', draggable: mode === 'VIEW' || mode === 'PIN_ORG_CENTER' } : null;
  const mapCams = useMemo(() => (layers.cameras ? allCams.filter((c) => c.isPinned).map((c) => ({ ...c, selected: String(c.id) === String(selCam) })) : []), [layers.cameras, allCams, selCam]);
  const mapIots = useMemo(() => (layers.iotDevices ? allIots.filter((c) => c.isPinned).map((c) => ({ ...c, selected: String(c.id) === String(selIot) })) : []), [layers.iotDevices, allIots, selIot]);

  const initialPoints = useMemo(() => {
    const s = sites.find((x) => x.is_default || x.meta?.is_default) ?? sites[0];
    if (!s) return [];
    const ar = areas.filter((a) => String(a.site_id) === String(s.id));
    const c = siteCenter(s);
    return [...s.pts, ...ar.flatMap((a) => a.pts), ...(c ? [c] : [])];
  }, [sites, areas]);

  if (treeQ.isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center p-12 text-ioc-muted">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-ioc-accent mr-3" />
        <span>Đang tải cây cấu trúc...</span>
      </div>
    );
  }

  const orgPts = org?.pts ?? [];
  const sitePts = site?.pts ?? [];
  const areaPts = area?.pts ?? [];
  const pinnedCams = cams.filter((c) => c.isPinned).length;
  const pinnedIots = iots.filter((c) => c.isPinned).length;
  const isDraw = mode.startsWith('DRAW_');

  return (
    <div className="w-full flex flex-col min-h-0 overflow-hidden text-ioc-text text-[1rem] leading-[1.6] h-[calc(100dvh-3.5rem-1rem)] sm:h-[calc(100dvh-4rem-1rem)] md:h-[calc(100dvh-4rem-2rem)]">
      <div data-testid="gis-map-drawer" className="flex flex-col lg:flex-row gap-3 w-full h-full min-h-0 text-ioc-text overflow-hidden">
        {/* ═════ Cột trái ═════ */}
        <div className="w-full lg:w-[340px] bg-ioc-panel border border-ioc-border rounded-[14px] p-3 flex flex-col gap-2.5 flex-shrink-0 shadow-md h-full min-h-0 overflow-hidden">
          <div className="flex items-center p-1 bg-ioc-panel2 rounded-[10px] border border-ioc-border shrink-0 gap-1">
            {[
              ['HIERARCHY', Layers, 'Ranh giới', 'Ranh giới phân cấp & phân vùng'],
              ['CAMERAS', Camera, `Camera (${cams.length})`, `Ghim Camera (${cams.length})`],
              ['IOT_DEVICES', Radio, `IoT (${iots.length})`, `Thiết bị IoT (${iots.length})`],
            ].map(([id, Icon, label, title]) => (
              <button key={id} type="button" title={title}
                onClick={() => {
                  setTab(id);
                  if (id === 'HIERARCHY' && (mode === 'PIN_CAMERA' || mode === 'PIN_IOT')) resetMode();
                  if (id !== 'HIERARCHY' && (isDraw || (id === 'CAMERAS' ? mode === 'PIN_IOT' : mode === 'PIN_CAMERA'))) resetMode();
                }}
                className={clsx('flex-1 min-w-0 flex items-center justify-center gap-1 py-1.5 px-1 rounded-[8px] text-[11px] font-bold transition-all cursor-pointer',
                  tab === id ? 'bg-ioc-accent text-ioc-accent-ink font-bold shadow-xs' : 'text-ioc-muted hover:text-ioc-text')}>
                <Icon size={13} className="shrink-0" /><span className="truncate">{label}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-2 pb-2 border-b border-ioc-border">
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-1.5">
                <label className={LABEL}>Địa điểm</label>
                <div className="flex items-center gap-2">
                  {siteId && <button type="button" className={LINK} onClick={() => { onSiteChange(''); }}>Xem tất cả</button>}
                  {(site || org) && (
                    <button data-testid="site-pin-coord-btn" type="button" onClick={startPinCenter}
                      title={site ? `Đặt tọa độ trung tâm cho Địa điểm: ${site.name}` : 'Đặt tọa độ trung tâm cho Địa điểm'}
                      className={clsx('px-2 py-0.5 rounded-[6px] text-[10px] font-bold flex items-center gap-1 transition-all cursor-pointer shadow-2xs',
                        mode === 'PIN_ORG_CENTER' ? 'bg-ioc-warn text-white font-extrabold shadow-xs animate-pulse' : 'bg-ioc-accent hover:opacity-90 text-ioc-accent-ink font-bold')}>
                      <MapPin size={10} /><span>{mode === 'PIN_ORG_CENTER' ? 'Hủy' : 'Tọa độ'}</span>
                    </button>
                  )}
                </div>
              </div>
              <select data-testid="gis-site-select" className={SELECT} value={siteId} onChange={(e) => onSiteChange(e.target.value)}>
                <option value="">Tất cả Cơ sở (Toàn bộ)</option>
                {sites.map((s) => <option key={s.id} value={String(s.id)}>{s.name}</option>)}
              </select>
              {mode === 'PIN_ORG_CENTER' && (
                <div data-testid="org-coord-inline-form" className="flex items-center gap-1.5 pt-1">
                  <input data-testid="org-coord-input" type="text" value={coord} placeholder="20.317133, 106.558491"
                    onChange={(e) => { setCoord(e.target.value); const p = parseLatLng(e.target.value); if (p) setPinCenter(p); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') goTo(coord); }}
                    className="flex-1 min-w-0 px-2 py-1 bg-ioc-panel2 border border-ioc-border rounded-[8px] text-xs tabular-nums text-ioc-text focus:outline-none focus:border-ioc-accent" />
                  <button type="button" onClick={() => goTo(coord)} className="px-2 py-1 bg-ioc-panel2 hover:bg-ioc-border text-ioc-text border border-ioc-border rounded-[8px] text-[11px] font-bold shrink-0 cursor-pointer">Đi tới</button>
                  <button type="button" onClick={saveCenter} className="px-2.5 py-1 bg-ioc-accent hover:opacity-90 text-ioc-accent-ink rounded-[8px] text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer">
                    <Check size={11} /><span>Lưu</span>
                  </button>
                </div>
              )}
            </div>
            <div className="flex flex-col gap-1" data-testid="floorplan-gis-area-selector">
              <div className="flex items-center justify-between">
                <label className={LABEL}>Khu vực (Area)</label>
                {areaId && <button type="button" className={LINK} onClick={() => onAreaChange('')}>Xem tất cả</button>}
              </div>
              <select className={SELECT} value={areaId} onChange={(e) => onAreaChange(e.target.value)}>
                <option value="">Tất cả Khu vực</option>
                {siteAreas.map((a) => <option key={a.id} value={String(a.id)}>{a.name}</option>)}
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <label className={LABEL}>Phân khu</label>
                {zoneId && <button type="button" className={LINK} onClick={() => setZoneId('')}>Xem tất cả</button>}
              </div>
              <select className={SELECT} value={zoneId} onChange={(e) => (e.target.value ? selectZone(e.target.value) : setZoneId(''))}>
                <option value="">Tất cả Phân khu</option>
                {listZones.map((z) => <option key={z.id} value={String(z.id)}>{z.name}</option>)}
              </select>
            </div>
          </div>

          {tab === 'HIERARCHY' && (
            <div className="flex-1 flex flex-col min-h-0 gap-3">
              {allowOrgMap && org && (
                <div data-testid="org-gis-boundary-card" className={CARD}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider">Ranh giới tổ chức</span>
                    <span className={clsx('text-[10px] font-bold px-2 py-0.5 rounded-full', orgPts.length >= 3 ? 'bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40' : 'bg-ioc-panel text-ioc-muted')}>
                      {orgPts.length >= 3 ? `${orgPts.length} điểm` : 'Chưa vẽ'}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-ioc-text truncate">{org.name}</p>
                  <div className="flex items-center gap-1.5">
                    {orgPts.length >= 3 && (
                      <button type="button" onClick={() => fit(orgPts)} className="py-1 px-2 rounded-[8px] text-xs font-bold flex items-center justify-center gap-1 bg-emerald-500/15 hover:opacity-80 text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 transition-all cursor-pointer">
                        <Eye size={13} /><span>Xem</span>
                      </button>
                    )}
                    {canManage && (
                      <button data-testid="draw-org-gis-btn" type="button" onClick={() => startDraw('org', org)}
                        className="flex-1 py-1 px-2 rounded-[8px] text-xs font-bold flex items-center justify-center gap-1.5 bg-ioc-panel hover:bg-ioc-border text-emerald-600 dark:text-emerald-400 border border-emerald-500/30 dark:border-ioc-border shadow-xs cursor-pointer">
                        <Map size={13} /><span>{orgPts.length >= 3 ? 'Sửa ranh giới tổ chức' : 'Vẽ ranh giới tổ chức'}</span>
                      </button>
                    )}
                    {orgPts.length >= 3 && canManage && (
                      <button type="button" onClick={() => askDelete('org', org)} title="Xóa ranh giới Tổ chức" className={DEL_BTN}><Trash2 size={13} /></button>
                    )}
                  </div>
                </div>
              )}

              {site ? (
                <div className={CARD}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-ioc-accent uppercase tracking-wider">Ranh giới GPS Site</span>
                    <span className={clsx('text-[10px] font-bold px-2 py-0.5 rounded-full', sitePts.length >= 3 ? 'bg-ioc-accent-bg text-ioc-accent border border-ioc-accent/30' : 'bg-ioc-panel text-ioc-muted')}>
                      {sitePts.length >= 3 ? `${sitePts.length} điểm` : 'Chưa vẽ'}
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-ioc-text truncate">{site.name}</p>
                  <div className="flex items-center gap-1.5">
                    {sitePts.length >= 3 && (
                      <button type="button" onClick={() => fit(sitePts)} title="Định vị ranh giới Site trên bản đồ"
                        className="py-1 px-2 rounded-[8px] text-xs font-bold flex items-center justify-center gap-1 bg-ioc-accent-bg hover:opacity-80 text-ioc-accent border border-ioc-accent/30 transition-all cursor-pointer">
                        <Eye size={13} /><span>Xem</span>
                      </button>
                    )}
                    {canManage && (
                      <button type="button" onClick={() => startDraw('site', site)}
                        className="flex-1 py-1 px-2 rounded-[8px] text-xs font-bold flex items-center justify-center gap-1.5 bg-ioc-panel hover:bg-ioc-border text-ioc-accent border border-ioc-accent/30 dark:border-ioc-border shadow-xs cursor-pointer">
                        <Map size={13} /><span>{sitePts.length >= 3 ? 'Sửa ranh giới' : 'Vẽ ranh giới'}</span>
                      </button>
                    )}
                    {sitePts.length >= 3 && canManage && (
                      <button type="button" onClick={() => askDelete('site', site)} title="Xóa ranh giới GPS Site" className={DEL_BTN}><Trash2 size={13} /></button>
                    )}
                  </div>
                </div>
              ) : (
                <div className={CARD}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-ioc-accent uppercase tracking-wider">Ranh giới các Cơ sở ({sites.length})</span>
                  </div>
                  <div className="flex flex-col gap-1 max-h-32 overflow-y-auto pr-1">
                    {sites.map((s) => (
                      <div key={s.id} className="flex items-center justify-between gap-1 p-1 bg-ioc-panel rounded-[8px] border border-ioc-border text-xs">
                        <span className="font-semibold truncate max-w-[140px]">{s.name}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {s.pts.length >= 3 ? (
                            <button type="button" onClick={() => fit(s.pts)} title="Định vị ranh giới Site này"
                              className="px-1.5 py-0.5 rounded bg-ioc-accent text-ioc-accent-ink text-[10px] font-bold flex items-center gap-1 hover:opacity-90 cursor-pointer">
                              <Eye size={10} /> {s.pts.length}đ
                            </button>
                          ) : <span className="text-[10px] text-ioc-muted">Chưa vẽ</span>}
                          {canManage && <button type="button" onClick={() => startDraw('site', s)} title="Sửa ranh giới Site" className="p-1 rounded bg-ioc-panel2 hover:bg-ioc-border text-ioc-accent cursor-pointer"><Pen size={10} /></button>}
                          {s.pts.length >= 3 && canManage && <button type="button" onClick={() => askDelete('site', s)} title="Xóa ranh giới GPS Site" className="p-1 rounded bg-ioc-panel2 hover:bg-ioc-danger-bg text-ioc-danger cursor-pointer"><Trash2 size={10} /></button>}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {area ? (
                <div className={CARD} data-testid="floorplan-gis-area-boundary-card">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">Ranh giới GPS Area</span>
                    <div className="flex items-center gap-1.5">
                      <span className={clsx('text-[10px] font-bold px-2 py-0.5 rounded-full', areaPts.length >= 3 ? 'bg-cyan-500/20 text-cyan-700 dark:text-cyan-300 border border-cyan-500/40' : 'bg-ioc-panel text-ioc-muted')}>
                        {areaPts.length >= 3 ? `${areaPts.length} điểm` : 'Chưa vẽ'}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-1">
                    <p className="text-xs font-semibold text-ioc-text truncate">{area.name}</p>
                    <button type="button" className="text-[10px] text-cyan-500 hover:underline cursor-pointer shrink-0" onClick={() => { setAreaId(''); setZoneId(''); resetMode(); }}>Đổi khu vực</button>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {areaPts.length >= 3 && (
                      <button type="button" onClick={() => fit(areaPts)} title="Định vị ranh giới Khu vực trên bản đồ"
                        className="py-1 px-2 rounded-[8px] text-xs font-bold flex items-center justify-center gap-1 bg-cyan-600/15 hover:bg-cyan-600/25 text-cyan-600 dark:text-cyan-300 border border-cyan-500/30 transition-all cursor-pointer">
                        <Eye size={13} /><span>Xem</span>
                      </button>
                    )}
                    {canManage && (
                      <button type="button" onClick={() => startDraw('area', area)}
                        className={clsx('flex-1 py-1 px-2 rounded-[8px] text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer',
                          mode === 'DRAW_AREA_POLYGON' ? 'bg-cyan-600 text-white shadow-xs' : 'bg-ioc-panel hover:bg-ioc-border text-cyan-700 dark:text-cyan-300 border border-cyan-300/60 dark:border-ioc-border shadow-xs')}>
                        <Map size={13} /><span>{areaPts.length >= 3 ? 'Sửa ranh giới' : 'Vẽ ranh giới'}</span>
                      </button>
                    )}
                    {areaPts.length >= 3 && canManage && (
                      <button type="button" onClick={() => askDelete('area', area)} title="Xóa ranh giới GPS Area" className={DEL_BTN}><Trash2 size={13} /></button>
                    )}
                  </div>
                </div>
              ) : (
                <div className={CARD}>
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold text-cyan-600 dark:text-cyan-400 uppercase tracking-wider">Ranh giới các Khu vực ({siteAreas.length})</span>
                  </div>
                  <div className="flex flex-col gap-1 max-h-32 overflow-y-auto pr-1">
                    {siteAreas.map((a) => (
                      <div key={a.id} className="flex items-center justify-between gap-1 p-1 bg-ioc-panel rounded-[8px] border border-ioc-border text-xs">
                        <span className="font-semibold truncate max-w-[140px]">{a.name}</span>
                        <div className="flex items-center gap-1 shrink-0">
                          {a.pts.length >= 3 ? (
                            <button type="button" onClick={() => fit(a.pts)} title="Định vị ranh giới Khu vực này"
                              className="px-1.5 py-0.5 rounded bg-cyan-600 text-white text-[10px] font-bold flex items-center gap-1 hover:bg-cyan-500 cursor-pointer">
                              <Eye size={10} /> {a.pts.length}đ
                            </button>
                          ) : <span className="text-[10px] text-ioc-muted">Chưa vẽ</span>}
                          {canManage && (
                            <button type="button" onClick={() => startDraw('area', a)} title="Sửa ranh giới Khu vực"
                              className="px-2 py-0.5 rounded bg-cyan-600/15 hover:bg-cyan-600/25 text-cyan-600 dark:text-cyan-300 border border-cyan-500/30 text-[11px] font-bold flex items-center gap-1 cursor-pointer">
                              <Pen size={11} /><span>{a.pts.length >= 3 ? 'Sửa' : 'Vẽ'}</span>
                            </button>
                          )}
                          {a.pts.length >= 3 && canManage && (
                            <button type="button" onClick={() => askDelete('area', a)} title="Xóa ranh giới GPS Area" className="p-1 rounded bg-ioc-panel2 hover:bg-ioc-danger-bg text-ioc-danger cursor-pointer"><Trash2 size={10} /></button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex-1 flex flex-col min-h-0 gap-2">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-ioc-muted uppercase tracking-wider flex items-center gap-1.5">
                    <Layers size={13} className="text-ioc-accent" /><span>Phân khu ({listZones.length})</span>
                  </h4>
                  {mode !== 'VIEW' && canManage && (
                    <button type="button" className="text-[11px] font-bold text-ioc-muted hover:text-ioc-text flex items-center gap-1 cursor-pointer" onClick={() => { resetMode(); setZoneId(''); }}>
                      <X size={12} /> Hủy vẽ
                    </button>
                  )}
                </div>
                <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-1">
                  {listZones.length === 0 ? (
                    <div className="p-4 text-center text-xs text-ioc-muted bg-ioc-panel2/60 rounded-[10px] border border-ioc-border">Chưa có phân khu nào trong khu vực này.</div>
                  ) : listZones.map((z, i) => {
                    const color = zoneColor(z, i);
                    const drawn = z.pts.length >= 3;
                    const sel = String(z.id) === String(zoneId);
                    const zc = allCams.filter((c) => String(c.zone_id) === String(z.id));
                    const zi = allIots.filter((c) => String(c.zone_id) === String(z.id));
                    return (
                      <div key={z.id} onClick={() => selectZone(z)}
                        className={clsx('p-2.5 rounded-[10px] border transition-all flex flex-col gap-1.5 cursor-pointer', sel ? 'bg-ioc-accent-bg border-ioc-accent shadow-md ring-1 ring-ioc-accent' : 'bg-ioc-panel2 hover:bg-ioc-border/50 border-ioc-border')}>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="w-3 h-3 rounded-full shrink-0 shadow-xs" style={{ backgroundColor: color }} />
                            <span className="text-xs font-bold text-ioc-text truncate">{z.name}</span>
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            <span className="text-[10px] font-semibold text-ioc-accent bg-ioc-accent-bg px-1.5 py-0.5 rounded-full border border-ioc-accent/30" title={`${zc.length} Camera`}>{zc.length} cam</span>
                            <span className="text-[10px] font-semibold text-ioc-ok bg-ioc-ok-bg px-1.5 py-0.5 rounded-full border border-ioc-ok/30" title={`${zi.length} Thiết bị IoT`}>{zi.length} IoT</span>
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className={clsx('font-semibold flex items-center gap-1', drawn ? 'text-ioc-ok' : 'text-ioc-dim')}>
                            {drawn ? <><CheckCircle2 size={12} /> Đã vẽ ({z.pts.length}đ)</> : <><AlertCircle size={12} /> Chưa vẽ</>}
                          </span>
                          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                            {drawn && (
                              <button type="button" onClick={() => selectZone(z)} title="Định vị ranh giới Phân khu này trên bản đồ"
                                className="p-1 rounded-[6px] text-xs font-bold bg-ioc-accent-bg hover:opacity-80 text-ioc-accent border border-ioc-accent/30 transition-all flex items-center gap-1 cursor-pointer">
                                <Eye size={12} /><span>Xem</span>
                              </button>
                            )}
                            {canManage && (
                              <button type="button" onClick={() => startDraw('zone', z)} title="Vẽ hoặc sửa ranh giới GPS phân khu"
                                className={clsx('p-1 rounded-[6px] text-xs font-bold transition-all flex items-center gap-1 cursor-pointer',
                                  sel && mode === 'DRAW_ZONE_POLYGON' ? 'bg-ioc-accent text-ioc-accent-ink font-bold' : 'bg-ioc-panel hover:bg-ioc-border text-ioc-accent border border-ioc-accent/30 dark:border-ioc-border shadow-xs')}>
                                <Pen size={12} /><span>{drawn ? 'Sửa' : 'Vẽ'}</span>
                              </button>
                            )}
                            {drawn && canManage && (
                              <button type="button" onClick={() => askDelete('zone', z)} title="Xóa ranh giới GPS phân khu"
                                className="p-1 rounded-[6px] text-xs font-bold bg-ioc-panel hover:bg-ioc-danger-bg text-ioc-danger border border-ioc-danger/30 dark:border-ioc-border transition-all cursor-pointer"><Trash2 size={12} /></button>
                            )}
                          </div>
                        </div>
                        {sel && (
                          <div className="mt-1 pt-2 border-t border-ioc-border/60 flex flex-col gap-2 bg-ioc-panel/80 p-2 rounded-[8px] cursor-default" onClick={(e) => e.stopPropagation()}>
                            {zc.length > 0 && (
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center justify-between text-[11px] font-bold text-ioc-accent">
                                  <span className="flex items-center gap-1"><Camera size={12} /><span>Camera ({zc.length})</span></span>
                                  <button type="button" className="text-[10px] text-ioc-muted hover:text-ioc-accent underline cursor-pointer" onClick={() => setTab('CAMERAS')}>Xem tất cả</button>
                                </div>
                                <div className="flex flex-col gap-1 max-h-32 overflow-y-auto pr-0.5">
                                  {zc.map((c) => (
                                    <div key={c.id} onClick={() => selectCam(c)} className="flex items-center justify-between gap-1.5 p-1 rounded-[6px] bg-ioc-panel2/80 hover:bg-ioc-border/60 text-[11px] transition-colors cursor-pointer">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <span className={clsx('w-2 h-2 rounded-full shrink-0', c.isOnline ? 'bg-emerald-400' : 'bg-rose-500')} />
                                        <span className="font-semibold truncate text-ioc-text" title={c.name || c.code}>{c.name || c.code}</span>
                                      </div>
                                      <div className="flex items-center gap-1 shrink-0">
                                        <button type="button" title="Xem trực tiếp" onClick={(e) => { e.stopPropagation(); setLiveCam(c); }} className="p-0.5 hover:text-ioc-accent text-ioc-muted transition-colors cursor-pointer"><Eye size={12} /></button>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                            {zi.length > 0 && (
                              <div className="flex flex-col gap-1">
                                <div className="flex items-center justify-between text-[11px] font-bold text-emerald-500">
                                  <span className="flex items-center gap-1"><Radio size={12} /><span>IoT ({zi.length})</span></span>
                                  <button type="button" className="text-[10px] text-ioc-muted hover:text-emerald-500 underline cursor-pointer" onClick={() => setTab('IOT_DEVICES')}>Xem tất cả</button>
                                </div>
                                <div className="flex flex-col gap-1 max-h-32 overflow-y-auto pr-0.5">
                                  {zi.map((c) => (
                                    <div key={c.id} onClick={() => selectIot(c)} className="flex items-center justify-between gap-1.5 p-1 rounded-[6px] bg-ioc-panel2/80 hover:bg-ioc-border/60 text-[11px] transition-colors cursor-pointer">
                                      <div className="flex items-center gap-1.5 min-w-0">
                                        <span className={clsx('w-2 h-2 rounded-full shrink-0', c.isOnline ? 'bg-emerald-400' : 'bg-rose-500')} />
                                        <span className="font-semibold truncate text-ioc-text" title={c.name || c.code}>{c.name || c.code}</span>
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                            {zc.length === 0 && zi.length === 0 && <div className="text-[11px] text-ioc-dim italic text-center py-1">Chưa có thiết bị nào thuộc phân khu này</div>}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'CAMERAS' && (
            <DeviceList kind="camera" items={cams} zones={zones} selectedId={selCam} pinningId={mode === 'PIN_CAMERA' ? pinTarget?.dev.id : null} canManage={canManage}
              onSelect={selectCam} onView={setLiveCam} onPin={(d) => startPin('cam', d)} onUnpin={(d) => unpin('cam', d)} />
          )}
          {tab === 'IOT_DEVICES' && (
            <DeviceList kind="iot" items={iots} zones={zones} selectedId={selIot} pinningId={mode === 'PIN_IOT' ? pinTarget?.dev.id : null} canManage={canManage}
              onSelect={selectIot} onView={selectIot} onPin={(d) => startPin('iot', d)} onUnpin={(d) => unpin('iot', d)} />
          )}
        </div>

        {/* ═════ Cột phải: bản đồ ═════ */}
        <div className="flex-1 bg-ioc-panel border border-ioc-border rounded-[14px] p-3 flex flex-col gap-2.5 shadow-md min-w-0 h-full min-h-0 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2.5 p-2.5 rounded-[10px] bg-ioc-panel2 border border-ioc-border shrink-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="text-xs sm:text-sm font-bold text-ioc-text flex items-center gap-1.5 m-0">
                <Map className="w-4 h-4 text-ioc-accent shrink-0" /><span>Bản đồ số GIS & Quản lý ranh giới GPS</span>
              </h1>
              <button type="button" onClick={() => setConfigOpen(true)} title="Cấu hình hiển thị Dashboard KCN"
                className="p-1 rounded-[8px] bg-ioc-panel hover:bg-ioc-border text-ioc-muted hover:text-ioc-text border border-ioc-border transition-all cursor-pointer shrink-0">
                <Sliders size={14} className="text-ioc-accent" />
              </button>
              <div data-testid="gis-coord-input-group" className="flex items-center gap-1 bg-ioc-panel px-2 py-0.5 rounded-[8px] border border-ioc-border shadow-2xs">
                <MapPin size={13} className="text-ioc-accent shrink-0" />
                <input data-testid="gis-coord-input" type="text" value={coord} placeholder="Nhập Vĩ độ, Kinh độ..."
                  onChange={(e) => { setCoord(e.target.value); if (mode === 'PIN_ORG_CENTER') { const p = parseLatLng(e.target.value); if (p) setPinCenter(p); } }}
                  onKeyDown={(e) => { if (e.key === 'Enter') goTo(coord); }}
                  className="w-44 sm:w-52 bg-transparent text-xs tabular-nums text-ioc-text placeholder:text-ioc-dim focus:outline-none py-0.5" />
                {coord && <button type="button" onClick={() => setCoord('')} title="Xóa" className="text-ioc-dim hover:text-ioc-text p-0.5 cursor-pointer"><X size={11} /></button>}
                <button type="button" onClick={() => goTo(coord)} className="px-2 py-0.5 bg-ioc-panel2 hover:bg-ioc-border text-ioc-text border border-ioc-border rounded text-[11px] font-bold transition-all cursor-pointer shrink-0">Đi tới</button>
                {isDraw && <button type="button" onClick={addCoordPoint} className="px-2 py-0.5 bg-ioc-accent hover:opacity-90 text-ioc-accent-ink rounded text-[11px] font-bold transition-all cursor-pointer shrink-0">+ Thêm điểm</button>}
                {(mode === 'PIN_CAMERA' || mode === 'PIN_IOT') && <button type="button" onClick={pinByCoord} className="px-2 py-0.5 bg-ioc-accent hover:opacity-90 text-ioc-accent-ink rounded text-[11px] font-bold transition-all cursor-pointer shrink-0">Ghim tọa độ</button>}
              </div>
            </div>

            {mode === 'VIEW' ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold px-2.5 py-1 rounded-[8px] bg-ioc-panel border border-ioc-border text-ioc-muted flex items-center gap-1.5">
                  <Camera size={13} className="text-ioc-accent" /><span>Đã ghim {pinnedCams}/{cams.length} cam</span>
                </span>
                <span className="text-xs font-semibold px-2.5 py-1 rounded-[8px] bg-ioc-panel border border-ioc-border text-ioc-muted flex items-center gap-1.5">
                  <Radio size={13} className="text-ioc-ok" /><span>Đã ghim {pinnedIots}/{iots.length} IoT</span>
                </span>
                <div className="flex items-center gap-1 bg-ioc-panel p-1 rounded-[8px] border border-ioc-border text-[11px] font-bold">
                  {[
                    allowOrgMap && ['orgs', 'Org', 'bg-emerald-600 text-white shadow-xs', 'Ranh giới Tổ chức'],
                    ['sites', 'Site', 'bg-purple-600 text-white shadow-xs', 'Bật/Tắt hiển thị ranh giới Site'],
                    ['areas', 'Khu vực', 'bg-cyan-600 text-white shadow-xs', 'Bật/Tắt hiển thị ranh giới Khu vực'],
                    ['zones', 'Phân khu', 'bg-[#0f8540] text-white shadow-xs', 'Bật/Tắt hiển thị ranh giới Phân khu'],
                    ['cameras', 'Cam', 'bg-ioc-accent text-ioc-accent-ink shadow-xs', 'Bật/Tắt hiển thị Camera'],
                    ['iotDevices', 'IoT', 'bg-[#0f8540] text-white shadow-xs', 'Bật/Tắt hiển thị Thiết bị IoT'],
                  ].filter(Boolean).map(([k, label, on, title]) => (
                    <button key={k} type="button" title={title} onClick={() => setLayers((l) => ({ ...l, [k]: !l[k] }))}
                      className={clsx('px-2 py-0.5 rounded transition-all cursor-pointer', layers[k] ? on : 'text-ioc-dim opacity-50')}>{label}</button>
                  ))}
                </div>
                {canManage && (
                  <div className="flex items-center gap-1.5">
                    <button type="button" title="Chọn camera và nhấp lên bản đồ để đặt tọa độ GPS"
                      onClick={() => { setTab('CAMERAS'); startPin('cam', cams.find((c) => !c.isPinned) || cams[0]); }}
                      className="px-2.5 py-1 bg-ioc-accent hover:opacity-90 text-ioc-accent-ink rounded-[8px] text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer">
                      <Crosshair size={13} /><span>Chấm vị trí Camera</span>
                    </button>
                    <button type="button" title="Chọn thiết bị IoT và nhấp lên bản đồ để đặt tọa độ GPS"
                      onClick={() => { setTab('IOT_DEVICES'); startPin('iot', iots.find((c) => !c.isPinned) || iots[0]); }}
                      className="px-2.5 py-1 bg-[#0f8540] hover:bg-[#0c7237] text-white rounded-[8px] text-xs font-bold flex items-center gap-1.5 shadow-sm transition-all active:scale-95 cursor-pointer">
                      <Crosshair size={13} /><span>Chấm IoT</span>
                    </button>
                  </div>
                )}
              </div>
            ) : mode === 'PIN_CAMERA' || mode === 'PIN_IOT' ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className={clsx('text-xs font-bold flex items-center gap-1.5 animate-pulse', mode === 'PIN_CAMERA' ? 'text-ioc-warn' : 'text-ioc-ok')}>
                  <Crosshair size={15} />
                  <span>{mode === 'PIN_CAMERA' ? 'Đang ghim vị trí cho:' : 'Đang ghim vị trí cho IoT:'} <strong>{pinTarget?.dev.name || pinTarget?.dev.code}</strong></span>
                </span>
                <div className={clsx('flex items-center gap-1.5 px-3 py-1 rounded-[8px] text-[11px] font-semibold border',
                  mode === 'PIN_CAMERA' ? 'bg-ioc-warn-bg border-ioc-warn/30 text-ioc-warn' : 'bg-ioc-ok-bg border-ioc-ok/30 text-ioc-ok')}>
                  <Info size={13} className="shrink-0" />
                  <span>{mode === 'PIN_CAMERA'
                    ? 'Nhấp chuột lên vị trí mong muốn trên bản đồ GIS để gắn camera. Bạn có thể kéo thả sau khi gắn.'
                    : 'Nhấp chuột lên vị trí thuộc Phân khu trên bản đồ GIS để gắn thiết bị IoT. Có thể kéo thả sau khi gắn.'}</span>
                </div>
                <button type="button" className={BAR_BTN} onClick={resetMode}><X size={12} /> Hủy ghim</button>
              </div>
            ) : mode === 'PIN_ORG_CENTER' ? (
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-bold text-ioc-accent flex items-center gap-1.5 animate-pulse">
                  <MapPin size={15} />
                  <span>{site ? 'Đang chấm tọa độ tâm cho Địa điểm:' : 'Đang chấm tọa độ tâm cho Tổ chức:'} <strong>{site?.name || org?.name}</strong></span>
                </span>
                <div className="flex items-center gap-1.5 px-3 py-1 bg-ioc-accent-bg border border-ioc-accent/30 rounded-[8px] text-[11px] font-semibold text-ioc-accent">
                  <Info size={13} className="shrink-0 text-ioc-accent" />
                  <span>{pinCenter
                    ? `Tọa độ đã chọn: [${pinCenter[1].toFixed(6)}, ${pinCenter[0].toFixed(6)}]. Bấm "Lưu tọa độ".`
                    : `Nhấp chuột lên vị trí mong muốn trên bản đồ GIS để đặt tọa độ tâm cho ${site?.name ?? 'Tổ chức'}.`}</span>
                </div>
                <button type="button" onClick={saveCenter} className="px-3 py-1 bg-ioc-accent hover:opacity-90 text-ioc-accent-ink font-bold rounded-[6px] text-xs flex items-center gap-1 transition-all cursor-pointer shadow-md">
                  <Check size={13} /> Lưu tọa độ
                </button>
                <button type="button" className={BAR_BTN} onClick={() => { setMode('VIEW'); setPinCenter(null); }}><X size={12} /> Hủy ghim</button>
              </div>
            ) : null}

            <div className="flex items-center gap-2">
              {isDraw && (
                <>
                  <button type="button" onClick={resetMode} title="Hủy vẽ và quay lại chế độ xem"
                    className="px-2.5 py-1.5 bg-ioc-panel hover:bg-ioc-border text-ioc-text border border-ioc-border rounded-[8px] text-xs font-bold flex items-center gap-1 transition-all cursor-pointer">
                    <X size={13} /> <span>Hủy vẽ</span>
                  </button>
                  <button type="button" disabled={!draft.length} onClick={() => { setDraft((d) => d.slice(0, -1)); setDraftClosed(false); }} title="Hoàn tác điểm vừa chấm"
                    className="px-2.5 py-1.5 bg-ioc-panel hover:bg-ioc-border disabled:opacity-40 disabled:cursor-not-allowed text-ioc-text border border-ioc-border rounded-[8px] text-xs font-bold flex items-center gap-1 transition-all cursor-pointer">
                    <RotateCcw size={13} /> <span>Lùi lại</span>
                  </button>
                  <button type="button" disabled={!draft.length} onClick={() => { setDraft([]); setDraftClosed(false); }} title="Xóa tất cả các điểm để vẽ lại"
                    className="px-2.5 py-1.5 bg-ioc-panel hover:bg-ioc-danger-bg disabled:opacity-40 disabled:cursor-not-allowed text-ioc-danger border border-ioc-border rounded-[8px] text-xs font-bold flex items-center gap-1 transition-all cursor-pointer">
                    <Trash2 size={13} /> <span>Hủy nhập</span>
                  </button>
                  <button type="button" disabled={draft.length < 3 || saving} onClick={finishDraw} title="Lưu ranh giới đa giác vào cơ sở dữ liệu"
                    className="px-4 py-1.5 bg-[#0f8540] hover:bg-[#0c7237] disabled:opacity-40 disabled:cursor-not-allowed text-white rounded-[8px] text-xs font-bold flex items-center gap-1.5 shadow-md active:scale-95 transition-all cursor-pointer">
                    <Check size={14} className={saving ? 'animate-spin' : ''} /> <span>Hoàn tất &amp; Lưu GPS</span>
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="relative w-full flex-1 min-h-0 border border-ioc-border rounded-[10px] overflow-hidden shadow-inner">
            <div className="absolute top-3 right-14 z-20 flex items-center bg-slate-900/90 backdrop-blur-md p-1 rounded-xl border border-slate-700/70 shadow-xl text-xs font-semibold gap-1">
              <button type="button" onClick={() => setBasemap('standard')} title="Bản đồ Tiêu chuẩn"
                className={clsx('px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer text-xs',
                  basemap === 'standard' ? 'bg-ioc-accent text-ioc-accent-ink shadow-xs font-bold border border-ioc-accent' : 'text-slate-300 hover:text-white hover:bg-slate-800/80 border border-transparent')}>
                <Layers size={13} /><span>Tiêu chuẩn</span>
              </button>
              <button type="button" onClick={() => setBasemap('satellite')} title="Bản đồ Vệ tinh"
                className={clsx('px-2.5 py-1 rounded-lg transition-all flex items-center gap-1.5 cursor-pointer text-xs',
                  basemap === 'satellite' ? 'bg-ioc-accent text-ioc-accent-ink shadow-xs font-bold border border-ioc-accent' : 'text-slate-300 hover:text-white hover:bg-slate-800/80 border border-transparent')}>
                <Map size={13} /><span>Vệ tinh</span>
              </button>
              {basemap === 'satellite' && (
                <>
                  <div className="w-px h-4 bg-slate-700/80 mx-0.5" />
                  <button type="button" onClick={() => setShowLabels((v) => !v)} title={showLabels ? 'Tắt nhãn địa danh Google' : 'Bật nhãn địa danh Google'}
                    className={clsx('px-2 py-1 rounded-lg transition-all flex items-center gap-1 cursor-pointer text-xs',
                      showLabels ? 'bg-ioc-accent text-ioc-accent-ink shadow-xs font-bold border border-ioc-accent' : 'text-slate-400 hover:text-white hover:bg-slate-800/80 border border-transparent')}>
                    <Tag size={12} /><span>{showLabels ? 'Nhãn: Bật' : 'Nhãn: Tắt'}</span>
                  </button>
                </>
              )}
            </div>
            <GisMap ref={mapRef} basemap={basemap} showLabels={showLabels}
              initialPoints={initialPoints} initialCenter={siteCenter(sites.find((s) => s.is_default || s.meta?.is_default) ?? sites[0])}
              org={mapOrg} sites={mapSites} areas={mapAreas} zones={mapZones} draft={mapDraft}
              siteMarker={siteMarker} cameras={mapCams} iots={mapIots}
              crosshair={mode !== 'VIEW'} onMapClick={onMapClick}
              onDraftMove={(i, p) => setDraft((d) => d.map((x, j) => (j === i ? p : x)))}
              onDraftFirstClick={() => { setDraftClosed(true); finishDraw(); }}
              onDeviceClick={(d, kind) => (kind === 'iot' ? selectIot(d) : selectCam(d))}
              onSiteMarkerDrag={(p) => { if (!siteId && sites[0]) setSiteId(String(sites[0].id)); setMode('PIN_ORG_CENTER'); setPinCenter(p); setCoord(fmtLatLng(p)); }} />
          </div>
        </div>
      </div>

      <ConfirmDialog open={!!confirm} title={confirm?.title} description={confirm?.description} confirmLabel={confirm?.confirmLabel}
        onConfirm={() => confirm?.onConfirm()} onCancel={() => setConfirm(null)} />
      {liveCam && <CameraLiveViewModal camera={liveCam} onClose={() => setLiveCam(null)} />}
      <DashboardConfigModal open={configOpen} onClose={() => setConfigOpen(false)} sites={sites} activeSite={site} activeOrganization={org}
        configuredModes={site?.meta?.dashboard_display_modes ?? ['gis']} defaultMode={site?.meta?.default_display_mode ?? 'gis'}
        onSave={async (modes, def, sid, isDefault) => {
          const s = sites.find((x) => String(x.id) === String(sid));
          if (s) {
            try { await api.patch(`/user-management/sites/${s.id}`, { meta: { ...(s.meta ?? {}), dashboard_display_modes: modes, default_display_mode: def, dashboard_center_display_modes: modes, default_dashboard_center_mode: def, is_default: isDefault } }); } catch { /* giữ cục bộ */ }
            qc.invalidateQueries({ queryKey: ['/user-management/hierarchy/tree'] });
          }
          toast('Đã lưu cấu hình hiển thị Dashboard KCN thành công!', 'success');
        }} />
      {toastNode}
    </div>
  );
}
