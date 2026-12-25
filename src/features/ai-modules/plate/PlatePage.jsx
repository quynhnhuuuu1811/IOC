// /ai-modules/plate — Hệ thống giám sát phương tiện & nhận diện biển số (bản gốc: PlateHistory, PlateBlacklist, PlateViolation, PlateJourneySearch, PlateStatistics).
import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Car, History, ShieldAlert, AlertOctagon, Route, BarChart3, Search, Plus, Trash2, RefreshCw, Camera, X } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { api, useApi, listOf, totalOf, unwrap } from '@/lib/api';
import { fmtDateTime, fmtNumber } from '@/lib/format';
import {
  Panel, PanelTitle, Field, TextInput, SelectBox, Btn, RefreshButton,
  TableWrap, THead, Th, TBody, Tr, Td, EmptyRow, Pill, Pagination, RowIconButton,
} from '../components/kit';

const TABS = [
  { id: 'history', label: 'Lịch sử nhận diện', icon: History },
  { id: 'blacklist', label: 'Sổ đen / Sổ trắng', icon: ShieldAlert },
  { id: 'violations', label: 'Vi phạm giao thông', icon: AlertOctagon },
  { id: 'journey', label: 'Tra cứu lộ trình', icon: Route },
  { id: 'statistics', label: 'Thống kê giao thông', icon: BarChart3 },
];

function PlateBadge({ plate, black, white }) {
  return (
    <span className={clsx('inline-flex items-center rounded-md border px-2 py-0.5 font-mono text-xs font-bold tracking-wider',
      black ? 'border-rose-300 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300'
        : white ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
          : 'border-slate-300 bg-slate-50 text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100')}>
      {plate || 'Không rõ'}
    </span>
  );
}

