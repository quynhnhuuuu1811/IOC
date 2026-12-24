import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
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
import { ACTION_CELL, ACTION_HEAD, FOCUS, IconButton, Info, PANEL, Pill, TABLE_HEAD } from '../components/parts';
import { notify } from '../components/Toast';
import { STAGES } from '../data/mockData';
import { logExport, useExamData } from '../data/examStore';
import { exportHistory } from '../data/historySheet';
import { TURN_KINDS, TURN_STATE, cameraOf, emptyView, historyOf, isBlurred, isLowScore, placeOf, scoreText, turnFilter } from '../data/turns';
import { examPath } from '../examNavigation';
import sampleVideo from '../assets/video-minh-hoa.mp4';

/** Trong bảng, tiêu đề cột đã ghi Loại nhận diện nên bỏ phần chữ lặp lại cho gọn: Thành công, Không thành công, Sai khu vực */
const shortKind = (kind) => (kind ? kind.replace(/^Nhận diện (.)/, (_, c) => c.toUpperCase()) : '—');

/** Màn dưới 1400px: thu lề giữa các cột để 11 cột vừa khung ở màn 1280 */
const TIGHT = 'max-[1399px]:[&_td:not(:first-child):not(:last-child)]:!px-1.5 max-[1399px]:[&_th:not(:first-child):not(:last-child)]:!px-1.5';

