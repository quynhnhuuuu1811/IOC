// Cấu hình hệ thống — /admin/system-config (chunk gốc: AdminSystemConfig). Tab theo ?tab= như bản gốc.
import { useEffect, useState } from 'react';
import { CloudSun, Globe, KeyRound, Wrench } from 'lucide-react';
import { useTab } from '@/components/ui/Tabs';
import { AdminHeaderTabs } from '@/components/layout/AdminLayout';
import { useFlash } from './components/AdminKit';
import BrandingTab from './components/AdminSystemConfigBranding';
import { AuthTab, MaintenanceTab, WeatherTab } from './components/AdminSystemConfigTabs';

const TABS = [
  { key: 'general', label: 'Thông tin chung & Thương hiệu', icon: Globe, description: 'Cấu hình nhận diện thương hiệu nền tảng, logo, tiêu đề website và nội dung trang đăng nhập' },
  { key: 'auth', label: 'Xác thực & Google Sign-In', icon: KeyRound, description: 'Cấu hình cho phép người dùng đăng ký tài khoản tự do, kích hoạt đăng nhập và cấu hình Google OAuth' },
  { key: 'weather', label: 'Thời tiết & Khí tượng', icon: CloudSun, description: 'Cấu hình bật tắt tính năng thời tiết toàn hệ thống, API key và tọa độ mặc định' },
  { key: 'maintenance', label: 'Bảo trì hệ thống', icon: Wrench, description: 'Bật/tắt chế độ bảo trì toàn hệ thống, nội dung thông báo và thời gian dự kiến hoàn tất' },
];

export default function AdminSystemConfig() {
  const [tab, setTab] = useTab(TABS);
  const [flash, flashNode] = useFlash();
  // Giữ tab đã mở (không mất dữ liệu đang nhập khi chuyển tab), giống bản gốc.
  const [mounted, setMounted] = useState(() => new Set([tab]));
  useEffect(() => { setMounted((p) => (p.has(tab) ? p : new Set(p).add(tab))); }, [tab]);
  const panel = (key, node) => mounted.has(key) && (
    <div role="tabpanel" hidden={tab !== key} className={tab === key ? 'rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]' : 'hidden'}>{node}</div>
  );

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Cấu hình hệ thống</h1>
      <AdminHeaderTabs tabs={TABS.map((t) => ({ ...t, title: t.description }))} value={tab} onChange={setTab} />
      {panel('general', <BrandingTab flash={flash} />)}
      {panel('auth', <AuthTab flash={flash} />)}
      {panel('weather', <WeatherTab flash={flash} />)}
      {panel('maintenance', <MaintenanceTab flash={flash} />)}
      {flashNode}
    </div>
  );
}
