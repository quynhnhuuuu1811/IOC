// Cấu hình hệ thống — /admin/system-config (chunk gốc: AdminSystemConfig). Tab theo ?tab= như bản gốc.
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { CloudSun, Globe, KeyRound, Wrench } from 'lucide-react';
import { useTab } from '@/components/ui/Tabs';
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
      <div role="tablist" aria-label="Cấu hình hệ thống" className="inline-flex max-w-full items-center gap-0.5 overflow-x-auto rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-800 dark:bg-slate-800/60">
        {TABS.map((t) => (
          <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} title={t.description} onClick={() => setTab(t.key)}
            className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-medium transition-colors',
              tab === t.key ? 'bg-white text-blue-600 shadow-sm dark:bg-slate-900 dark:text-blue-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200')}>
            <t.icon size={14} />{t.label}
          </button>
        ))}
      </div>
      {panel('general', <BrandingTab flash={flash} />)}
      {panel('auth', <AuthTab flash={flash} />)}
      {panel('weather', <WeatherTab flash={flash} />)}
      {panel('maintenance', <MaintenanceTab flash={flash} />)}
      {flashNode}
    </div>
  );
}