const initialView = (db) => ({ ...emptyView(db), cameraId: '', kind: '', state: '' });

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

  const all = useMemo(() => historyOf(db), [db]);
  const rows = useMemo(() => {
    const fits = turnFilter(view);
    return all.filter((r) => fits(r) && (!view.cameraId || r.turn.cameraId === view.cameraId) && (!view.kind || r.kind === view.kind) && (!view.state || r.stateKey === view.state));
  }, [all, view]);
  const areas = db.areas.filter((a) => !draft.centerId || a.centerId === draft.centerId);
  const cameras = db.cameras.filter((c) => (draft.areaId ? c.areaId === draft.areaId : !draft.centerId || areas.some((a) => a.id === c.areaId)));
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
      <SearchForm form={form} onExport={download} canExport={rows.length > 0} moreKeys={['centerId', 'examId', 'stage', 'areaId', 'cameraId', 'kind']} more={(
        <>
          <CenterFilter form={form} />
          <ExamFilter form={form} />
          <StageFilter form={form} />
          <AreaFilter form={form} />
          <SelectFilter label="Camera" value={draft.cameraId} onChange={(cameraId) => edit({ cameraId })} options={cameras.map((c) => [c.id, `${c.id}, ${c.name.toLowerCase()}`])} />
          <SelectFilter label="Loại nhận diện" value={draft.kind} onChange={(kind) => edit({ kind })} options={TURN_KINDS.map((k) => [k, k])} />
        </>
      )}>
        <SearchFilter label="SBD/tên thí sinh" value={draft.query} onChange={(query) => edit({ query })} placeholder="SBD, họ tên, CCCD" />
        <RangeFilters form={form} />
        <SelectFilter label="Trạng thái" value={draft.state} onChange={(state) => edit({ state })} options={Object.entries(TURN_STATE).map(([k, x]) => [k, x.label])} />
      </SearchForm>
      <section className={clsx(PANEL, 'min-w-0 overflow-hidden')} aria-label="Lịch sử nhận diện">
        {!rows.length ? <EmptyState icon={ScanFace} title="Không có lượt thi nào" description="Mở rộng khoảng thời gian hoặc bỏ bớt bộ lọc." /> : (
          <>
            <div className="overflow-x-auto">
              <table className={clsx('w-full text-left text-[13px]', TIGHT)}>
                <thead className={TABLE_HEAD}><tr>
                  {['STT', 'SBD', 'Thí sinh', 'Kỳ thi', 'Khu vực', 'Camera', 'Ngày giờ', 'Loại nhận diện', 'Trạng thái', 'Ảnh', 'Thao tác'].map((h) => <th key={h} scope="col" className={clsx('whitespace-nowrap px-3 py-2.5 first:pl-4 last:pr-4', h === 'Thao tác' && ACTION_HEAD)}>{h}</th>)}
                </tr></thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-ioc-border">
                  {rows.slice(first, first + PER_PAGE).map((row, i) => (
                    <tr key={row.turn.id} className="group transition-colors hover:bg-slate-50/90 dark:hover:bg-ioc-panel2 [&>*]:px-3 [&>*]:py-2 [&>*:first-child]:pl-4 [&>*:last-child]:pr-4">
                      <td className="tabular-nums text-slate-500 dark:text-ioc-muted">{first + i + 1}</td>
                      <td className="font-mono font-semibold tabular-nums text-slate-900 dark:text-ioc-text">{row.reg.sbd}</td>
                      <td className="whitespace-nowrap font-semibold"><Link to={`${examPath('thi-sinh')}/${row.person.id}?ky=${row.exam.id}`} state={{ fromList: true, backLabel: page.label }} title="Xem thông tin thí sinh" className={clsx(FOCUS, 'rounded text-sky-700 no-underline hover:underline dark:text-ioc-accent')}>{row.person.name}</Link></td>
                      <td className="whitespace-nowrap font-medium text-slate-900 dark:text-ioc-text">{row.exam.name}<span className="block text-[11.5px] font-normal text-slate-500 dark:text-ioc-muted">{STAGES[row.turn.stage].name}</span></td>
                      <td className="whitespace-nowrap font-medium text-slate-800 dark:text-ioc-text">{row.area?.name ?? 'Không rõ'}<span className="block text-[11.5px] font-normal text-slate-500 dark:text-ioc-muted">{row.center?.name}{row.turn.actualAreaId ? '' : ', dự kiến'}</span></td>
                      <td className="whitespace-nowrap">{row.turn.cameraId ? <code className="inline-block rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">{row.turn.cameraId}</code> : <span className="text-slate-500 dark:text-ioc-muted">Chưa có</span>}</td>
                      <td className="whitespace-nowrap font-mono text-xs tabular-nums text-slate-700 dark:text-ioc-text">{row.when.split(' ').map((part, n) => <span key={part} className={clsx('block', n > 0 && 'text-slate-500 dark:text-ioc-muted')}>{part}</span>)}</td>
                      <td className={clsx('whitespace-nowrap font-medium', row.stateKey === 'review' ? 'text-rose-700 dark:text-rose-300' : 'text-slate-800 dark:text-ioc-text')}>{shortKind(row.kind)}</td>
                      <td><Pill tone={row.state.tone}>{row.state.label}</Pill></td>
                      <td>
                        <button type="button" onClick={() => setDialog({ type: 'detail', row })} aria-label={`Phóng to ảnh ${row.person.name}`} className={clsx(FOCUS, 'block cursor-pointer rounded-md')}>
                          <Face photo={row.turn.capture} blur={isBlurred(row)} alt="" variant="camera" className="h-9 w-9" />
                        </button>
                      </td>
                      <td className={ACTION_CELL}><span className="flex gap-1.5">
                        <IconButton icon={Eye} label={`Xem chi tiết ${row.person.name}`} onClick={() => setDialog({ type: 'detail', row })} />
                        <IconButton icon={FileVideo} label={`Xem video ${row.person.name}`} reason={row.turn.at ? null : 'Thí sinh chưa được nhận diện.'} onClick={() => setDialog({ type: 'video', row })} />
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
      <div className="grid items-start gap-8 md:grid-cols-[280px_minmax(0,1fr)] xl:grid-cols-[320px_minmax(0,1fr)]">
        <figure className="mx-auto w-full max-w-[320px]">
          <Face photo={turn.capture} blur={isBlurred(row)} alt={turn.capture ? `Ảnh nhận diện của ${person.name}` : 'Chưa có ảnh nhận diện'} variant="camera" className="aspect-square w-full !rounded-xl" />
          <figcaption className="mt-3 text-center text-[14px] text-ink-soft">{turn.capture ? 'Ảnh nhận diện' : 'Chưa có ảnh nhận diện'}</figcaption>
        </figure>
        <dl className="grid content-start gap-x-8 gap-y-5 sm:grid-cols-2">
          <Info label={turn.at ? 'Ngày giờ' : 'Ngày thi'}><span className="tabular-nums">{row.when}</span></Info>
          <Info label="Trạng thái"><Pill tone={row.state.tone}>{row.state.label}</Pill></Info>
          <Info label="Số CCCD"><span className="tabular-nums">{person.cccd}</span></Info>
          <Info label="Phần thi">{STAGES[turn.stage].name}</Info>
          <Info label={turn.actualAreaId ? 'Khu vực' : 'Khu vực dự kiến'}>{placeOf(row)}</Info>
          <Info label="Camera">{cameraOf(row)}</Info>
          <Info label="Loại nhận diện" bad={row.stateKey === 'review'}>{row.kind || 'Chưa có'}</Info>
          {row.reason && <Info label="Lý do hậu kiểm">{row.reason}</Info>}
          <Info label="Ngưỡng điểm" bad={row.stateKey === 'review' && isLowScore(turn)}><span className="tabular-nums">{scoreText(turn)}</span></Info>
          {file?.result && <Info label="Kết luận hậu kiểm">{file.result}</Info>}
        </dl>
      </div>
      {planned && <Note tone="warning">Thí sinh được xếp ở {planned.name}, nhưng camera ghi nhận ở {row.area.name}.</Note>}
      {openCase && (
        <div className="flex justify-end border-t border-slate-200 pt-4 dark:border-ioc-border">
          <Link to={`${examPath('hau-kiem')}/${file.num}`} state={{ from: examPath('theo-doi-nhan-dien') }} className={clsx(FOCUS, 'inline-flex h-9 items-center gap-2 rounded-lg bg-[#0284c7] px-4 text-[13px] font-semibold text-white no-underline shadow-xs transition-colors hover:bg-[#0369a1]')}><ClipboardCheck size={16} aria-hidden />Mở hồ sơ hậu kiểm</Link>
        </div>
      )}
    </Dialog>
  );
}

/** Chưa nối kho ghi hình nên mọi lượt dùng chung một đoạn video, nhận diện ở giây thứ 4. */
const RecordVideo = ({ row, onClose }) => (
  <VideoDialog src={sampleVideo} startAt={row.turn.at - 4000} onClose={onClose} description={`${row.person.name}, SBD ${row.reg.sbd}, ${row.turn.cameraId ?? 'không rõ camera'}, ${placeOf(row)}`} />
);
