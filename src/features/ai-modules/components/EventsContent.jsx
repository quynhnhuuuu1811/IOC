// Lịch sử nhận diện chung cho module chưa có màn riêng hoặc mã module lạ (bản gốc: EventsContent trong AIModuleDetail).
import { useMemo, useState } from 'react';
import { History, Search, Filter, Calendar, RotateCcw, Activity, Eye } from 'lucide-react';
import { useApi, listOf } from '@/lib/api';
import { ExportButton, FilterLabel, TextInput, TableWrap, THead, Th, TBody, Tr, Td } from './kit';
import { RangeTabs, useTimeRange, dDate, dTime, exportCsv } from './history';

const pick = (o, keys) => { for (const k of keys) { const v = o?.[k]; if (v != null && v !== '') return v; } return null; };
const timeOf = (e) => pick(e, ['event_time', 'access_time', 'created_at', 'timestamp']);
const DASH = '—';

export default function EventsContent({ code, moduleId, title = 'Lịch sử nhận diện' }) {
  const histQ = useApi(code ? `/ai-services/${encodeURIComponent(code)}/history` : null, { limit: 20, offset: 0 }, { retry: false });
  const hist = listOf(histQ.data);
  const evQ = useApi(histQ.isSuccess && !hist.length && moduleId ? '/events' : null, { ai_module_id: moduleId, limit: 20 }, { retry: false });
  const events = hist.length ? hist : listOf(evQ.data);

  const tr = useTimeRange();
  const [cam, setCam] = useState('all');
  const [q, setQ] = useState('');
  const cams = useMemo(() => {
    const m = new Map();
    for (const e of events) { const id = pick(e, ['camera_id', 'device_id', 'camera_code']); if (id && !m.has(String(id))) m.set(String(id), pick(e, ['camera_name', 'device_name']) || id); }
    return [...m.entries()].map(([id, name]) => ({ id, name }));
  }, [events]);
  const rows = useMemo(() => events.filter((e) => {
    const t = timeOf(e);
    if (tr.range.from || tr.range.to) { if (!t || Number.isNaN(new Date(t).getTime()) || !tr.inRange(t)) return false; }
    if (cam !== 'all' && String(pick(e, ['camera_id', 'device_id', 'camera_code']) || '') !== cam) return false;
    const s = q.toLowerCase().trim();
    if (s) {
      const hay = ['user_name', 'full_name', 'staff_name', 'employee_name', 'user_code', 'staff_code', 'employee_code', 'camera_name', 'device_name', 'camera_code', 'department_name', 'department']
        .map((k) => String(e?.[k] ?? '').toLowerCase()).join(' ');
      if (!hay.includes(s)) return false;
    }
    return true;
  }), [events, tr, cam, q]); // eslint-disable-line react-hooks/exhaustive-deps
  const dirty = q || cam !== 'all' || tr.preset !== 'today';
  const clear = () => { tr.choose('today'); setCam('all'); setQ(''); };
  const onExport = () => exportCsv(`${code || 'Module'}_Report`, ['STT', 'Ngày', 'Thời gian', 'Thiết bị', 'Mã NV', 'NV', 'Phòng ban'],
    rows.map((e, i) => [i + 1, dDate(timeOf(e)), dTime(timeOf(e)), pick(e, ['camera_name', 'camera_code', 'device_name', 'device_code', 'camera_id']) || DASH,
      pick(e, ['user_code', 'staff_code', 'employee_code']) || DASH, pick(e, ['user_name', 'full_name', 'staff_name', 'employee_name']) || DASH, pick(e, ['department_name', 'department', 'dep_name']) || DASH]));

  return (
    <div className="box-border flex w-full max-w-full flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-line dark:bg-bg-card sm:p-5">
      <div className="flex flex-col gap-3 border-b border-line pb-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line/50 pb-3">
          <div className="flex items-center gap-2.5">
            <History size={22} className="shrink-0 text-blue-600 dark:text-blue-400" />
            <h2 className="m-0 text-xl font-bold text-slate-800 dark:text-slate-100">
              {title}<span className="ml-2 text-sm font-normal text-slate-500 dark:text-slate-400">({rows.length} kết quả)</span>
            </h2>
          </div>
          <ExportButton onClick={onExport} />
        </div>
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 md:grid-cols-3">
          <div className="flex min-w-0 flex-col">
            <FilterLabel icon={Search}>Tìm kiếm</FilterLabel>
            <TextInput icon={Search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo NV, thiết bị, phòng ban..." />
          </div>
          {cams.length > 0 && (
            <div className="flex min-w-0 flex-col">
              <FilterLabel icon={Filter}>Camera</FilterLabel>
              <select value={cam} onChange={(e) => setCam(e.target.value)} aria-label="Lọc Camera"
                className="h-9 cursor-pointer rounded-lg border border-line bg-white px-2.5 py-1 text-xs font-medium text-ink focus:outline-none focus:ring-1 focus:ring-blue-500 dark:bg-bg-card">
                <option value="all">Tất cả camera</option>
                {cams.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
          )}
        </div>
        <div className="flex flex-wrap items-end justify-between gap-4 border-t border-line pt-3">
          <div className="flex min-w-0 flex-col">
            <FilterLabel icon={Calendar}>Khung thời gian</FilterLabel>
            <RangeTabs tr={tr} />
          </div>
          <div className="ml-auto flex items-center gap-2.5">
            {dirty && (
              <button type="button" onClick={clear} className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-red-500/20 bg-red-500/10 px-2.5 py-1.5 text-xs font-semibold text-red-500 transition-all hover:bg-red-500/20">
                <RotateCcw size={13} />Xóa lọc
              </button>
            )}
          </div>
        </div>
      </div>
      {rows.length > 0 ? (
        <TableWrap minWidth={1050}>
          <THead>
            <Th align="center" className="hidden w-[56px] min-w-[56px] max-w-[56px] md:table-cell">STT</Th>
            <Th className="w-[105px] min-w-[105px]">Ngày</Th>
            <Th className="w-[105px] min-w-[105px]">Thời gian</Th>
            <Th className="hidden w-[120px] min-w-[120px] md:table-cell">Thời gian phục vụ</Th>
            <Th className="hidden w-[20%] min-w-[150px] md:table-cell">Thiết bị</Th>
            <Th className="hidden w-[110px] min-w-[110px] lg:table-cell">Mã NV</Th>
            <Th className="w-[25%] min-w-[140px]">NV:</Th>
            <Th className="hidden w-[20%] min-w-[130px] lg:table-cell">Phòng ban</Th>
            <Th align="center" className="w-[80px] min-w-[80px]">Đánh giá cảm xúc</Th>
          </THead>
          <TBody>
            {rows.map((e, i) => (
              <Tr key={e.id || `${e.event_time || 'event'}-${i}`}>
                <Td align="center" className="hidden font-mono text-xs text-slate-500 dark:text-slate-400 md:table-cell">{i + 1}</Td>
                <Td className="font-mono text-xs font-medium text-slate-800 dark:text-slate-100">{dDate(timeOf(e))}</Td>
                <Td className="font-mono text-xs text-slate-600 dark:text-slate-300">{dTime(timeOf(e))}</Td>
                <Td className="hidden font-mono text-xs text-slate-600 dark:text-slate-300 md:table-cell">{pick(e, ['service_duration', 'duration', 'duration_seconds']) ?? DASH}</Td>
                <Td className="hidden break-words text-xs font-semibold text-slate-900 dark:text-slate-100 md:table-cell">{pick(e, ['camera_name', 'camera_code', 'device_name', 'device_code', 'camera_id']) || DASH}</Td>
                <Td className="hidden font-mono text-xs text-slate-500 dark:text-slate-400 lg:table-cell">{pick(e, ['user_code', 'staff_code', 'employee_code']) || DASH}</Td>
                <Td className="break-words text-xs font-semibold text-slate-900 dark:text-slate-100">{pick(e, ['user_name', 'full_name', 'staff_name', 'employee_name']) || DASH}</Td>
                <Td className="hidden break-words text-xs text-slate-600 dark:text-slate-300 lg:table-cell">{pick(e, ['department_name', 'department', 'dep_name']) || DASH}</Td>
                <Td align="center">
                  <span className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-600 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-300"><Eye size={14} /></span>
                </Td>
              </Tr>
            ))}
          </TBody>
        </TableWrap>
      ) : (
        <div className="flex flex-col items-center justify-center gap-2 p-12 text-center text-ink-soft">
          <Activity size={48} className="mb-2 text-slate-500 dark:text-slate-400" />
          <h4 className="m-0 text-base font-semibold text-ink">Chưa có sự kiện</h4>
          <p className="m-0 text-xs text-slate-500 dark:text-slate-400">Module này chưa phát hiện sự kiện nào.</p>
        </div>
      )}
    </div>
  );
}
