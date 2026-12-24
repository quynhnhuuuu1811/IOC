import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { ClipboardCheck, Eye, FileVideo, ScanFace } from 'lucide-react';
import clsx from 'clsx';
import { EmptyState } from '@/components/ui/EmptyState';
import { Dialog, Note } from '../components/Dialog';
import { Face } from '../components/faces';
import { SearchFilter, SelectFilter } from '../components/filters';
import { PER_PAGE, Pager } from '../components/Pager';
import { AreaFilter, CenterFilter, ExamFilter, RangeFilters, SearchForm, StageFilter } from '../components/SearchForm';
import { useSearchView } from '../components/useSearchView';
import { VideoDialog } from '../components/VideoDialog';
import { ACTION_CELL, ACTION_HEAD, Action, ExportButton, IconButton, Info, ListHeader, NameLink, PANEL, Pill, PressArea, ROW_FACE, TABLE, TABLE_BODY, TABLE_HEAD, TABLE_ROW } from '../components/parts';
import { notify } from '../components/Toast';
import { DEVICE_TYPES, STAGES, TURN_STATE } from '../data/mockData';
import { logExport, useExamData } from '../data/examStore';
import { exportHistory } from '../data/historySheet';
import { cameraOf, emptyView, historyOf, isBlurred, isLowScore, isRecognized, placeOf, scoreText, turnFilter } from '../data/turns';
import { examPath } from '../examNavigation';
import sampleVideo from '../assets/video-minh-hoa.mp4';

/** Màn dưới 1400px: thu lề giữa các cột để 10 cột vừa khung ở màn 1280 */
const TIGHT = 'max-[1399px]:[&_td:not(:first-child):not(:last-child)]:!px-1 max-[1399px]:[&_th:not(:first-child):not(:last-child)]:!px-1';

const initialView = (db) => ({ ...emptyView(db), device: '', cameraId: '', state: '' });
const NO_VIDEO = 'Thiết bị Face không có video ghi lại';

