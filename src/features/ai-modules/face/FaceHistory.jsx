import { useEffect, useMemo, useState } from 'react';
import { History, Search, Building2, Users, Radio, MonitorSmartphone, Gauge, Camera, Fingerprint, RefreshCw, Download, Eye, ScanFace } from 'lucide-react';
import { useApi, listOf, totalOf } from '@/lib/api';
import { fmtDate, fmtTime, fmtDateTime } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import {
  Panel, PanelTitle, FilterField, KSelect, KInput, Btn, Checkbox, RangeRow, useRange, fmtHms,
  TableWrap, Th, Tr, Td, EmptyRow, LoadingRow, TablePagination, PhotoThumb, DetailList, downloadCsv,
} from './ui';
import { PhotoSearchModal } from './PhotoSearchModal';

export const PERSON_TYPES = [
  { value: 'EMPLOYEE', label: 'Nhân viên' },
  { value: 'CUSTOMER', label: 'Khách hàng' },
  { value: 'STRANGER', label: 'Người lạ / Khách vãng lai' },
  { value: 'all', label: 'Tất cả đối tượng' },
];
const SIMILARITY = [{ value: 'all', label: 'Tất cả độ tương đồng' }, { value: '70', label: '≥ 70%' }, { value: '80', label: '≥ 80%' }, { value: '85', label: '≥ 85%' }, { value: '90', label: '≥ 90%' }];

const sourceOf = (e) => (String(e.source || '').toLowerCase() === 'faceid' ? 'faceid' : 'camera');
const scorePct = (e) => {
  const s = e.score_match ?? e.similarity ?? e.search_score ?? e.score;
  if (s === null || s === undefined || s === '' || !Number.isFinite(Number(s))) return 0;
  const n = Number(s); return Math.min(n <= 1 ? n * 100 : n, 99.5);
};
const fmtScore = (e) => { const p = scorePct(e); return p === 0 ? '' : `${p.toFixed(2)}%`; };
const isMatched = (e) => scorePct(e) >= 85;

export function SourceTag({ event }) {
  const fid = sourceOf(event) === 'faceid';
  return (
    <span title={fid ? 'Thiết bị FaceID' : 'Camera AI'}
      className={`inline-flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold leading-none ${fid
        ? 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-500/30 dark:bg-violet-500/15 dark:text-violet-300'
        : 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300'}`}>
      {fid ? <Fingerprint size={10} aria-hidden /> : <Camera size={10} aria-hidden />}<span>{fid ? 'FaceID' : 'Camera'}</span>
    </span>
  );
}

