// /ai-modules/plate — Hệ thống giám sát phương tiện (bản gốc: AIModuleDetail + PlateHistory, PlateBlacklist, PlateViolation, PlateJourneySearch, PlateStatistics).
import { useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { History, AlertCircle, ClipboardCheck, MapPin, PieChart } from 'lucide-react';
import { PageHeaderTabs } from '@/components/layout/PageHeaderTabs';
import PlateHistory from './PlateHistory';
import PlateBlacklist from './PlateBlacklist';
import PlateViolation from './PlateViolation';
import PlateJourneySearch from './PlateJourneySearch';
import PlateStatistics from './PlateStatistics';

const TABS = [
  { id: 'history', label: 'Lịch sử nhận diện', icon: History },
  { id: 'blacklist', label: 'Whitelist / Blacklist', icon: AlertCircle },
  { id: 'violations', label: 'Vi phạm giao thông', icon: ClipboardCheck },
  { id: 'journey', label: 'Tra cứu hành trình', icon: MapPin },
  { id: 'statistics', label: 'Thống kê', icon: PieChart },
];

export default function PlatePage() {
  const [sp, setSp] = useSearchParams();
  const raw = sp.get('tab');
  const active = TABS.find((t) => t.id === raw) ?? TABS[0];
  const go = (id) => setSp((prev) => { const n = new URLSearchParams(prev); n.set('tab', id); return n; }, { replace: true });
  useEffect(() => { if (raw !== active.id) go(active.id); }, [raw, active.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <h1 className="sr-only">Hệ thống giám sát phương tiện</h1>
      <PageHeaderTabs label="Dịch vụ AI" tabs={TABS} value={active.id} onChange={go} />
      <div key={active.id}>
        {active.id === 'history' && <PlateHistory title={active.label} />}
        {active.id === 'blacklist' && <PlateBlacklist />}
        {active.id === 'violations' && <PlateViolation />}
        {active.id === 'journey' && <PlateJourneySearch title={active.label} />}
        {active.id === 'statistics' && <PlateStatistics title={active.label} />}
      </div>
    </div>
  );
}
