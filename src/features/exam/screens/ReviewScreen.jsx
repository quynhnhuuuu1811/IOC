import { useMemo } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ClipboardCheck, Eye, FileSearch } from 'lucide-react';
import clsx from 'clsx';
import { EmptyState } from '@/components/ui/EmptyState';
import { Face } from '../components/faces';
import { SearchFilter, SelectFilter } from '../components/filters';
import { PER_PAGE, Pager } from '../components/Pager';
import { AreaFilter, CenterFilter, ExamFilter, RangeFilters, SearchForm, StageFilter } from '../components/SearchForm';
import { useSearchView } from '../components/useSearchView';
import { ACTION_CELL, ACTION_HEAD, CASE_TONE, FOCUS, IconButton, ListHeader, PANEL, Pill, ROW_FACE, TABLE_HEAD } from '../components/parts';
import { CASE_STATUS, DECISIONS } from '../data/mockData';
import { useExamData } from '../data/examStore';
import { emptyView, historyOf, isBlurred, turnFilter } from '../data/turns';
import { examPath } from '../examNavigation';
import ReviewDetail from './ReviewDetail';

const COLUMNS = ['STT', 'Mã hồ sơ', 'SBD', 'Thí sinh', 'Khu vực', 'Ngày giờ', 'Lý do', 'Trạng thái', 'Ảnh nhận diện', 'Thao tác'];
const CENTERED = ['STT', 'Ảnh nhận diện'];
/** Màn dưới 1400px: thu lề giữa các cột để 10 cột vừa khung ở màn 1280 */
const TIGHT = 'max-[1399px]:[&_td:not(:first-child):not(:last-child)]:!px-1.5 max-[1399px]:[&_th:not(:first-child):not(:last-child)]:!px-1.5';
/** Kết luận ghi gọn dưới trạng thái: Đúng thí sinh, Sai thí sinh */
const shortOf = (result) => Object.values(DECISIONS).find((d) => d.label === result)?.short ?? result;
const initialView = (db) => ({ ...emptyView(db), status: '' });

