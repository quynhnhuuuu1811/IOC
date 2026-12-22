import { useCallback, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { Building2, Camera, Wifi, WifiOff } from 'lucide-react';
import { api, useApi, listOf, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { DashboardHeader } from './DashboardHeader';
import { KpiCard, CentersMapCard, SystemHealthCard, AiModulesCard, LivePreviewCard } from './DashboardWidgets';
import { cameraStats, offlineKind } from './dashboardUtils';

const KEYS = ['/dashboard/summary', '/cameras', '/ai-modules', '/storage/stats', '/user-management/sites', '/dashboard/hierarchy-camera-stats'];
const aiCardKey = (org) => `vms_centers_ai_card_${org || 'default'}`;

/** Trạng thái một trung tâm (cơ sở) theo camera: hoạt động / đang tắt / mất kết nối. */
function centerStatus(cams) {
  if (cams.some((c) => String(c.status).toUpperCase() === 'ONLINE')) return 'active';
  if (cams.some((c) => offlineKind(c) === 'off')) return 'resting';
  return 'disconnected';
}

/**
 * Dashboard "Trung tâm Giám sát VMS" (preset vms_infrastructure của CentersDashboardShell gốc):
 * thanh công cụ, 4 KPI, bản đồ trung tâm + sức khỏe hệ thống, Hệ thống AI + xem trước camera.
 */
export default function DashboardPage() {
  const { organizationId: org = 112 } = useAuth();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [centerId, setCenterId] = useState(null);
  const [aiOn, setAiOn] = useState(() => localStorage.getItem(aiCardKey(org)) !== 'false');
  const [moduleOverride, setModuleOverride] = useState({});

  const scope = { organization_id: org, site_id: centerId ?? undefined };
  const summary = useApi('/dashboard/summary', scope);
  const camsQ = useApi('/cameras', { limit: 500, ...scope });
  const allCamsQ = useApi('/cameras', { limit: 500, organization_id: org });
  const modulesQ = useApi('/ai-modules');
  const storageQ = useApi('/storage/stats');
  const sitesQ = useApi('/user-management/sites', { organization_id: org, limit: 200, page: 1 });
  useApi('/dashboard/hierarchy-camera-stats', { organization_id: org });
  const fetching = useIsFetching();

  const cameras = useMemo(() => listOf(camsQ.data), [camsQ.data]);
  const allCams = useMemo(() => listOf(allCamsQ.data), [allCamsQ.data]);
  const modules = useMemo(() => listOf(modulesQ.data).map((m) => (m.id in moduleOverride ? { ...m, company_is_enabled: moduleOverride[m.id], is_active: moduleOverride[m.id] } : m)), [modulesQ.data, moduleOverride]);
  const storage = unwrap(storageQ.data);
  const sum = unwrap(summary.data);
  const stats = cameraStats(sum && !Array.isArray(sum) ? sum : null, cameras);
  const camsLoading = camsQ.isLoading;

  const centers = useMemo(() => listOf(sitesQ.data).map((s) => {
    const id = s.site_id ?? s.id;
    const cams = allCams.filter((c) => c.site_id === id);
    const online = cams.filter((c) => String(c.status).toUpperCase() === 'ONLINE').length;
    return { ...s, id, name: s.name || s.code, total: cams.length, online, status: centerStatus(cams) };
  }), [sitesQ.data, allCams]);
  const centerCount = (st) => centers.filter((c) => c.status === st).length;
  const selected = centers.find((c) => c.id === centerId);
  const centersTotal = selected ? 1 : centers.length;

  const toggleAi = () => setAiOn((v) => { localStorage.setItem(aiCardKey(org), String(!v)); return !v; });
  const refresh = useCallback(() => { KEYS.forEach((k) => qc.invalidateQueries({ queryKey: [k] })); }, [qc]);
  const toggleModule = async (m, enabled) => {
    try {
      await api.patch(`/ai-modules/${m.id}/organization-setting`, { is_enabled: enabled });
      setModuleOverride((o) => ({ ...o, [m.id]: enabled }));
    } catch (e) { console.error('[AiModulesWidget] Toggle AI module failed:', e); }
  };

  const disconnectedCenters = selected ? (selected.status === 'disconnected' ? 1 : 0) : centerCount('disconnected');

  return (
    <div className="flex w-full min-w-0 flex-col gap-3 text-slate-900 dark:text-slate-100 box-border select-none min-h-full font-sans flex-auto" data-dashboard-preset="vms_infrastructure">
      <DashboardHeader centers={centers} centerId={centerId} onCenterChange={setCenterId} aiOn={aiOn} onToggleAi={toggleAi}
        onRefresh={refresh} refreshing={fetching > 0} />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        <KpiCard icon={Camera} tone="blue" label="Tổng Camera" value={stats.total} loading={camsLoading}
          sub={`Tại ${centersTotal} trung tâm VMS`} onClick={() => navigate('/monitoring')} />
        <KpiCard icon={Wifi} tone="emerald" label="Camera Hoạt Động" value={stats.online} loading={camsLoading} pulse
          sub="Đang truyền hình ảnh" onClick={() => navigate('/monitoring')} />
        <KpiCard icon={WifiOff} tone="rose" label="Camera Mất Kết Nối" value={stats.disconnected} loading={camsLoading}
          title="Xem danh sách camera mất kết nối và đang tắt theo trung tâm" onClick={() => navigate('/devices')}
          breakdown={[{ label: 'Mất kết nối', tone: 'rose', value: stats.disconnected }, { label: 'Đang tắt', tone: 'slate', value: stats.off }]} />
        <KpiCard icon={Building2} tone="amber" label="Trung tâm VMS đang quản lý" value={centersTotal} loading={sitesQ.isLoading}
          title="Xem danh sách trạng thái các trung tâm VMS" onClick={() => navigate('/org/hierarchy')}
          breakdown={[{ label: 'Đang hoạt động', tone: 'emerald', value: centerCount('active') }, { label: 'Đang tắt', tone: 'slate', value: centerCount('resting') }, { label: 'Mất kết nối', tone: 'rose', value: centerCount('disconnected') }]} />
      </div>

      <div className="grid grid-cols-1 gap-3 lg:grow lg:grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)]" data-testid="dashboard-map-health-row">
        <div className="min-w-0"><CentersMapCard sites={selected ? [selected] : centers} loading={sitesQ.isLoading} /></div>
        <div className="min-w-0">
          <SystemHealthCard stats={stats} loading={summary.isLoading && camsLoading} aiModules={modules} storage={storage} showAi={aiOn}
            disconnectedCenters={disconnectedCenters} />
        </div>
      </div>

      <div className="grid grid-cols-12 gap-3 sm:gap-4">
        {aiOn ? (
          <>
            <div className="col-span-12 lg:col-span-6 min-w-0"><AiModulesCard modules={modules} onToggle={toggleModule} /></div>
            <div className="col-span-12 lg:col-span-6 min-w-0"><LivePreviewCard cameras={cameras} /></div>
          </>
        ) : (
          <div className="col-span-12 lg:col-span-12 min-w-0"><LivePreviewCard cameras={cameras} columns={4} count={8} minHeight="min-h-[260px]" /></div>
        )}
      </div>
    </div>
  );
}
