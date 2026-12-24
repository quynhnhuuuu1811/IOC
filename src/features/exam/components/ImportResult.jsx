import { CircleCheck, CircleX, TriangleAlert } from 'lucide-react';
import clsx from 'clsx';

const TONE = {
  success: ['border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100', CircleCheck],
  warning: ['border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-100', TriangleAlert],
  danger: ['border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-100', CircleX],
};
const MAX_ROWS = 200;

/**
 * Kết quả kiểm tra một lần nhập: câu tóm tắt, các con số, rồi bảng những dòng bị lỗi.
 * stats: [[nhãn, số]]; columns: tên cột của bảng lỗi; issues: [[ô]]; children: phần xem trước các dòng hợp lệ.
 */
export function ImportResult({ tone, title, text, stats, columns, issues, issueTitle, children }) {
  const [box, Icon] = TONE[tone];
  return (
    <>
      <div role="status" className={clsx('flex items-start gap-3 rounded-xl border px-4 py-3.5', box)}>
        <Icon size={20} className="mt-px shrink-0" aria-hidden />
        <div className="min-w-0"><p className="break-words text-[14px] font-semibold">{title}</p><p className="mt-0.5 break-words text-[14px]">{text}</p></div>
      </div>
      {stats && (
        <dl className="grid grid-cols-2 gap-2.5 sm:auto-cols-fr sm:grid-flow-col sm:grid-cols-none">
          {stats.map(([label, value]) => (
            <div key={label} className="rounded-xl border border-line bg-bg-muted px-3 py-3 text-center">
              <dt className="text-[13px] text-ink-soft">{label}</dt><dd className="mt-1 text-[17px] font-semibold tabular-nums text-ink">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {issues.length > 0 && (
        <section aria-label={issueTitle}>
          <h3 className="mb-2.5 flex items-center gap-2 text-[14px] font-semibold text-ink"><CircleX size={17} className="text-ioc-danger" aria-hidden />{issueTitle}</h3>
          <div className="max-h-[320px] overflow-auto rounded-xl border border-line">
            <table className="w-full text-left text-[14px]">
              <thead className="sticky top-0 bg-bg-muted text-[13px] text-ink [&_th]:!px-4 [&_th]:!py-3 [&_th]:text-left"><tr>{columns.map((h) => <th key={h} scope="col" className="whitespace-nowrap font-semibold">{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-line">
                {issues.slice(0, MAX_ROWS).map((cells, i) => (
                  <tr key={i} className="align-top">{cells.map((cell, c) => <td key={columns[c]} className={clsx('px-4 py-3', c === cells.length - 1 ? 'min-w-[220px] text-ioc-danger' : 'break-words tabular-nums text-ink')}>{cell}</td>)}</tr>
                ))}
              </tbody>
            </table>
          </div>
          {issues.length > MAX_ROWS && <p className="mt-2 text-[13px] text-ink-soft">Còn {issues.length - MAX_ROWS} lỗi nữa. Sửa các dòng trên rồi nhập lại file để xem tiếp.</p>}
        </section>
      )}
      {children}
    </>
  );
}

/** Phần xem trước các dòng hợp lệ, thu gọn sẵn khi đang có lỗi cần đọc trước */
export const ValidRows = ({ title, open, children }) => (
  <details open={open} className="group">
    <summary className="w-fit cursor-pointer rounded text-[14px] font-semibold text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50">{title}</summary>
    <div className="mt-2.5 max-h-[320px] overflow-auto rounded-xl border border-line">{children}</div>
  </details>
);