function PlateHistoryTab() {
  const [plate, setPlate] = useState('');
  const [cam, setCam] = useState('');
  const [limit, setLimit] = useState(20);
  const [offset, setOffset] = useState(0);

  const camsQ = useApi('/ai-modules/by-code/PLATE/cameras', { enabled_only: true });
  const histQ = useApi('/ai-services/PLATE/history', { limit, offset });

  const cameras = listOf(camsQ.data);
  const rows = useMemo(() => {
    const q = plate.trim().toLowerCase();
    return listOf(histQ.data).filter((r) => {
      if (cam && String(r.camera_code || r.camera_id) !== cam) return false;
      if (q && !`${r.license_plate || r.plate_number || ''} ${r.camera_name || ''} ${r.vehicle_type || ''}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [histQ.data, plate, cam]);

  const total = totalOf(histQ.data) || rows.length;

  return (
    <Panel>
      <PanelTitle icon={History} title="Lịch sử nhận diện biển số" actions={<RefreshButton onClick={() => histQ.refetch()} loading={histQ.isFetching} />} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field icon={Search} label="Biển số / Từ khóa">
          <TextInput icon={Search} size="sm" value={plate} onChange={(e) => { setPlate(e.target.value); setOffset(0); }} onClear={() => setPlate('')} placeholder="VD: 51A-123.45..." />
        </Field>
        <Field icon={Camera} label="Camera">
          <SelectBox size="sm" value={cam} onChange={(v) => { setCam(v); setOffset(0); }} options={[{ value: '', label: 'Tất cả camera' }, ...cameras.map((c) => ({ value: c.code || String(c.id), label: c.name || c.code }))]} />
        </Field>
      </div>
      <TableWrap>
        <THead><Th>Biển số</Th><Th>Loại xe / Hãng</Th><Th>Camera</Th><Th>Trạng thái</Th><Th align="center">Độ tin cậy</Th><Th>Thời gian</Th></THead>
        <TBody>
          {rows.length === 0 ? <EmptyRow colSpan={6} icon={Car} title="Chưa có dữ liệu nhận diện biển số" /> : rows.map((r, i) => (
            <Tr key={r.id ?? i}>
              <Td><PlateBadge plate={r.license_plate || r.plate_number} black={r.is_blacklisted} white={r.is_whitelisted} /></Td>
              <Td className="text-xs">{[r.vehicle_type, r.manufacturer, r.vehicle_color].filter(Boolean).join(' · ') || '—'}</Td>
              <Td className="text-xs font-semibold">{r.camera_name || r.camera_code || '—'}</Td>
              <Td>{r.is_blacklisted ? <Pill tone="rose">Sổ đen</Pill> : r.is_whitelisted ? <Pill tone="emerald">Sổ trắng</Pill> : <Pill tone="sky">Thường</Pill>}</Td>
              <Td align="center" className="font-mono text-xs">{r.confidence != null ? `${Math.round(Number(r.confidence) * (Number(r.confidence) <= 1 ? 100 : 1))}%` : '—'}</Td>
              <Td className="font-mono text-xs">{fmtDateTime(r.event_time || r.created_at)}</Td>
            </Tr>
          ))}
        </TBody>
      </TableWrap>
      <Pagination offset={offset} limit={limit} total={total} count={rows.length} onOffset={setOffset} onLimit={(n) => { setLimit(n); setOffset(0); }} />
    </Panel>
  );
}

function PlateListsTab() {
  const [type, setType] = useState('all');
  const [search, setSearch] = useState('');
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ license_plate_text: '', list_type: 'blacklist', vehicle_type: '', reason: '' });
  const [saving, setSaving] = useState(false);

  const q = useApi('/ai-services/PLATE/lists', { limit: 100, offset: 0, list_type: 'all', is_active: true });
  const rows = useMemo(() => {
    const t = search.trim().toLowerCase();
    return listOf(q.data).filter((r) => {
      if (type !== 'all' && r.list_type !== type) return false;
      if (t && !`${r.license_plate_text || ''} ${r.reason || ''} ${r.note || ''}`.toLowerCase().includes(t)) return false;
      return true;
    });
  }, [q.data, type, search]);

  const submit = async () => {
    if (!form.license_plate_text.trim()) return;
    setSaving(true);
    try {
      await api.post('/ai-services/PLATE/lists', form);
      setAdding(false);
      setForm({ license_plate_text: '', list_type: 'blacklist', vehicle_type: '', reason: '' });
      q.refetch();
    } finally { setSaving(false); }
  };

  const remove = async (id) => {
    await api.del(`/ai-services/PLATE/lists/${id}`);
    q.refetch();
  };

  return (
    <Panel>
      <PanelTitle icon={ShieldAlert} title="Quản lý Sổ đen / Sổ trắng" actions={(
        <>
          <RefreshButton onClick={() => q.refetch()} loading={q.isFetching} />
          <Btn size="sm" onClick={() => setAdding(true)}><Plus size={14} />Thêm biển số</Btn>
        </>
      )} />
      <div className="flex flex-wrap gap-3">
        <TextInput icon={Search} size="sm" className="max-w-xs" value={search} onChange={(e) => setSearch(e.target.value)} onClear={() => setSearch('')} placeholder="Tìm biển số, lý do..." />
        <SelectBox size="sm" className="w-44" value={type} onChange={setType} options={[{ value: 'all', label: 'Tất cả danh sách' }, { value: 'blacklist', label: 'Sổ đen (Cảnh báo)' }, { value: 'whitelist', label: 'Sổ trắng (Ưu tiên)' }]} />
      </div>
      <TableWrap>
        <THead><Th>Biển số</Th><Th>Danh sách</Th><Th>Loại xe</Th><Th>Lý do / Ghi chú</Th><Th>Ngày tạo</Th><Th align="center">Thao tác</Th></THead>
        <TBody>
          {rows.length === 0 ? <EmptyRow colSpan={6} icon={ShieldAlert} title="Chưa có biển số trong danh sách" /> : rows.map((r) => (
            <Tr key={r.id}>
              <Td><PlateBadge plate={r.license_plate_text || r.normalized_license_plate} black={r.list_type === 'blacklist'} white={r.list_type === 'whitelist'} /></Td>
              <Td><Pill tone={r.list_type === 'blacklist' ? 'rose' : 'emerald'}>{r.list_type === 'blacklist' ? 'Sổ đen' : 'Sổ trắng'}</Pill></Td>
              <Td className="text-xs">{r.vehicle_type || '—'}</Td>
              <Td className="max-w-xs truncate text-xs text-slate-500 dark:text-slate-400">{r.reason || r.note || '—'}</Td>
              <Td className="font-mono text-xs">{fmtDateTime(r.created_at)}</Td>
              <Td align="center"><RowIconButton icon={Trash2} title="Xóa" onClick={() => remove(r.id)} /></Td>
            </Tr>
          ))}
        </TBody>
      </TableWrap>

      {adding && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={() => setAdding(false)}>
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl dark:border-slate-700 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
            <div className="mb-4 flex items-center justify-between">
              <h3 className="m-0 text-lg font-bold">Thêm biển số vào danh sách</h3>
              <button type="button" onClick={() => setAdding(false)} className="rounded p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-100"><X size={16} /></button>
            </div>
            <div className="space-y-3">
              <Field label="Biển số" required><TextInput value={form.license_plate_text} onChange={(e) => setForm((f) => ({ ...f, license_plate_text: e.target.value.toUpperCase() }))} placeholder="VD: 30A-999.99" /></Field>
              <Field label="Loại danh sách"><SelectBox value={form.list_type} onChange={(v) => setForm((f) => ({ ...f, list_type: v }))} options={[{ value: 'blacklist', label: 'Sổ đen (Cảnh báo)' }, { value: 'whitelist', label: 'Sổ trắng (Ưu tiên)' }]} /></Field>
              <Field label="Loại phương tiện"><TextInput value={form.vehicle_type} onChange={(e) => setForm((f) => ({ ...f, vehicle_type: e.target.value }))} placeholder="VD: Ô tô, Xe máy..." /></Field>
              <Field label="Lý do / Ghi chú"><TextInput value={form.reason} onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))} placeholder="Nhập lý do..." /></Field>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <Btn variant="secondary" size="sm" onClick={() => setAdding(false)}>Hủy</Btn>
              <Btn size="sm" loading={saving} onClick={submit}>Lưu</Btn>
            </div>
          </div>
        </div>
      )}
    </Panel>
  );
}

function PlateViolationsTab() {
  const casesQ = useApi('/plate-violations/cases', { limit: 20, offset: 0 });
  const catQ = useApi('/plate-violations/catalog');
  const cases = listOf(casesQ.data);
  const catalog = listOf(catQ.data);

  return (
    <div className="flex flex-col gap-4">
      <Panel>
        <PanelTitle icon={AlertOctagon} title="Hồ sơ vi phạm giao thông" actions={<RefreshButton onClick={() => casesQ.refetch()} loading={casesQ.isFetching} />} />
        <TableWrap>
          <THead><Th>Biển số</Th><Th>Lỗi vi phạm</Th><Th>Camera</Th><Th>Thời gian</Th><Th>Trạng thái</Th></THead>
          <TBody>
            {cases.length === 0 ? <EmptyRow colSpan={5} icon={AlertOctagon} title="Chưa có trường hợp vi phạm nào trong kỳ" /> : cases.map((c, i) => (
              <Tr key={c.id ?? i}>
                <Td><PlateBadge plate={c.license_plate} black /></Td>
                <Td className="font-semibold">{c.violation_title || c.violation_code || '—'}</Td>
                <Td className="text-xs">{c.camera_name || c.camera_code || '—'}</Td>
                <Td className="font-mono text-xs">{fmtDateTime(c.event_time || c.created_at)}</Td>
                <Td><Pill tone="amber">{c.status || 'Mới'}</Pill></Td>
              </Tr>
            ))}
          </TBody>
        </TableWrap>
      </Panel>

      <Panel>
        <PanelTitle icon={AlertOctagon} title={`Danh mục lỗi vi phạm (${catalog.length})`} />
        <TableWrap>
          <THead><Th>Mã lỗi</Th><Th>Mô tả lỗi vi phạm</Th><Th>Phương tiện</Th><Th align="right">Mức phạt (VND)</Th><Th align="center">Trừ điểm GPLX</Th></THead>
          <TBody>
            {catalog.length === 0 ? <EmptyRow colSpan={5} icon={AlertOctagon} title="Chưa có danh mục lỗi" /> : catalog.map((item) => (
              <Tr key={item.code}>
                <Td className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400">{item.code}</Td>
                <Td className="font-semibold">{item.title}</Td>
                <Td className="text-xs">{item.vehicle_category || '—'}</Td>
                <Td align="right" className="font-mono text-xs">{fmtNumber(item.fine_min)} – {fmtNumber(item.fine_max)} {item.currency || 'VND'}</Td>
                <Td align="center" className="font-mono font-bold text-rose-700 dark:text-rose-300">{item.gplx_points ?? 0}</Td>
              </Tr>
            ))}
          </TBody>
        </TableWrap>
      </Panel>
    </div>
  );
}

function PlateJourneyTab() {
  const [plate, setPlate] = useState('');
  const histQ = useApi('/ai-services/PLATE/history', { limit: 100, offset: 0 });
  const matches = useMemo(() => {
    const q = plate.trim().toLowerCase();
    if (!q) return [];
    return listOf(histQ.data).filter((r) => String(r.license_plate || r.plate_number || '').toLowerCase().includes(q));
  }, [histQ.data, plate]);

  return (
    <Panel>
      <PanelTitle icon={Route} title="Tra cứu lộ trình phương tiện" />
      <div className="flex flex-wrap items-center gap-2">
        <TextInput icon={Search} className="max-w-sm" value={plate} onChange={(e) => setPlate(e.target.value.toUpperCase())} onClear={() => setPlate('')} placeholder="Nhập biển số cần truy vết lộ trình..." />
        <Btn size="md" onClick={() => histQ.refetch()}><RefreshCw size={14} />Tra cứu</Btn>
      </div>
      {!plate.trim() ? (
        <div className="rounded-xl border border-dashed border-line py-12 text-center text-xs text-ink-soft">Nhập biển số phương tiện để xem lịch sử di chuyển qua các camera.</div>
      ) : matches.length === 0 ? (
        <div className="rounded-xl border border-dashed border-line py-12 text-center text-xs text-ink-soft">Không tìm thấy dấu vết di chuyển của biển số <strong>{plate}</strong>.</div>
      ) : (
        <ol className="m-0 space-y-2 border-l-2 border-brand/40 pl-4">
          {matches.map((m, i) => (
            <li key={m.id ?? i} className="rounded-xl border border-line bg-bg-muted/30 p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-ink">{m.camera_name || m.camera_code || 'Camera'}</span>
                <span className="font-mono text-ink-soft">{fmtDateTime(m.event_time || m.created_at)}</span>
              </div>
              <div className="mt-1"><PlateBadge plate={m.license_plate || m.plate_number} /></div>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

function PlateStatisticsTab() {
  const stQ = useApi('/ai-services/PLATE/statistics', { plate_recognition: 'detected' });
  const data = unwrap(stQ.data) ?? {};
  const cams = Array.isArray(data.available_cameras) ? data.available_cameras : [];
  const hourly = Array.isArray(data.hourly_counts) ? data.hourly_counts : Array.isArray(data.timeline) ? data.timeline : [];

  return (
    <div className="flex flex-col gap-4">
      <Panel>
        <PanelTitle icon={BarChart3} title="Thống kê lưu lượng phương tiện" actions={<RefreshButton onClick={() => stQ.refetch()} loading={stQ.isFetching} />} />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            ['Tổng lượt xe', data.total_vehicles ?? data.total ?? 0],
            ['Camera đang giám sát', cams.length],
            ['Camera trực tuyến', cams.filter((c) => String(c.status).toUpperCase() === 'ONLINE').length],
            ['Cảnh báo sổ đen', data.blacklisted_count ?? 0],
          ].map(([label, val]) => (
            <div key={label} className="rounded-xl border border-line bg-bg-muted/40 p-3.5">
              <div className="text-xs font-semibold text-ink-soft">{label}</div>
              <div className="mt-1 font-mono text-xl font-bold text-ink">{fmtNumber(val)}</div>
            </div>
          ))}
        </div>
        {hourly.length > 0 && (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hourly}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#94a3b8" opacity={0.25} />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip />
                <Bar dataKey="count" name="Số phương tiện" fill="#0284c7" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        <TableWrap>
          <THead><Th>Camera</Th><Th>Mã</Th><Th>Khu vực</Th><Th>Trạng thái</Th><Th align="right">Lưu lượng</Th></THead>
          <TBody>
            {cams.length === 0 ? <EmptyRow colSpan={5} icon={Camera} title="Chưa có dữ liệu camera thống kê" /> : cams.slice(0, 20).map((c) => (
              <Tr key={c.id || c.code}>
                <Td className="font-semibold">{c.name || c.code}</Td>
                <Td className="font-mono text-xs text-slate-500 dark:text-slate-400">{c.code}</Td>
                <Td className="text-xs">{c.area_name || '—'}</Td>
                <Td><Pill tone={String(c.status).toUpperCase() === 'ONLINE' ? 'emerald' : 'rose'}>{c.status || 'OFFLINE'}</Pill></Td>
                <Td align="right" className="font-mono font-bold text-sky-700 dark:text-sky-400">{c.flow_rate ?? 0}</Td>
              </Tr>
            ))}
          </TBody>
        </TableWrap>
      </Panel>
    </div>
  );
}

export default function PlatePage() {
  const [sp, setSp] = useSearchParams();
  const active = TABS.some((t) => t.id === sp.get('tab')) ? sp.get('tab') : 'history';
  const setTab = (id) => setSp({ tab: id }, { replace: true });

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <nav role="tablist" className="inline-flex max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-slate-700/80 dark:bg-slate-800/80">
        {TABS.map((t) => {
          const on = active === t.id;
          return (
            <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => setTab(t.id)}
              className={clsx('flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-1.5 text-sm transition-all',
                on ? 'border-brand bg-sky-50 font-semibold text-sky-700 dark:text-sky-400 shadow-sm dark:bg-sky-500/10' : 'border-transparent font-medium text-slate-500 hover:bg-slate-200/50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700/50 dark:hover:text-slate-100')}>
              <t.icon size={15} className={on ? 'text-sky-700 dark:text-sky-400' : 'text-slate-500 dark:text-slate-400'} />{t.label}
            </button>
          );
        })}
      </nav>
      {active === 'history' && <PlateHistoryTab />}
      {active === 'blacklist' && <PlateListsTab />}
      {active === 'violations' && <PlateViolationsTab />}
      {active === 'journey' && <PlateJourneyTab />}
      {active === 'statistics' && <PlateStatisticsTab />}
    </div>
  );
}
