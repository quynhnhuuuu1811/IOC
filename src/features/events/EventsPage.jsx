import { useMemo, useState } from 'react';
import { useApi, listOf, totalOf, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { fmtDateTime, vnDay, vnDayRange } from '@/lib/format';
import { PageHeader } from '@/components/ui/PageHeader';
import { DataTable } from '@/components/ui/DataTable';
import { StatusBadge, Badge } from '@/components/ui/Badge';
import { Field, Select, SearchInput } from '@/components/ui/Field';
import { Modal } from '@/components/ui/Modal';
import { StatCard } from '@/components/ui/StatCard';
import { BellRing, CircleDot, Loader, CheckCircle2 } from 'lucide-react';

const PAGE_SIZE = 10;
const STATUS = [
  { value: 'NEW', label: 'Mới' }, { value: 'IN_PROGRESS', label: 'Đang xử lý' }, { value: 'DISPATCHED', label: 'Đã điều phối' },
  { value: 'RESOLVED', label: 'Đã xử lý' }, { value: 'REJECTED', label: 'Từ chối' },
];

export default function EventsPage() {
  const { organizationId: org = 112 } = useAuth();
  const [day, setDay] = useState(vnDay());
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [mod, setMod] = useState('');
  const [q, setQ] = useState('');
  const [detail, setDetail] = useState(null);

  const range = vnDayRange(day);
  const stats = unwrap(useApi('/events/stats', { alerts_only: true, organization_id: org, ...range }).data) ?? {};
  const list = useApi('/events', { organization_id: org, alerts_only: true, ...range, order: 'desc', limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE, processing_status: status, module_code: mod });

  // Dữ liệu ghi sẵn không lọc theo tham số; lọc thêm phía trình duyệt để thao tác lọc có tác dụng.
  const rows = useMemo(() => listOf(list.data).filter((e) =>
    (!status || e.processing_status === status) && (!mod || e.module_code === mod) &&
    (!q || `${e.person_name} ${e.camera_name} ${e.location_path}`.toLowerCase().includes(q.toLowerCase()))), [list.data, status, mod, q]);
  const modules = (stats.by_type ?? []).map((t) => ({ value: t.code, label: t.name ?? t.code }));

  const columns = [
    { key: 'event_time', header: 'Thời gian', render: (e) => <span className="tabular-nums">{fmtDateTime(e.event_time)}</span> },
    { key: 'ai_module_name', header: 'Dịch vụ AI' },
    { key: 'person_name', header: 'Đối tượng', render: (e) => <>{e.person_name ?? '—'} {e.person_type === 'STRANGER' && <Badge tone="warning">Người lạ</Badge>}</> },
    { key: 'camera_name', header: 'Camera' },
    { key: 'location_path', header: 'Vị trí', className: 'max-w-[240px] truncate' },
    { key: 'severity', header: 'Mức độ', render: (e) => <StatusBadge status={e.severity} /> },
    { key: 'processing_status', header: 'Trạng thái', render: (e) => <StatusBadge status={e.processing_status} /> },
  ];

  return (
    <>
      <PageHeader title="Quản lý sự kiện" description="Cảnh báo từ các dịch vụ AI và thiết bị" />
      <div className="mb-4 grid grid-cols-2 gap-4 xl:grid-cols-4">
        <StatCard label="Tổng cảnh báo" value={stats.total} icon={BellRing} />
        <StatCard label="Mới" value={stats.new_count} icon={CircleDot} tone="brand" />
        <StatCard label="Đang xử lý" value={stats.in_progress_count} icon={Loader} tone="warning" />
        <StatCard label="Đã xử lý" value={stats.resolved_count} icon={CheckCircle2} tone="success" />
      </div>
      <div className="card mb-4 grid gap-3 p-4 sm:grid-cols-2 xl:grid-cols-4">
        <Field label="Ngày"><input type="date" className="input" value={day} onChange={(e) => { setDay(e.target.value); setPage(1); }} /></Field>
        <Field label="Dịch vụ AI"><Select options={modules} value={mod} onChange={(v) => { setMod(v); setPage(1); }} placeholder="Tất cả" /></Field>
        <Field label="Trạng thái"><Select options={STATUS} value={status} onChange={(v) => { setStatus(v); setPage(1); }} placeholder="Tất cả" /></Field>
        <Field label="Tìm kiếm"><SearchInput value={q} onChange={setQ} placeholder="Đối tượng, camera, vị trí…" /></Field>
      </div>
      <DataTable columns={columns} rows={rows} loading={list.isLoading} error={list.error} onRowClick={setDetail}
        pagination={{ page, pageSize: PAGE_SIZE, total: totalOf(list.data), onChange: setPage }} />
      <Modal open={!!detail} onClose={() => setDetail(null)} title="Chi tiết sự kiện" size="lg">
        {detail && (
          <div className="grid gap-4 sm:grid-cols-2">
            <img src={`/api/v1/events/${detail.id}/snapshot`} alt="Ảnh sự kiện" className="aspect-video w-full rounded-lg bg-bg-muted object-cover" />
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              {[['Mã', detail.incident_key], ['Thời gian', fmtDateTime(detail.event_time)], ['Dịch vụ', detail.ai_module_name], ['Loại', detail.event_type],
                ['Đối tượng', detail.person_name], ['Camera', detail.camera_name], ['Vị trí', detail.location_path],
                ['SLA', `${detail.sla_limit_minutes ?? '—'} phút · ${detail.sla_status === 'on_time' ? 'đúng hạn' : detail.sla_status ?? '—'}`]]
                .map(([k, v]) => <><dt key={k} className="text-ink-soft">{k}</dt><dd key={`${k}v`} className="font-medium">{v ?? '—'}</dd></>)}
              <dt className="text-ink-soft">Trạng thái</dt><dd><StatusBadge status={detail.processing_status} /></dd>
            </dl>
          </div>
        )}
      </Modal>
    </>
  );
}
