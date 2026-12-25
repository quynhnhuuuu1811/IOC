// Lịch Sử Nhận Dạng Âm Thanh (bản gốc: SpeechToTextHistory): lọc từ khóa, trạng thái, ngày; đồng bộ VoiceHub; xem chi tiết.
import { useMemo, useState } from 'react';
import { History, Search, Filter, Calendar, RefreshCw, Eye, AudioLines } from 'lucide-react';
import { useApi, listOf, totalOf, useApiMutation } from '@/lib/api';
import {
  Panel, PanelTitle, Field, TextInput, SelectBox, Btn, RefreshButton, AutoRefreshToggle,
  TableWrap, THead, Th, TBody, Tr, Td, EmptyRow, Pill, Pagination, RowIconButton,
} from '../components/kit';
import { dDate, dTime } from '../components/history';
import { STT, STATUS_LABEL, statusPill, fmtDuration, SENTIMENT } from './stt';
import SpeechToTextDetailModal from './SpeechToTextDetailModal';

const STATUS_OPTS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'pending', label: STATUS_LABEL.pending },
  { value: 'processing', label: STATUS_LABEL.processing },
  { value: 'completed', label: STATUS_LABEL.completed },
  { value: 'failed', label: STATUS_LABEL.failed },
  { value: 'sync_failed', label: STATUS_LABEL.sync_failed },
];

export default function SpeechToTextHistory() {
  const [keyword, setKeyword] = useState('');
  const [status, setStatus] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [autoRefresh, setAutoRefresh] = useState(false);
  const [limit, setLimit] = useState(20);
  const [offset, setOffset] = useState(0);
  const [detail, setDetail] = useState(null);
  const [notice, setNotice] = useState('');

  const q = useApi(STT.histories, { limit, offset, ...(status ? { status } : {}), ...(keyword ? { keyword } : {}) }, { refetchInterval: autoRefresh ? 15000 : false });
  const syncMut = useApiMutation('POST', STT.sync, { invalidate: ['/stt/'] });

  const allRows = listOf(q.data);
  const rows = useMemo(() => allRows.filter((r) => {
    if (status && r.status !== status) return false;
    if (keyword) {
      const k = keyword.toLowerCase();
      const hay = `${r.title || ''} ${r.file_name || ''} ${r.staff_name || ''} ${r.branch_name || ''}`.toLowerCase();
      if (!hay.includes(k)) return false;
    }
    if (fromDate && r.created_at && dDate(r.created_at) < fromDate) return false;
    if (toDate && r.created_at && dDate(r.created_at) > toDate) return false;
    return true;
  }), [allRows, status, keyword, fromDate, toDate]);

  const total = totalOf(q.data) || rows.length;

  const handleSync = async () => {
    setNotice('');
    try {
      await syncMut.mutateAsync({});
      setNotice('Đã đồng bộ dữ liệu từ VoiceHub.');
      q.refetch();
    } catch (e) {
      setNotice(e.message || 'Không thể đồng bộ VoiceHub.');
    }
  };

  return (
    <Panel>
      <PanelTitle
        icon={History}
        title="Lịch Sử Nhận Dạng Âm Thanh"
        actions={(
          <>
            <AutoRefreshToggle checked={autoRefresh} onChange={setAutoRefresh} />
            <Btn variant="soft" size="sm" onClick={handleSync} loading={syncMut.isPending}>
              <RefreshCw size={14} /><span>Đồng bộ VoiceHub</span>
            </Btn>
            <RefreshButton onClick={() => q.refetch()} loading={q.isFetching} />
          </>
        )}
      />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field icon={Search} label="Tìm kiếm">
          <TextInput icon={Search} size="sm" value={keyword} onChange={(e) => { setKeyword(e.target.value); setOffset(0); }} onClear={() => setKeyword('')} placeholder="Tên file, nhân viên, cửa hàng..." />
        </Field>
        <Field icon={Filter} label="Trạng thái">
          <SelectBox size="sm" value={status} onChange={(v) => { setStatus(v); setOffset(0); }} options={STATUS_OPTS} />
        </Field>
        <Field icon={Calendar} label="Từ ngày">
          <TextInput size="sm" type="date" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </Field>
        <Field icon={Calendar} label="Đến ngày">
          <TextInput size="sm" type="date" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </Field>
      </div>

      {notice && <div className="rounded-xl border border-brand/20 bg-brand/5 px-3.5 py-2 text-xs font-semibold text-sky-700 dark:text-sky-400">{notice}</div>}

      <TableWrap minWidth="880px">
        <THead>
          <Th align="center">STT</Th>
          <Th>Tên file / Tiêu đề</Th>
          <Th>Nhân viên</Th>
          <Th>Cửa hàng</Th>
          <Th>Trạng thái</Th>
          <Th>Thời lượng</Th>
          <Th>Cảm xúc / Điểm</Th>
          <Th>Thời gian</Th>
          <Th align="center">Chi tiết</Th>
        </THead>
        <TBody>
          {rows.length === 0 ? (
            <EmptyRow colSpan={9} icon={AudioLines} title="Chưa có lịch sử nhận dạng âm thanh" description="Thử thay đổi bộ lọc hoặc tải lên file audio mới ở tab Phân tích hội thoại." />
          ) : rows.map((r, i) => (
            <Tr key={r.id ?? i} onClick={() => setDetail(r)}>
              <Td align="center" className="font-mono text-xs text-slate-500 dark:text-slate-400">{offset + i + 1}</Td>
              <Td className="max-w-[240px] truncate font-semibold">{r.title || r.file_name || r.original_filename || '—'}</Td>
              <Td>{r.staff_name || '—'}</Td>
              <Td>{r.branch_name || '—'}</Td>
              <Td><Pill tone={statusPill(r.status)}>{STATUS_LABEL[r.status] ?? r.status ?? '—'}</Pill></Td>
              <Td className="font-mono text-xs">{fmtDuration(r.duration_seconds ?? r.duration)}</Td>
              <Td className="text-xs">
                {r.total_score != null ? <span className="font-mono font-bold text-sky-700 dark:text-sky-400">{r.total_score}đ</span> : null}
                {r.sentiment ? <span className="ml-1.5 text-slate-500 dark:text-slate-400">{SENTIMENT[r.sentiment] ?? r.sentiment}</span> : (r.total_score == null ? '—' : null)}
              </Td>
              <Td className="font-mono text-xs">{r.created_at ? `${dDate(r.created_at)} ${dTime(r.created_at)}` : '—'}</Td>
              <Td align="center" onClick={(e) => e.stopPropagation()}>
                <RowIconButton icon={Eye} title="Xem chi tiết" onClick={() => setDetail(r)} />
              </Td>
            </Tr>
          ))}
        </TBody>
      </TableWrap>

      <Pagination offset={offset} limit={limit} total={total} count={rows.length} onOffset={setOffset} onLimit={(n) => { setLimit(n); setOffset(0); }} />
      <SpeechToTextDetailModal item={detail} onClose={() => setDetail(null)} />
    </Panel>
  );
}