function List({ page, all }) {
  const db = useExamData();
  const navigate = useNavigate();
  const { state, key } = useLocation();
  // Từ Dashboard: all xem tất cả hồ sơ, không giới hạn ngày; focus gắn sẵn bộ lọc của thẻ vừa bấm
  const form = useSearchView('review', initialView(db), (state?.all || state?.focus) && { ...initialView(db), from: '', ...state.focus, openedBy: key });
  const { view, draft, edit } = form;

  const rows = useMemo(() => all.filter(turnFilter(view)).filter((r) => r.file && (!view.status || r.file.status === view.status)), [all, view]);
  const now = Math.min(view.page, Math.max(1, Math.ceil(rows.length / PER_PAGE)));
  const first = (now - 1) * PER_PAGE;

  return (
    <section className={clsx(PANEL, 'min-w-0 overflow-hidden')} aria-label="Danh sách hồ sơ hậu kiểm">
      <ListHeader icon={ClipboardCheck} title={`Danh sách hồ sơ hậu kiểm (${rows.length})`} />
      <SearchForm form={form} moreKeys={['centerId', 'examId', 'stage', 'areaId']} moreCols="lg:grid-cols-4" more={(
        <>
          <CenterFilter form={form} />
          <ExamFilter form={form} />
          <StageFilter form={form} />
          <AreaFilter form={form} />
        </>
      )}>
        <SearchFilter label="SBD/tên thí sinh" value={draft.query} onChange={(query) => edit({ query })} placeholder="SBD, họ tên" />
        <RangeFilters form={form} />
        <SelectFilter label="Trạng thái" value={draft.status} onChange={(status) => edit({ status })} options={Object.entries(CASE_STATUS)} />
      </SearchForm>
      {!rows.length ? <EmptyState icon={ClipboardCheck} title="Không có hồ sơ hậu kiểm nào" description="Mở rộng khoảng thời gian hoặc bỏ bớt bộ lọc." /> : (
        <>
          <div className="overflow-x-auto">
            <table className={clsx('w-full text-left text-[13px]', TIGHT)}>
              <thead className={TABLE_HEAD}><tr>
                {COLUMNS.map((h) => <th key={h} scope="col" className={clsx('whitespace-nowrap px-3 py-2.5 last:pr-4', h === 'STT' && 'w-[3.5rem]', h === 'Lý do' && 'w-[12.86rem] min-w-[12.86rem]', CENTERED.includes(h) && '!text-center', h === 'Thao tác' && ACTION_HEAD)}>{h}</th>)}
              </tr></thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-ioc-border">
                {rows.slice(first, first + PER_PAGE).map((row, i) => {
                  const { file, person, reg, turn } = row;
                  const closed = file.status === 'da_ket_luan';
                  const reason = file.status === 'cho_xu_ly' ? undefined : file.note || undefined; // lý do cán bộ ghi khi xử lý, chưa xử lý thì chưa có
                  return (
                    <tr key={file.id} className="group transition-colors hover:bg-slate-50/90 dark:hover:bg-ioc-panel2 [&>*]:px-3 [&>*]:py-2.5 [&>*:first-child]:pl-4 [&>*:last-child]:pr-4">
                      <td className="text-center tabular-nums text-slate-500 dark:text-ioc-muted">{first + i + 1}</td>
                      <td className="whitespace-nowrap"><code className="inline-block rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">{file.id}</code></td>
                      <td className="font-mono font-semibold tabular-nums text-slate-900 dark:text-ioc-text">{reg.sbd}</td>
                      <td className="font-semibold"><Link to={`${examPath('thi-sinh')}/${person.id}?ky=${row.exam.id}`} state={{ fromList: true, backLabel: page.label }} title={person.name} className={clsx(FOCUS, 'block max-w-[13rem] truncate rounded text-sky-700 no-underline hover:underline dark:text-ioc-accent')}>{person.name}</Link></td>
                      <td className="whitespace-nowrap font-medium text-slate-800 dark:text-ioc-text">{row.area?.name ?? 'Chưa phân khu vực'}<span className="block text-[11.5px] font-normal text-slate-500 dark:text-ioc-muted">{row.center.name}</span></td>
                      <td className="whitespace-nowrap font-mono text-xs tabular-nums text-slate-700 dark:text-ioc-text">{row.when}</td>
                      <td title={reason} className={clsx('w-[12.86rem] max-w-[12.86rem] truncate', reason ? 'font-medium text-slate-800 dark:text-ioc-text' : 'italic text-slate-400 dark:text-ioc-dim')}>{reason || 'Chưa có lý do'}</td>
                      <td><Pill tone={CASE_TONE[file.status]}>{CASE_STATUS[file.status]}</Pill>{closed && <span className="mt-1 block whitespace-nowrap pl-1 text-[11.5px] text-slate-500 dark:text-ioc-muted">{shortOf(file.result)}</span>}</td>
                      <td><Face photo={turn.capture} blur={isBlurred(row)} alt={turn.capture ? `Ảnh nhận diện của ${person.name}` : 'Chưa có ảnh nhận diện'} variant="camera" className={ROW_FACE} /></td>
                      <td className={ACTION_CELL}><span className="flex gap-1.5"><IconButton icon={closed ? Eye : FileSearch} label={`${closed ? 'Xem' : 'Xử lý'} hồ sơ ${file.id}`} onClick={() => navigate(`${examPath('hau-kiem')}/${file.num}`, { state: { from: examPath('hau-kiem') } })} /></span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pager noun="hồ sơ" page={now} total={rows.length} onChange={form.goTo} />
        </>
      )}
    </section>
  );
}

export default function ReviewScreen({ page }) {
  const db = useExamData();
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  const all = useMemo(() => historyOf(db), [db]);
  const id = pathname.slice(examPath('hau-kiem').length + 1);
  if (!id) return <List page={page} all={all} />;
  return <ReviewDetail key={id} row={all.find((r) => String(r.file?.num) === id)} backLabel={state?.from === examPath('theo-doi-nhan-dien') ? 'Lịch sử nhận diện' : page.label} onBack={() => (state?.from ? navigate(-1) : navigate(examPath('hau-kiem')))} />;
}
