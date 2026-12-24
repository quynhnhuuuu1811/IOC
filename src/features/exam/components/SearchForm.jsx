import { useId, useState } from 'react';
import { Building2, CalendarDays, ChevronDown, Layers, MapPin, RotateCcw, Search, SlidersHorizontal } from 'lucide-react';
import clsx from 'clsx';
import { DateTimeField } from './DateTimeField';
import { SelectFilter } from './filters';
import { FOCUS } from './parts';
import { STAGES } from '../data/mockData';
import { useExamData } from '../data/examStore';

const SEC_BTN = clsx(FOCUS, 'inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3.5 text-[13px] font-semibold text-slate-700 shadow-2xs transition-all enabled:hover:border-slate-300 enabled:hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-45 dark:border-ioc-border dark:bg-ioc-panel dark:text-ioc-text dark:enabled:hover:bg-ioc-panel2');
const PRI_BTN = clsx(FOCUS, 'inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border border-transparent bg-[#0284c7] px-4 text-[13px] font-semibold text-white shadow-xs transition-all enabled:hover:bg-[#0369a1] disabled:cursor-not-allowed disabled:opacity-45');

/**
 * Bộ lọc chung, KHÔNG có khung riêng: đặt trong PANEL của danh sách, giữa hàng tiêu đề và bảng. Toàn bộ các ô lọc nằm liền nhau ở phía trên, đường kẻ chia nằm dưới tất cả bộ lọc,
 * phía dưới cùng là thanh nút thao tác (Lọc thêm bên trái; Làm mới, Tìm kiếm bên phải).
 * moreCols: số cột của phần Lọc thêm. submit: chữ và biểu tượng của nút chính. wideFirst: trên màn nhỏ ô đầu tiên chiếm cả hàng.
 */
export function SearchForm({ form, top, children, more, moreKeys = [], moreCols = 'lg:grid-cols-3 xl:grid-cols-6', submit: [submitText, SubmitIcon] = ['Tìm kiếm', Search], wideFirst = true, hidden }) {
  const { wrongRange, draft } = form;
  const active = moreKeys.filter((key) => draft[key]).length;
  const [open, setOpen] = useState(active > 0); // mở từ Dashboard với bộ lọc gắn sẵn thì cho thấy ngay
  const id = useId();
  return (
    <form hidden={hidden} className="border-b border-slate-200 px-4 py-3.5 last:border-b-0 dark:border-ioc-border" aria-label="Bộ lọc" onSubmit={(e) => { e.preventDefault(); if (!wrongRange) form.search(); }}>
      {top && <div className="mb-3">{top}</div>}
      <div className={clsx('grid min-w-0 grid-cols-2 items-start gap-3 lg:grid-cols-4 xl:grid-cols-[repeat(auto-fit,minmax(140px,1fr))]', wideFirst && 'max-lg:[&>:first-child]:col-span-2')}>{children}</div>
      {more && open && <div id={id} className={clsx('mt-3 grid grid-cols-2 items-start gap-3', moreCols)}>{more}</div>}
      <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-ioc-border">
        <div>
          {more && (
            <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
              className={clsx(SEC_BTN, '!px-3', open && '!border-[#0284c7]/40 !bg-sky-50/70 !text-sky-700 dark:!border-sky-800 dark:!bg-sky-950/40 dark:!text-sky-300')}>
              <SlidersHorizontal size={14} className={open ? 'text-[#0284c7] dark:text-sky-300' : 'text-slate-500 dark:text-ioc-muted'} aria-hidden />
              <span>Lọc thêm</span>
              {active > 0 && <span className="grid h-[18px] min-w-[18px] place-items-center rounded-full bg-sky-100 px-1 text-[11px] font-bold tabular-nums text-sky-800 dark:bg-ioc-accent-bg dark:text-ioc-accent">{active}<span className="sr-only"> ô đang lọc</span></span>}
              <ChevronDown size={14} className={clsx('transition-transform motion-reduce:transition-none', open ? 'rotate-180 text-[#0284c7] dark:text-sky-300' : 'text-slate-400 dark:text-ioc-dim')} aria-hidden />
            </button>
          )}
        </div>
        <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
          <button type="button" onClick={form.reset} className={SEC_BTN}><RotateCcw size={14} className="text-slate-500 dark:text-ioc-muted" aria-hidden />Làm mới</button>
          <button type="submit" disabled={wrongRange} className={PRI_BTN}><SubmitIcon size={14} aria-hidden />{submitText}</button>
        </div>
      </div>
    </form>
  );
}

/* ---------- Các ô lọc dùng ở nhiều màn ---------- */

export function CenterFilter({ form: { draft, edit } }) {
  const db = useExamData();
  return <SelectFilter label="Cơ sở" labelIcon={Building2} value={draft.centerId} onChange={(centerId) => edit({ centerId, areaId: '', cameraId: '' })} options={db.centers.map((c) => [c.id, c.name])} />;
}
export function ExamFilter({ form: { draft, edit } }) {
  const db = useExamData();
  return <SelectFilter label="Kỳ thi" labelIcon={CalendarDays} value={draft.examId} onChange={(examId) => edit({ examId })} options={db.exams.map((e) => [e.id, e.name])} />;
}
export const StageFilter = ({ form: { draft, edit } }) => (
  <SelectFilter label="Phần thi" labelIcon={Layers} value={draft.stage} onChange={(stage) => edit({ stage })} options={Object.entries(STAGES).map(([k, s]) => [k, s.name])} />
);
/** extra: lựa chọn thêm ở đầu danh sách, dạng [[value, text]] */
export function AreaFilter({ form: { draft, edit }, extra = [] }) {
  const db = useExamData();
  const areas = db.areas.filter((a) => !draft.centerId || a.centerId === draft.centerId);
  return (
    <SelectFilter label="Khu vực" labelIcon={MapPin} value={draft.areaId} onChange={(areaId) => edit({ areaId, cameraId: '' })}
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
