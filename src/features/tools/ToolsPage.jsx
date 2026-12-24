// /tools — Công cụ (bản gốc: Tools). Tab trên header (?tab=recording | mtx-ingress | camera-settings), mặc định tính dung lượng ghi hình.
import { useSearchParams } from 'react-router-dom';
import { Activity, HardDrive, SlidersHorizontal } from 'lucide-react';
import { PageHeaderTabs } from '@/components/layout/PageHeaderTabs';
import RecordingCalculator from './RecordingCalculator';
import IngressMonitor from './IngressMonitor';
import CameraSettings from './CameraSettings';

const TABS = [
  { id: 'recording', label: 'Tính dung lượng ghi hình', icon: HardDrive },
  { id: 'mtx-ingress', label: 'Giám sát đường truyền', icon: Activity },
  { id: 'camera-settings', label: 'Cấu hình camera', icon: SlidersHorizontal },
];

export default function ToolsPage() {
  const [sp, setSp] = useSearchParams();
  const tab = sp.get('tab') || 'recording';
  const onChange = (id) => setSp((p) => { const n = new URLSearchParams(p); n.set('tab', id); return n; });

  return (
    <div className="flex w-full min-w-0 flex-col gap-4 p-4 box-border text-[1rem] leading-[1.6]">
      <PageHeaderTabs label="Công cụ" tabs={TABS} value={tab} onChange={onChange} />
      <div className="w-full min-w-0">
        {tab === 'recording' ? <RecordingCalculator /> : tab === 'mtx-ingress' ? <IngressMonitor /> : <CameraSettings />}
      </div>
    </div>
  );
}
