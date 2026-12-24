import { useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { CheckCheck, ClipboardCheck, Eye, FileSearch, UserRoundPlus } from 'lucide-react';
import clsx from 'clsx';
import { EmptyState } from '@/components/ui/EmptyState';
import { AssignDialog } from '../components/AssignDialog';
import { Dialog } from '../components/Dialog';
import { Face } from '../components/faces';
import { SearchFilter, SelectFilter } from '../components/filters';
import { PER_PAGE, Pager } from '../components/Pager';
import { AreaFilter, CenterFilter, ExamFilter, RangeFilters, SearchForm, StageFilter } from '../components/SearchForm';
import { useSearchView } from '../components/useSearchView';
import { ACTION_CELL, ACTION_HEAD, Action, CASE_TONE, FOCUS, IconButton, PANEL, Pill, TABLE_HEAD } from '../components/parts';
import { notify } from '../components/Toast';
import { CASE_STATUS, REASONS, STAGES } from '../data/mockData';
import { reviewWaiting, useExamData } from '../data/examStore';
import { emptyView, historyOf, isBlurred, turnFilter } from '../data/turns';
import { examPath } from '../examNavigation';
import ReviewDetail from './ReviewDetail';

const COLUMNS = ['Mã hồ sơ', 'Ngày giờ', 'Ảnh nhận diện', 'SBD', 'Thí sinh', 'Khu vực', 'Lý do', 'Phụ trách', 'Trạng thái', 'Thao tác'];
const initialView = (db) => ({ ...emptyView(db), reason: '', owner: '', status: '' });

function List({ page, all }) {
  const db = useExamData();
  const navigate = useNavigate();
  const { state, key } = useLocation();
  // Từ Dashboard: all xem tất cả hồ sơ, không giới hạn ngày; focus gắn sẵn bộ lọc của thẻ vừa bấm
  const form = useSearchView('review', initialView(db), (state?.all || state?.focus) && { ...initialView(db), from: '', ...state.focus, openedBy: key });
  const { view, draft, edit } = form;
  const [picked, setPicked] = useState([]); // mã các hồ sơ đang chọn để phân công
  const [dialog, setDialog] = useState(null); // 'assign' | 'waiting'

  const { rows, waiting } = useMemo(() => {
    const inside = all.filter(turnFilter(view));
    return {
      rows: inside.filter((r) => r.file && (!view.reason || r.file.reason === view.reason) && (!view.owner || r.file.owner === view.owner) && (!view.status || r.file.status === view.status)),
      waiting: inside.filter((r) => r.stateKey === 'waiting'),
    };
  }, [all, view]);
  const now = Math.min(view.page, Math.max(1, Math.ceil(rows.length / PER_PAGE)));
  const shown = rows.slice((now - 1) * PER_PAGE, now * PER_PAGE);
  // Chỉ phân công hồ sơ còn mở và đang hiện trong bảng, hồ sơ bị lọc đi thì không tính
  const open = shown.filter((r) => r.file.status !== 'da_ket_luan').map((r) => r.file.id);
  const chosen = open.filter((id) => picked.includes(id));
  const close = () => setDialog(null);

  return (
    <>
      <SearchForm form={form} moreKeys={['centerId', 'examId', 'stage', 'areaId', 'reason', 'owner']} more={(
        <>
          <CenterFilter form={form} />
          <ExamFilter form={form} />
          <StageFilter form={form} />
          <AreaFilter form={form} />
          <SelectFilter label="Lý do" value={draft.reason} onChange={(reason) => edit({ reason })} options={Object.entries(REASONS)} />
          <SelectFilter label="Phụ trách" value={draft.owner} onChange={(owner) => edit({ owner })} options={db.accounts.map((a) => [a.name, a.name])} />
        </>
      )}>
        <SearchFilter label="Tìm hồ sơ" value={draft.query} onChange={(query) => edit({ query })} placeholder="Mã hồ sơ, SBD, họ tên, CCCD" />
        <RangeFilters form={form} />
        <SelectFilter label="Trạng thái" value={draft.status} onChange={(status) => edit({ status })} options={Object.entries(CASE_STATUS)} />
      </SearchForm>
      <section className={clsx(PANEL, 'min-w-0 overflow-hidden')} aria-label="Danh sách hồ sơ hậu kiểm">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-ioc-border sm:px-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-ioc-text">
            <ClipboardCheck size={16} className="text-[#0284c7] dark:text-ioc-accent" aria-hidden />
            <span>Danh sách hồ sơ hậu kiểm ({rows.length})</span>
          </h2>
          <div className="flex flex-wrap items-center gap-2">
            <Action icon={CheckCheck} reason={waiting.length ? null : 'Không có lượt thi nào đang chờ nhận diện.'} onClick={() => setDialog('waiting')}>Rà soát lượt chờ</Action>
            <Action icon={UserRoundPlus} tone="primary" reason={chosen.length ? null : 'Chọn hồ sơ trong bảng để phân công.'} onClick={() => setDialog('assign')}>Phân công{chosen.length > 0 && ` (${chosen.length})`}</Action>
          </div>
        </header>
        {!rows.length ? <EmptyState icon={ClipboardCheck} title="Không có hồ sơ hậu kiểm nào" description="Mở rộng khoảng thời gian hoặc bỏ bớt bộ lọc." /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className={TABLE_HEAD}><tr>
                  <th scope="col" className="w-10 pl-4"><input type="checkbox" aria-label="Chọn cả trang" disabled={!open.length} checked={open.length > 0 && chosen.length === open.length} onChange={(e) => setPicked(e.target.checked ? open : [])} className="block h-4 w-4 accent-[#0284c7]" /></th>
                  {COLUMNS.map((h) => <th key={h} scope="col" className={clsx('whitespace-nowrap px-3 py-2.5 last:pr-4', h === 'Thao tác' && ACTION_HEAD)}>{h}</th>)}
                </tr></thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-ioc-border">
                  {shown.map((row) => {
                    const { file, person, reg, turn } = row;
                    const closed = file.status === 'da_ket_luan';
                    return (
                      <tr key={file.id} className="group transition-colors hover:bg-slate-50/90 dark:hover:bg-ioc-panel2 [&>*]:px-3 [&>*]:py-2.5 [&>*:first-child]:pl-4 [&>*:last-child]:pr-4">
                        <td><input type="checkbox" aria-label={`Chọn hồ sơ ${file.id}`} disabled={closed} checked={chosen.includes(file.id)} onChange={(e) => setPicked(e.target.checked ? [...chosen, file.id] : chosen.filter((id) => id !== file.id))} className="block h-4 w-4 accent-[#0284c7] disabled:opacity-40" /></td>
                        <td className="whitespace-nowrap"><code className="inline-block rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">{file.id}</code></td>
                        <td className="whitespace-nowrap font-mono text-xs tabular-nums text-slate-700 dark:text-ioc-text">{row.when}</td>
                        <td><Face photo={turn.capture} blur={isBlurred(row)} alt={turn.capture ? `Ảnh nhận diện của ${person.name}` : 'Chưa có ảnh nhận diện'} variant="camera" className="h-11 w-11" /></td>
                        <td className="font-mono font-semibold tabular-nums text-slate-900 dark:text-ioc-text">{reg.sbd}</td>
                        <td className="min-w-[130px] font-semibold"><Link to={`${examPath('thi-sinh')}/${person.id}?ky=${row.exam.id}`} state={{ fromList: true, backLabel: page.label }} title="Xem thông tin thí sinh" className={clsx(FOCUS, 'rounded text-sky-700 no-underline hover:underline dark:text-ioc-accent')}>{person.name}</Link></td>
                        <td className="min-w-[140px] font-medium text-slate-800 dark:text-ioc-text">{row.area?.name ?? 'Chưa phân khu vực'}<span className="block text-[11.5px] font-normal text-slate-500 dark:text-ioc-muted">{row.center.name}, {STAGES[turn.stage].name.toLowerCase()}</span></td>
                        <td className="min-w-[130px] font-medium text-slate-800 dark:text-ioc-text">{REASONS[file.reason]}</td>
                        <td className={clsx('min-w-[110px]', file.owner ? 'font-medium text-slate-800 dark:text-ioc-text' : 'text-slate-500 dark:text-ioc-muted')}>{file.owner || 'Chưa phân công'}</td>
                        <td><Pill tone={CASE_TONE[file.status]}>{CASE_STATUS[file.status]}</Pill></td>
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

      {dialog === 'assign' && <AssignDialog ids={chosen} onClose={close} onDone={(owner) => { setPicked([]); close(); notify(`Đã phân công ${chosen.length} hồ sơ cho ${owner}.`); }} />}
      {dialog === 'waiting' && (
        <Dialog icon={CheckCheck} title="Rà soát lượt chờ" description={`${waiting.length} lượt thi khớp bộ lọc đang chờ nhận diện`} submitLabel="Chuyển hậu kiểm" onClose={close}
          onSubmit={() => { reviewWaiting(waiting.map((r) => r.turn.id)); close(); notify(`Đã chuyển ${waiting.length} lượt thi sang hậu kiểm.`); }}>
          <p className="text-[15px] leading-relaxed text-ink">Mỗi lượt sẽ có một hồ sơ với lý do Thiếu ghi nhận để cán bộ kiểm tra. Hệ thống không tự đánh dấu thí sinh vắng mặt.</p>
        </Dialog>
      )}
    </>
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
