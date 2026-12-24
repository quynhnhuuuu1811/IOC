import { FileDown, RotateCcw, Search } from 'lucide-react';
import clsx from 'clsx';
import { DateTimeField } from './DateTimeField';
import { SelectFilter } from './filters';
import { FOCUS, PANEL } from './parts';
import { STAGES } from '../data/mockData';
import { useExamData } from '../data/examStore';

const BUTTON = clsx(FOCUS, 'inline-flex h-10 min-w-[140px] items-center justify-center gap-2 rounded-lg border px-5 text-[14px] font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-45');

/** Khung tìm kiếm chung: các ô xếp 3 cột, nút ở giữa. form lấy từ useSearchView. Có onExport thì hiện nút Xuất Excel. */
export function SearchForm({ form, onExport, canExport, children }) {
  const { wrongRange } = form;
  return (
    <form className={clsx(PANEL, 'mb-4 p-5 lg:p-6')} aria-label="Bộ lọc" onSubmit={(e) => { e.preventDefault(); if (!wrongRange) form.search(); }}>
      <div className="grid items-start gap-x-8 gap-y-4 md:grid-cols-2 xl:grid-cols-3">{children}</div>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <button type="submit" disabled={wrongRange} className={clsx(BUTTON, 'border-sky-300 bg-sky-100 text-sky-800 enabled:hover:bg-sky-200 dark:border-sky-800 dark:bg-sky-900/50 dark:text-sky-200 dark:enabled:hover:bg-sky-900')}><Search size={17} aria-hidden />Tìm kiếm</button>
        <button type="button" onClick={form.reset} className={clsx(BUTTON, 'border-amber-200 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-800 dark:bg-amber-900/40 dark:text-amber-200 dark:hover:bg-amber-900/70')}><RotateCcw size={17} aria-hidden />Làm mới</button>
        {onExport && <button type="button" disabled={!canExport} onClick={onExport} className={clsx(BUTTON, 'border-emerald-200 bg-emerald-50 text-emerald-800 enabled:hover:bg-emerald-100 dark:border-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-200 dark:enabled:hover:bg-emerald-900/70')}><FileDown size={17} aria-hidden />Xuất Excel</button>}
      </div>
    </form>
  );
}

/* ---------- Các ô lọc dùng ở nhiều màn ---------- */

export function CenterFilter({ form: { draft, edit } }) {
  const db = useExamData();
  return <SelectFilter label="Cơ sở" value={draft.centerId} onChange={(centerId) => edit({ centerId, areaId: '', cameraId: '' })} options={db.centers.map((c) => [c.id, c.name])} />;
}
export function ExamFilter({ form: { draft, edit } }) {
  const db = useExamData();
  return <SelectFilter label="Kỳ thi" value={draft.examId} onChange={(examId) => edit({ examId })} options={db.exams.map((e) => [e.id, e.name])} />;
}
export const StageFilter = ({ form: { draft, edit } }) => (
  <SelectFilter label="Bài thi" value={draft.stage} onChange={(stage) => edit({ stage })} options={Object.entries(STAGES).map(([k, s]) => [k, s.name])} />
);
/** extra: lựa chọn thêm ở đầu danh sách, dạng [[value, text]] */
export function AreaFilter({ form: { draft, edit }, extra = [] }) {
  const db = useExamData();
  const areas = db.areas.filter((a) => !draft.centerId || a.centerId === draft.centerId);
  return (
    <SelectFilter label="Khu vực" value={draft.areaId} onChange={(areaId) => edit({ areaId, cameraId: '' })}
      options={[...extra, ...areas.map((a) => [a.id, draft.centerId ? a.name : `${db.centers.find((c) => c.id === a.centerId).name}, ${a.name.toLowerCase()}`])]} />
  );
}
/** Từ ngày và Đến ngày, xóa trống ô nào thì không giới hạn phía đó */
export function RangeFilters({ form: { draft, edit, wrongRange } }) {
  const { date } = useExamData();
  return (
    <>
      <DateTimeField label="Từ ngày" value={draft.from} today={date} invalid={wrongRange} error={wrongRange && 'Từ ngày phải trước Đến ngày.'} onChange={(from) => edit({ from })} />
      <DateTimeField label="Đến ngày" value={draft.to} today={date} defaultTime="23:59" invalid={wrongRange} onChange={(to) => edit({ to })} />
    </>
  );
}
