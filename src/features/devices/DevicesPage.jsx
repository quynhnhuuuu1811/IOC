import { useMemo, useState } from 'react';
import { Camera, Wifi, WifiOff, Wrench } from 'lucide-react';
import { useApi, listOf } from '@/lib/api';
import { fmtDateTime } from '@/lib/format';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge, Badge } from '@/components/ui/Badge';
import { Select, SearchInput } from '@/components/ui/Field';
import { StatCard } from '@/components/ui/StatCard';

const STATUS = [{ value: 'ONLINE', label: 'Trực tuyến' }, { value: 'OFFLINE', label: 'Mất kết nối' }, { value: 'MAINTENANCE', label: 'Bảo trì' }];

export default function DevicesPage() {
  const cams = useApi('/cameras', { limit: 500 });
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const counts = cams.data?.counts ?? {};
  const rows = useMemo(() => listOf(cams.data).filter((c) => (!status || c.status === status) &&
    (!q || `${c.name} ${c.code} ${c.ip_address} ${c.site_name ?? ''}`.toLowerCase().includes(q.toLowerCase()))), [cams.data, q, status]);

  const columns = [
    { key: 'name', header: 'Tên camera', render: (c) => <div><p className="font-medium">{c.name}</p><p className="text-xs text-ink-mute">{c.code}</p></div> },
    { key: 'ip_address', header: 'Địa chỉ IP', render: (c) => <code className="text-xs">{c.ip_address}</code> },
    { key: 'site', header: 'Vị trí', render: (c) => [c.site_name, c.area_name].filter(Boolean).join(' / ') || '—' },
    { key: 'ai_modules', header: 'Dịch vụ AI', render: (c) => <div className="flex flex-wrap gap-1">{(c.ai_modules ?? []).map((m) => <Badge key={m} tone="brand">{m}</Badge>)}</div> },
    { key: 'is_ptz', header: 'PTZ', render: (c) => (c.is_ptz ? 'Có' : '—') },
    { key: 'status', header: 'Trạng thái', render: (c) => <StatusBadge status={c.status} /> },
    { key: 'last_online_at', header: 'Trực tuyến lần cuối', render: (c) => <span className="tabular-nums">{fmtDateTime(c.last_online_at)}</span> },
  ];

  return (
    <>
      <PageHeader title="Quản lý camera" description="Danh sách camera của tổ chức" />
      <div className="mb-4 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Tổng camera" value={counts.total} icon={Camera} />
        <StatCard label="Trực tuyến" value={counts.online} icon={Wifi} tone="success" />
        <StatCard label="Mất kết nối" value={counts.offline} icon={WifiOff} tone="danger" />
        <StatCard label="Bảo trì" value={counts.maintenance} icon={Wrench} tone="warning" />
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        <SearchInput value={q} onChange={setQ} placeholder="Tên, mã, IP…" className="w-full sm:w-72" />
        <Select options={STATUS} value={status} onChange={setStatus} placeholder="Mọi trạng thái" className="w-full sm:w-48" aria-label="Lọc trạng thái" />
      </div>
      <DataTable columns={columns} rows={rows} loading={cams.isLoading} error={cams.error} />
    </>
  );
}