export default function FaceHistory() {
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [q, setQ] = useState('');
  const [personType, setPersonType] = useState('EMPLOYEE');
  const [dept, setDept] = useState('all');
  const [source, setSource] = useState('all');
  const [device, setDevice] = useState('all');
  const [minScore, setMinScore] = useState('all');
  const [auto, setAuto] = useState(false);
  const [detail, setDetail] = useState(null);
  const [photoOpen, setPhotoOpen] = useState(false);
  const rs = useRange('today');
  const first = () => setPage(1);
  const set = (fn) => (v) => { fn(v); first(); };

  const depts = listOf(useApi('/smart-face/departments').data);
  const devData = useApi('/smart-face/devices').data ?? {};
  const devices = [
    ...(devData.cameras ?? []).map((c) => ({ value: String(c.camera_id ?? c.id), label: c.camera_name ?? c.name, code: c.camera_code, src: 'camera' })),
    ...(devData.faceid_devices ?? []).map((d) => ({ value: d.id, label: d.name ?? d.device_name, code: d.device_name, src: 'faceid' })),
  ];
  const devOptions = [{ value: 'all', label: 'Tất cả thiết bị' }, ...devices.filter((d) => source === 'all' || d.src === source)
    .map((d) => ({ value: d.value, label: `${source === 'all' ? `[${d.src === 'faceid' ? 'FaceID' : 'Camera'}] ` : ''}${d.label}${d.code && d.code !== d.label ? ` ${d.code}` : ''}` }))];

  const params = {
    limit: pageSize, offset: (page - 1) * pageSize, ...rs.range, q: q.trim() || undefined,
    department_id: dept !== 'all' ? dept : undefined, person_type: personType !== 'all' ? personType : undefined,
    min_score: minScore !== 'all' ? minScore : undefined, source: source !== 'all' ? source : undefined,
  };
  const list = useApi('/ai-services/FACE/history', params, { refetchInterval: auto ? 10000 : false });
  useEffect(first, [rs.preset]);

  // Dữ liệu ghi sẵn không đổi theo tham số → lọc thêm phía trình duyệt.
  const rows = useMemo(() => listOf(list.data).filter((e) => {
    const s = q.trim().toLowerCase();
    if (s && !`${e.user_code} ${e.user_name}`.toLowerCase().includes(s)) return false;
    if (personType !== 'all' && e.person_type_name && e.person_type_name !== personType) return false;
    if (dept !== 'all' && String(e.department_id) !== dept) return false;
    if (source !== 'all' && sourceOf(e) !== source) return false;
    if (device !== 'all') {
      const d = devices.find((x) => x.value === device);
      if (d?.src === 'faceid' ? e.device_name !== d.code : e.camera_id !== device) return false;
    }
    if (minScore !== 'all' && !(scorePct(e) >= Number(minScore))) return false;
    return true;
  }), [list.data, q, personType, dept, source, device, minScore]); // eslint-disable-line react-hooks/exhaustive-deps

  const showDept = personType === 'EMPLOYEE' || personType === 'all';
  const cols = showDept ? 9 : 8;

  const exportCsv = () => downloadCsv(`lich-su-nhan-dien-${Date.now()}.csv`,
    ['STT', 'Ngày', 'Giờ', 'Nguồn nhận diện', 'Thiết bị nhận diện', 'Mã', 'Họ tên', 'Phòng ban', 'Độ tương đồng'],
    rows.map((e, i) => [i + 1, fmtDate(e.access_time), fmtTime(e.access_time), sourceOf(e) === 'faceid' ? 'Thiết bị FaceID' : 'Camera AI',
      e.camera_name || e.device_name, e.user_code, e.user_name, e.department_name, fmtScore(e)]));

  return (
    <Panel>
      <div className="flex flex-col gap-3.5 border-b border-line pb-4">
        <PanelTitle icon={History} title="Lịch sử nhận diện" iconClass="text-[#0284c7] dark:text-sky-400" />
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          <FilterField icon={Search} label="Tìm kiếm"><KInput value={q} onChange={set(setQ)} placeholder="Nhập mã / tên nhân viên" /></FilterField>
          <FilterField icon={Building2} label="Phòng ban">
            <KSelect value={dept} onChange={set(setDept)} disabled={!showDept} title="Phòng ban"
              options={[{ value: 'all', label: 'Tất cả phòng ban' }, ...depts.map((d) => ({ value: String(d.id), label: d.name || d.code }))]} />
          </FilterField>
          <FilterField icon={Users} label="Đối tượng"><KSelect value={personType} onChange={set(setPersonType)} options={PERSON_TYPES} title="Lọc theo loại đối tượng" /></FilterField>
          <FilterField icon={Radio} label="Nguồn nhận diện">
            <KSelect value={source} onChange={(v) => { setSource(v); setDevice('all'); first(); }} title="Lọc theo nguồn nhận diện"
              options={[{ value: 'all', label: 'Tất cả nguồn' }, { value: 'camera', label: 'Camera AI' }, { value: 'faceid', label: 'Thiết bị FaceID' }]} />
          </FilterField>
          <FilterField icon={MonitorSmartphone} label="Thiết bị nhận diện"><KSelect value={device} onChange={set(setDevice)} options={devOptions} title="Lọc theo thiết bị nhận diện" /></FilterField>
          <FilterField icon={Gauge} label="Độ tương đồng"><KSelect value={minScore} onChange={set(setMinScore)} options={SIMILARITY} title="Độ tương đồng" /></FilterField>
        </div>
        <RangeRow state={rs}>
          <Btn icon={Camera} onClick={() => setPhotoOpen(true)} title="Tìm kiếm bằng ảnh">Tìm bằng ảnh</Btn>
          <Checkbox checked={auto} onChange={setAuto} label="Tự động cập nhật" />
          <Btn icon={Download} onClick={exportCsv} disabled={!rows.length}>Xuất báo cáo</Btn>
          <Btn icon={RefreshCw} onClick={() => list.refetch()} title="Làm mới"><span>Làm mới</span></Btn>
        </RangeRow>
      </div>

      <TableWrap>
        <thead><tr>
          <Th align="center" className="w-11">STT</Th>
          <Th className="w-[100px]">Thời gian</Th>
          <Th>Thiết bị nhận diện</Th>
          <Th className="w-[84px]">Mã NV</Th>
          <Th>Họ tên</Th>
          {showDept && <Th>Phòng ban</Th>}
          <Th align="center" className="w-[96px]" title="Mức độ tương đồng với ảnh tìm kiếm">Tương đồng</Th>
          <Th align="center" className="w-[74px]">Hình ảnh</Th>
          <Th align="center" className="w-[68px]">Thao tác</Th>
        </tr></thead>
        <tbody>
          {list.isLoading ? <LoadingRow colSpan={cols} /> : rows.length === 0 ? (
            <EmptyRow colSpan={cols} icon={ScanFace} title={q ? 'Không tìm thấy sự kiện khuôn mặt phù hợp' : 'Chưa có sự kiện nhận diện nào'} />
          ) : rows.map((e, i) => (
            <Tr key={e.id ?? i}>
              <Td align="center" className="font-mono tabular-nums text-slate-400 dark:text-slate-500">{(page - 1) * pageSize + i + 1}</Td>
              <Td>
                <div className="flex flex-col leading-tight whitespace-nowrap">
                  <span className="font-mono font-semibold text-slate-800 dark:text-slate-100">{fmtHms(e.access_time)}</span>
                  <span className="font-mono text-[11px] text-slate-400 dark:text-slate-500">{fmtDate(e.access_time)}</span>
                </div>
              </Td>
              <Td>
                <div className="flex items-center gap-1.5 min-w-0">
                  <SourceTag event={e} />
                  <span className="truncate font-semibold text-slate-800 dark:text-slate-100" title={e.device_label || e.camera_name || e.device_name || ''}>
                    {e.device_label || e.camera_name || e.device_name || '—'}
                  </span>
                </div>
              </Td>
              <Td className="font-mono font-semibold text-[#0284c7] dark:text-sky-400 whitespace-nowrap">{e.user_code || '—'}</Td>
              <Td className="font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">{e.user_name || '—'}</Td>
              {showDept && (
                <Td className="text-slate-600 dark:text-slate-300">
                  <span className="block truncate" title={e.department_name || e.dep_name || ''}>
                    {e.department_name || e.dep_name || '—'}
                  </span>
                </Td>
              )}
              <Td align="center">
                <span className={`font-mono font-bold tabular-nums ${isMatched(e) ? 'text-[#0c7237] dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                  {fmtScore(e) || '—'}
                </span>
              </Td>
              <Td align="center">
                <PhotoThumb src={e.image} alt={e.user_name || 'Ảnh chụp'} title="Ảnh chụp" className="mx-auto h-9 w-12 rounded-md" />
              </Td>
              <Td align="center">
                <button type="button" onClick={() => setDetail(e)} title="Xem chi tiết" aria-label="Xem chi tiết"
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200/80 bg-slate-50 text-slate-600 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 transition-colors cursor-pointer"><Eye size={14} /></button>
              </Td>
            </Tr>
          ))}
        </tbody>
      </TableWrap>
      <TablePagination page={page} pageSize={pageSize} total={totalOf(list.data)} onChange={setPage}
        onPageSize={(s) => { setPageSize(s); first(); }} unit="sự kiện" />

      <Modal open={!!detail} onClose={() => setDetail(null)} title="Chi tiết sự kiện nhận diện khuôn mặt" size="lg">
        {detail && <FaceEventDetail event={detail} />}
      </Modal>
      <PhotoSearchModal open={photoOpen} onClose={() => setPhotoOpen(false)} endpoint="/smart-face/search-events"
        title="Tìm kiếm bằng ảnh" subtitle="Tải lên ảnh khuôn mặt để tra cứu lịch sử sự kiện nhận diện" extra={rs.range} />
    </Panel>
  );
}

function FaceEventDetail({ event: e }) {
  return (
    <div className="space-y-4">
      <div>
        <h3 className="mb-2 text-sm font-bold text-slate-800 dark:text-ink">Đối sánh khuôn mặt (Mẫu đăng ký vs Thực tế)</h3>
        <div className="grid grid-cols-2 gap-3">
          {[['Ảnh mẫu đăng ký', e.registered_image, 'Chưa có ảnh mẫu'], ['Ảnh nhận diện thực tế', e.image, 'Không có ảnh chụp']].map(([label, src, none]) => (
            <figure key={label} className="rounded-xl border border-slate-200 p-2 dark:border-line">
              {src ? <img src={src} alt={label} className="aspect-square w-full rounded-lg bg-slate-900 object-cover" />
                : <div className="flex aspect-square items-center justify-center rounded-lg bg-slate-100 text-xs text-slate-400 dark:bg-slate-800">{none}</div>}
              <figcaption className="mt-1.5 text-center text-xs font-semibold text-slate-500">{label}</figcaption>
            </figure>
          ))}
        </div>
      </div>
      <DetailList items={[
        ['Thời gian', fmtDateTime(e.access_time)],
        ['Thiết bị nhận diện', <span key="d" className="inline-flex items-center gap-2"><SourceTag event={e} />{e.camera_name || e.device_name}</span>],
        ['Mã NV', e.user_code], ['Họ tên', e.user_name], ['Phòng ban', e.department_name || '—'],
        ['Đối tượng', PERSON_TYPES.find((p) => p.value === e.person_type_name)?.label ?? e.person_type_name],
        ['Hướng', e.direction === 'IN' ? 'Vào' : e.direction === 'OUT' ? 'Ra' : '—'],
        ['Độ tương đồng', <span key="s" className={isMatched(e) ? 'font-semibold text-emerald-600' : 'font-semibold text-rose-600'}>{fmtScore(e) || '—'}</span>],
      ]} />
    </div>
  );
}
