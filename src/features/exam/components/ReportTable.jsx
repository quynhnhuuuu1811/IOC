import { Link } from 'react-router-dom';
import clsx from 'clsx';
import { FOCUS, Pill, TABLE_HEAD } from './parts';
import { REPORT_COLUMNS } from '../data/report';
import { examPath } from '../examNavigation';

const SOFT = 'text-slate-500 dark:text-ioc-muted';
const STRONG = 'font-medium text-slate-900 dark:text-ioc-text';
const SUB = 'block text-[11.5px] font-normal text-slate-500 dark:text-ioc-muted';
// Màu của ba cột kết quả, chỉ tô khi có lượt
const COUNT_COLOR = [null, 'text-emerald-700 dark:text-emerald-400', 'text-amber-700 dark:text-amber-400', 'text-rose-700 dark:text-rose-400'];
const NUMERIC = new Set(['Tổng lượt', 'Thành công', 'Sai khu vực', 'Không thành công', 'Tỷ lệ đạt']);

const SummaryCells = ({ line: x }) => (
  <>
    <td className={clsx('whitespace-nowrap', STRONG)}>{x.area}<span className={SUB}>{x.stage}</span></td>
    <td className="whitespace-nowrap">{x.center}</td>
    {x.counts.map((n, i) => <td key={i} className={clsx('text-right tabular-nums', i === 0 ? STRONG : n > 0 ? ['font-semibold', COUNT_COLOR[i]] : SOFT)}>{n}</td>)}
    <td className={clsx('text-right font-semibold tabular-nums', STRONG)}>{x.rate}</td>
  </>
);

const DetailCells = ({ line: x, backLabel }) => {
  const [day, time] = x.at.split(' ');
  return (
    <>
      <td className="font-mono font-semibold tabular-nums text-slate-900 dark:text-ioc-text">{x.sbd}</td>
      <td className="whitespace-nowrap font-semibold"><Link to={`${examPath('thi-sinh')}/${x.personId}?ky=${x.examId}`} state={{ fromList: true, backLabel }} title="Xem thông tin thí sinh" className={clsx(FOCUS, 'rounded text-sky-700 no-underline hover:underline dark:text-ioc-accent')}>{x.name}</Link></td>
      <td className={clsx('whitespace-nowrap', STRONG)}>{x.exam}</td>
      <td className={clsx('whitespace-nowrap', STRONG)}>{x.area}<span className={SUB}>{x.center}</span></td>
      <td><Pill tone={x.state.tone}>{x.state.label}</Pill></td>
      {x.at === 'Chưa có' ? <td className={SOFT}>{x.at}</td> : <td className="whitespace-nowrap font-mono text-xs tabular-nums text-slate-700 dark:text-ioc-text">{day}<span className={clsx('block', SOFT)}>{time}</span></td>}
    </>
  );
};

/** Bảng của trang đang xem. marks: các dòng khớp ô Tìm trong báo cáo. */
export function ReportTable({ type, lines, marks, backLabel }) {
  const Cells = type === 'summary' ? SummaryCells : DetailCells;
  return (
    <table className="w-full text-left text-[13px]">
      <thead className={TABLE_HEAD}><tr>{REPORT_COLUMNS[type].map((h) => <th key={h} scope="col" className={clsx('whitespace-nowrap', NUMERIC.has(h) && '!text-right')}>{h}</th>)}</tr></thead>
      <tbody className="divide-y divide-slate-200/80 text-slate-700 dark:divide-ioc-border dark:text-ioc-muted">
        {lines.map((x) => (
          <tr key={x.key} data-line={x.key} className={clsx('transition-colors [&>*:first-child]:pl-4 [&>*:last-child]:pr-4 [&>*]:px-3 [&>*]:py-2',
            x.key === marks?.current ? 'bg-amber-200 dark:bg-amber-700/50' : marks?.keys.has(x.key) ? 'bg-amber-50 dark:bg-amber-900/30' : 'hover:bg-slate-50/90 dark:hover:bg-ioc-panel2')}>
            <td className={clsx('w-px tabular-nums', SOFT)}>{x.no}</td>
            <Cells line={x} backLabel={backLabel} />
          </tr>
        ))}
      </tbody>
    </table>
  );
}
