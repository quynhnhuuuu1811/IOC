import { useCallback, useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { BarChart3, Map as MapIcon } from 'lucide-react';
import { api, useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { PageHeaderTabs } from '@/components/layout/PageHeaderTabs';
import { useSnackbar } from '@/components/ui/Snackbar';
import { LiveViewModal } from '@/features/monitoring/components/LiveViewModal';
import MapTab from './MapTab';
import StatsTab from './StatsTab';
import { EventDetailModal } from './PsShared';
import { dedupeEvents, findCommune, normalizeEvent, parseTree } from './psUtils';
import { EXTRA_AREA_VIA_HE, buildDemoCameras, buildDemoEvents } from './demoMockData';
import './dashboard.css';

const PS_KEYS = ['/user-management/hierarchy/tree', '/cameras', '/events', '/ai-modules'];

/**
 * Dashboard "Xã Phường / ATIN_HCM" (clone giao diện https://aioc-stg.atin.vn/dashboard):
 * Hai chế độ trên header: Bản đồ (KPI vận hành + GIS MapLibre + Cảnh báo/Điểm chốt + Camera trực tiếp)
 * và Số liệu (Bộ lọc + 4 KPI tổng hợp + 6 thẻ chuyên đề + AreaChart/Bảng số liệu + Donut + Điểm nóng/Hạ tầng).
 */
export default function CommuneDashboard() {
  const { organizationId: org = 112 } = useAuth();
  const qc = useQueryClient();
  const [sp, setSp] = useSearchParams();
  const [showToast, toastNode] = useSnackbar(3000);
  const [selectedCam, setSelectedCam] = useState(null);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [statusOverride, setStatusOverride] = useState({});
  const [updatingStatus, setUpdatingStatus] = useState(false);

  const tab = sp.get('tab') === 'solieu' ? 'solieu' : 'bando';
  const setTab = useCallback((next) => {
    setSp((prev) => {
      const n = new URLSearchParams(prev);
      if (next === 'bando') n.delete('tab'); else n.set('tab', next);
      return n;
    }, { replace: true });
  }, [setSp]);

  // Lắng nghe chọn site từ SiteSwitcher trên Topbar
  useEffect(() => {
    const onSite = (e) => {
      const id = e?.detail?.siteId;
      if (id == null) return;
      setSp((prev) => { const n = new URLSearchParams(prev); n.set('site', String(id)); return n; }, { replace: true });
    };
    window.addEventListener('vms:site-changed', onSite);
    return () => window.removeEventListener('vms:site-changed', onSite);
  }, [setSp]);

  const treeQ = useApi('/user-management/hierarchy/tree', { organization_id: org }, { staleTime: 5 * 60e3 });
  const { organizations, sites, areas: rawAreas, zones } = useMemo(() => parseTree(treeQ.data), [treeQ.data]);
  const organization = organizations[0] || null;
  const siteKey = sp.get('site');
  const commune = useMemo(() => findCommune(siteKey, sites) || sites[0] || null, [siteKey, sites]);
  const siteId = commune?.site_id ?? commune?.id;
  const mockMode = import.meta.env.VITE_ENABLE_MOCKS !== 'false';

  // Bổ sung khu vực "Vỉa hè" để đủ 5 khu vực giám sát giống bản staging ATIN_HCM
  const areas = useMemo(() => {
    if (!mockMode || !rawAreas.length) return rawAreas;
    const hasViaHe = rawAreas.some((a) => String(a.code || '').toLowerCase() === 'via-he' || String(a.name || '').toLowerCase().includes('vỉa hè'));
    return hasViaHe ? rawAreas : [...rawAreas, { ...EXTRA_AREA_VIA_HE, site_id: String(siteId || 51), siteId: String(siteId || 51) }];
  }, [rawAreas, mockMode, siteId]);

  const camsAllQ = useApi('/cameras', { limit: 500 }, { staleTime: 60e3 });
  const camsSiteQ = useApi(siteId ? '/cameras' : null, siteId ? { organization_id: org, site_id: siteId, limit: 200 } : undefined, { staleTime: 60e3 });
  const eventsQ = useApi('/events', { organization_id: org, site_id: siteId || 51, limit: 200 }, { staleTime: 30e3 });
  const modulesQ = useApi('/ai-modules', { organization_id: org }, { staleTime: 5 * 60e3 });
  const fetching = useIsFetching();

  // Danh sách camera: ở chế độ demo/mirror dùng bộ 12 camera Chi nhánh HCM đầy đủ 5 khu vực + ảnh preview CCTV
  const cameras = useMemo(() => {
    if (mockMode) return buildDemoCameras(siteId || 51);
    const a = listOf(camsSiteQ.data);
    const b = listOf(camsAllQ.data);
    const map = new Map();
    [...a, ...b].forEach((c) => {
      const k = String(c.id ?? c.code);
      if (!map.has(k)) map.set(k, c);
    });
    return Array.from(map.values()).map((c) => (c.site_id == null && siteId != null ? { ...c, site_id: Number(siteId) } : c));
  }, [mockMode, camsSiteQ.data, camsAllQ.data, siteId]);

  const cameraLookup = useMemo(() => {
    const m = new Map();
    const areaMap = new Map(areas.map((a) => [String(a.id), a]));
    cameras.forEach((c) => {
      const rec = { camera: c, areaId: c.area_id, areaName: c.area_name || areaMap.get(String(c.area_id))?.name || '' };
      if (c.id != null) m.set(String(c.id), rec);
      if (c.code) m.set(String(c.code).toLowerCase(), rec);
      if (c.name) m.set(String(c.name).toLowerCase(), rec);
    });
    return m;
  }, [cameras, areas]);

  // Sự kiện AI: ở chế độ demo/mirror sinh bộ mockdata đa chuyên đề 30 ngày gần nhất (đủ Ngày / Tuần / Tháng)
  const [seedNow] = useState(() => Date.now());
  const events = useMemo(() => {
    const raw = mockMode ? buildDemoEvents(cameras, seedNow) : dedupeEvents(listOf(eventsQ.data));
    if (!raw.length) return [];
    return raw.map((ev, i) => {
      const norm = normalizeEvent(ev, i, commune, cameraLookup);
      const ov = statusOverride[norm.id];
      if (ov) {
        return {
          ...norm,
          processingStatus: ov === 'RESOLVED' ? 'resolved' : 'verifying',
          statusLabel: ov === 'RESOLVED' ? 'Đã xử lý' : 'Đang xác minh',
        };
      }
      return norm;
    }).sort((a, b) => (b.timestampMs || 0) - (a.timestampMs || 0));
  }, [mockMode, cameras, seedNow, eventsQ.data, commune, cameraLookup, statusOverride]);

  const isAiEnabled = useMemo(() => {
    const mods = listOf(modulesQ.data);
    return mods.length === 0 || mods.some((m) => m?.company_is_enabled !== false && m?.is_active !== false);
  }, [modulesQ.data]);

  const refresh = useCallback(() => {
    PS_KEYS.forEach((k) => qc.invalidateQueries({ queryKey: [k] }));
    showToast('Đã làm mới dữ liệu bảng điều hành', 'info');
  }, [qc, showToast]);

  const handleOpenCamera = useCallback((cam) => {
    if (!cam) return;
    setSelectedCam(cam.rawCamera || cam);
  }, []);

  const handleUpdateEventStatus = useCallback(async (nextStatus) => {
    if (!selectedEvent) return;
    setUpdatingStatus(true);
    try {
      await api.patch(`/events/${selectedEvent.id}`, { processing_status: nextStatus, status: nextStatus });
      setStatusOverride((prev) => ({ ...prev, [selectedEvent.id]: nextStatus }));
      setSelectedEvent((cur) => (cur ? {
        ...cur,
        processingStatus: nextStatus === 'RESOLVED' ? 'resolved' : 'verifying',
        statusLabel: nextStatus === 'RESOLVED' ? 'Đã xử lý' : 'Đang xác minh',
      } : cur));
      showToast(nextStatus === 'RESOLVED' ? 'Đã đánh dấu sự kiện hoàn tất xử lý' : 'Đã tiếp nhận xác minh sự kiện', 'success');
    } catch (err) {
      showToast(err?.message || 'Không thể cập nhật trạng thái sự kiện', 'error');
    } finally {
      setUpdatingStatus(false);
    }
  }, [selectedEvent, showToast]);

  const matchedCamera = useMemo(() => {
    if (!selectedEvent) return null;
    return cameraLookup.get(String(selectedEvent.camera_id || ''))?.camera
      || cameraLookup.get(String(selectedEvent.camera_code || '').toLowerCase())?.camera
      || cameraLookup.get(String(selectedEvent.cameraName || '').toLowerCase())?.camera
      || null;
  }, [selectedEvent, cameraLookup]);

  const tabs = useMemo(() => [
    { id: 'bando', label: 'Bản đồ', icon: MapIcon },
    { id: 'solieu', label: 'Số liệu', icon: BarChart3 },
  ], []);

  return (
    <>
      <PageHeaderTabs tabs={tabs} value={tab} onChange={setTab} label="Chế độ bảng điều hành" />

      <div
        data-testid="xaphuong-dashboard"
        data-dashboard-preset="xa_phuong"
        className={`-m-4 max-md:-m-2 flex flex-col min-w-0 w-[calc(100%+2rem)] max-md:w-[calc(100%+1rem)] box-border ${
          tab === 'bando'
            ? '-mb-12 max-md:-mb-2 p-2.5 sm:px-4 sm:py-2.5 gap-2.5 lg:h-[max(680px,calc(100dvh-4rem))] lg:overflow-hidden'
            : 'p-3 sm:p-4 lg:p-5 gap-4'
        }`}
      >
        {tab === 'bando' ? (
          <MapTab
            commune={commune}
            organization={organization}
            sites={sites}
            areas={areas}
            zones={zones}
            cameras={cameras}
            events={events}
            cameraLookup={cameraLookup}
            loadingEvents={eventsQ.isLoading}
            isRealtimeConnected
            isAiEnabled={isAiEnabled}
            canShowLiveCam
            canViewEventsPage
            onSelectCamera={handleOpenCamera}
            onSelectEvent={setSelectedEvent}
            toast={showToast}
          />
        ) : (
          <StatsTab
            commune={commune}
            areas={areas}
            cameras={cameras}
            events={events}
            cameraLookup={cameraLookup}
            loadingEvents={eventsQ.isLoading}
            refreshing={fetching > 0}
            onRefresh={refresh}
            onSelectCamera={handleOpenCamera}
            onSelectEvent={setSelectedEvent}
            canViewEventsPage
          />
        )}
      </div>

      <EventDetailModal
        event={selectedEvent}
        matchedCamera={matchedCamera}
        updating={updatingStatus}
        onClose={() => setSelectedEvent(null)}
        onOpenCamera={(cam) => { setSelectedEvent(null); handleOpenCamera(cam); }}
        onUpdateStatus={handleUpdateEventStatus}
      />
      <LiveViewModal camera={selectedCam} onClose={() => setSelectedCam(null)} />
      {toastNode}
    </>
  );
}