export default function HistoryScreen({ page }) {
  const db = useExamData();
  const [params] = useSearchParams();
  const start = () => {
    const area = db.areas.find((a) => a.id === params.get('khu-vuc')); // mở từ Dashboard
    const view = initialView(db);
    return params.has('tu') && { ...view, from: params.get('tu'), to: params.get('den') ?? view.to, centerId: area?.centerId ?? params.get('co-so') ?? '', areaId: area?.id ?? '' };
  };
  const form = useSearchView('history', initialView(db), start());
  const { view, draft, edit } = form;
  const [dialog, setDialog] = useState(null); // { type: 'detail' | 'video', row }

  const all = useMemo(() => historyOf(db).filter(isRecognized), [db]);
  const rows = useMemo(() => {
    const fits = turnFilter(view);
    return all.filter((r) => fits(r) && (!view.device || r.device === view.device) && (!view.cameraId || r.turn.cameraId === view.cameraId) && (!view.state || r.stateKey === view.state));
  }, [all, view]);
  const areas = db.areas.filter((a) => !draft.centerId || a.centerId === draft.centerId);
  const devices = [...db.cameras, ...db.terminals].filter((c) => (!draft.device || (c.device ?? 'camera') === draft.device) && (draft.areaId ? c.areaId === draft.areaId : !draft.centerId || areas.some((a) => a.id === c.areaId)));
  const now = Math.min(view.page, Math.max(1, Math.ceil(rows.length / PER_PAGE)));
  const first = (now - 1) * PER_PAGE;
  const close = () => setDialog(null);
  const download = () => {
    exportHistory(rows);
    logExport({ name: 'Lịch sử nhận diện' }, rows.length, 'lượt thi');
    notify(`Đã xuất ${rows.length} lượt thi ra Excel.`);
  };

  return (
    <>
      <section className={clsx(PANEL, 'min-w-0 overflow-hidden')} aria-label="Lịch sử nhận diện">
        <ListHeader icon={ScanFace} title={`Danh sách lượt thi (${rows.length})`} />
        <SearchForm form={form} actions={<ExportButton empty={rows.length ? null : 'Chưa có lượt thi để xuất.'} onClick={download} />} moreKeys={['centerId', 'examId', 'stage', 'areaId', 'device', 'cameraId']} moreCols="lg:grid-cols-4" more={(
          <>
            <CenterFilter form={form} />
            <AreaFilter form={form} />
            <ExamFilter form={form} />
            <StageFilter form={form} />
            <SelectFilter label="Loại thiết bị" value={draft.device} onChange={(device) => edit({ device, cameraId: '' })} options={Object.entries(DEVICE_TYPES)} />
            <SelectFilter label="Thiết bị" value={draft.cameraId} onChange={(cameraId) => edit({ cameraId })} options={devices.map((c) => [c.id, `${c.id}, ${c.name.toLowerCase()}`])} />
          </>
        )}>
          <SearchFilter label="SBD/tên thí sinh" value={draft.query} onChange={(query) => edit({ query })} placeholder="SBD, họ tên" />
          <RangeFilters form={form} />
          <SelectFilter label="Trạng thái" value={draft.state} onChange={(state) => edit({ state })} options={Object.entries(TURN_STATE).map(([k, x]) => [k, x.label])} />
        </SearchForm>
        {!rows.length ? <EmptyState icon={ScanFace} title="Không có lượt thi nào" description="Mở rộng khoảng thời gian hoặc bỏ bớt bộ lọc." /> : (
          <>
            <div className="overflow-x-auto">
              <table className={clsx(TABLE, TIGHT)}>
                <thead className={TABLE_HEAD}><tr>
                  {['STT', 'SBD', 'Thí sinh', 'Kỳ thi', 'Khu vực', 'Thiết bị', 'Ngày giờ', 'Trạng thái', 'Ảnh', 'Thao tác'].map((h) => <th key={h} scope="col" className={clsx('whitespace-nowrap', h === 'Ảnh' && '!text-center', h === 'Thao tác' && ACTION_HEAD)}>{h}</th>)}
                </tr></thead>
                <tbody className={TABLE_BODY}>
                  {rows.slice(first, first + PER_PAGE).map((row, i) => (
                    <tr key={row.turn.id} className={TABLE_ROW}>
                      <td className="tabular-nums text-slate-500 dark:text-ioc-muted">{first + i + 1}</td>
                      <td className="font-mono font-semibold tabular-nums text-slate-900 dark:text-ioc-text">{row.reg.sbd}</td>
                      <td className="whitespace-nowrap font-semibold"><NameLink to={`${examPath('thi-sinh')}/${row.person.id}?ky=${row.exam.id}`} state={{ fromList: true, backLabel: page.label }} title="Xem thông tin thí sinh">{row.person.name}</NameLink></td>
                      <td className="whitespace-nowrap text-slate-900 dark:text-ioc-text">{row.exam.name}</td>
                      <td className="whitespace-nowrap text-slate-800 dark:text-ioc-text">{row.area?.name ?? 'Không rõ'}<span className="block text-xs font-medium text-slate-500 dark:text-ioc-muted">{row.center?.name}{row.turn.actualAreaId ? '' : ', dự kiến'}</span></td>
                      <td className="whitespace-nowrap">{row.turn.cameraId ? <code className="inline-block rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">{row.turn.cameraId}</code> : <span className="text-slate-500 dark:text-ioc-muted">Chưa có</span>}</td>
                      <td className="whitespace-nowrap font-mono tabular-nums text-slate-700 dark:text-ioc-text">{row.when.split(' ').map((part, n) => <span key={part} className={clsx('block', n > 0 && 'text-slate-500 dark:text-ioc-muted')}>{part}</span>)}</td>
                      <td><Pill tone={row.state.tone}>{row.state.label}</Pill></td>
                      <td>
                        <PressArea onClick={() => setDialog({ type: 'detail', row })} aria-label={`Phóng to ảnh ${row.person.name}`} className="mx-auto block rounded-md">
                          <Face photo={row.turn.capture} blur={isBlurred(row)} alt="" variant="camera" className={ROW_FACE} />
                        </PressArea>
                      </td>
                      <td className={ACTION_CELL}><span className="flex gap-1.5">
                        <IconButton icon={Eye} label={`Xem chi tiết ${row.person.name}`} onClick={() => setDialog({ type: 'detail', row })} />
                        <IconButton icon={FileVideo} label={`Xem video ${row.person.name}`} reason={!row.turn.at ? 'Thí sinh chưa được nhận diện' : row.device === 'face' ? NO_VIDEO : null} onClick={() => setDialog({ type: 'video', row })} />
                      </span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pager noun="lượt thi" page={now} total={rows.length} onChange={form.goTo} />
          </>
        )}
      </section>
      {dialog?.type === 'detail' && <RecordDialog row={dialog.row} onClose={close} />}
      {dialog?.type === 'video' && <RecordVideo row={dialog.row} onClose={close} />}
    </>
  );
}

/* ---------- Hộp thoại ---------- */

/** Chi tiết một lần nhận diện: ảnh camera chụp ở bên trái, thông tin ở bên phải */
function RecordDialog({ row, onClose }) {
  const { turn, reg, person, exam, planned, file } = row;
  const openCase = file && file.status !== 'da_ket_luan';
  return (
    <Dialog size="2xl" icon={ScanFace} title={person.name} description={`SBD ${reg.sbd}, ${exam.name}`} onClose={onClose}>
      <div className="grid items-start gap-8 md:grid-cols-[20rem_minmax(0,1fr)] xl:grid-cols-[22.86rem_minmax(0,1fr)]">
        <figure className="mx-auto w-full max-w-[22.86rem]">
          <Face photo={turn.capture} blur={isBlurred(row)} alt={turn.capture ? `Ảnh nhận diện của ${person.name}` : 'Chưa có ảnh nhận diện'} variant="camera" className="aspect-square w-full !rounded-xl" />
          <figcaption className="mt-3 text-center text-xs font-medium text-ink-soft">{turn.capture ? 'Ảnh nhận diện' : 'Chưa có ảnh nhận diện'}</figcaption>
        </figure>
        <dl className="grid content-start gap-x-8 gap-y-5 sm:grid-cols-2">
          <Info label={turn.at ? 'Ngày giờ' : 'Ngày thi'}><span className="tabular-nums">{row.when}</span></Info>
          <Info label="Trạng thái"><Pill tone={row.state.tone}>{row.state.label}</Pill></Info>
          <Info label="Số CCCD"><span className="tabular-nums">{person.cccd}</span></Info>
          <Info label="Phần thi">{STAGES[turn.stage].name}</Info>
          <Info label={turn.actualAreaId ? 'Khu vực' : 'Khu vực dự kiến'}>{placeOf(row)}</Info>
          <Info label="Thiết bị">{cameraOf(row)}</Info>
          {row.reason && <Info label="Lý do hậu kiểm">{row.reason}</Info>}
          <Info label="Ngưỡng điểm" bad={row.stateKey === 'failed' && isLowScore(turn)}><span className="tabular-nums">{scoreText(turn)}</span></Info>
          {file?.result && <Info label="Kết luận hậu kiểm">{file.result}</Info>}
        </dl>
      </div>
      {planned && <Note tone="warning">Thí sinh được xếp ở {planned.name}, nhưng thiết bị ghi nhận ở {row.area.name}.</Note>}
      {openCase && (
        <div className="flex justify-end border-t border-slate-200 pt-4 dark:border-ioc-border">
          <Action icon={ClipboardCheck} tone="primary" to={`${examPath('hau-kiem')}/${file.num}`} state={{ from: examPath('theo-doi-nhan-dien') }}>Mở hồ sơ hậu kiểm</Action>
        </div>
      )}
    </Dialog>
  );
}

/** Chưa nối kho ghi hình nên mọi lượt dùng chung một đoạn video, nhận diện ở giây thứ 4. */
const RecordVideo = ({ row, onClose }) => (
  <VideoDialog src={sampleVideo} startAt={row.turn.at - 4000} onClose={onClose} description={`${row.person.name}, SBD ${row.reg.sbd}, ${row.turn.cameraId ?? 'không rõ camera'}, ${placeOf(row)}`} />
);
