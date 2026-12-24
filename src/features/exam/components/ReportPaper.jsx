import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { paginate, tableOf } from '../data/report';

const PAPER = { width: 1123, height: 794, fontSize: '12.25px', lineHeight: '17.5px' }; // A4 ngang ở 96 điểm mỗi inch
// Mọi trang giấy được dàn sẵn ở ngoài màn hình để in và để vẽ thành file. Khi in chỉ còn các trang này, phần còn lại của ứng dụng ẩn đi.
const PRINT_CSS = `
.exam-report-print { position: fixed; top: 0; left: -20000px; visibility: hidden; pointer-events: none; }
@media print {
  @page { size: A4 landscape; margin: 0; }
  html, body { background: #fff !important; }
  body > *:not(.exam-report-print) { display: none !important; }
  .exam-report-print { position: static; visibility: visible; }
  .exam-report-print > * { break-after: page; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .exam-report-print > :last-child { break-after: auto; }
}`;

/* Trang giấy luôn nền trắng chữ đen, kể cả khi ứng dụng ở chế độ tối. Khổ A4 cố định nên mọi kích thước tính bằng px, không đổi theo mục Cỡ chữ;
   dấu ! ở cỡ chữ để thắng luật chung của AIOC. */
const CELL = 'h-[24.5px] truncate border border-slate-300 px-[7px] !text-[10.5px]';
// CSS chung ép th viết hoa, không xuống dòng, lề rộng; ở tờ giấy cột hẹp nên phải cho xuống dòng
const HEAD = 'border border-slate-300 bg-slate-100 !whitespace-normal !px-[3.5px] !py-[3.5px] !text-center !text-[10.5px] font-semibold !normal-case leading-tight !tracking-normal';

function Page({ report, table, range: [start, end], number, total }) {
  const { columns, widths, left, rows, strong } = table;
  return (
    <article style={PAPER} className="flex flex-col overflow-hidden bg-white px-[38.5px] pb-[21px] pt-[31.5px] text-slate-900">
      {number === 1 && (
        <header className="mb-[14px]">
          <h2 className="bg-slate-50 py-[7px] text-center text-[21px] font-bold uppercase leading-tight">{report.title}</h2>
          <dl className="mx-auto mt-[10.5px] grid max-w-[860px] grid-cols-2 gap-x-[42px] gap-y-[5.25px] !text-[11.375px]">
            {report.conditions.map(([label, value]) => <div key={label} className="flex gap-[7px]"><dt className="w-[110px] shrink-0 text-slate-600">{label}:</dt><dd className="min-w-0 font-medium">{value}</dd></div>)}
          </dl>
        </header>
      )}
      <table className="w-full table-fixed border-collapse">
        <colgroup>{widths.map((width, i) => <col key={i} style={{ width: `${width}%` }} />)}</colgroup>
        <thead><tr>{columns.map((h) => <th key={h} className={clsx(HEAD, 'h-[31.5px]')}>{h}</th>)}</tr></thead>
        <tbody>
          {rows.slice(start, end).map((cells, n) => (
            <tr key={start + n} className={clsx(strong[start + n] && 'bg-slate-100 font-semibold')}>
              {cells.map((text, i) => <td key={i} className={clsx(CELL, 'tabular-nums', !left.includes(i) && 'text-center')}>{text}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
      {!rows.length && <p className="border border-t-0 border-slate-300 py-[35px] text-center !text-[11.375px] text-slate-600">Không có dữ liệu khớp điều kiện lọc.</p>}
      <footer className="mt-auto text-right !text-[9.625px] tabular-nums text-slate-600">Trang {number}/{total}</footer>
    </article>
  );
}

/** Các trang giấy A4 của báo cáo, luôn ẩn trên màn hình. box: ref để lấy các trang khi tạo file. */
export function ReportPaper({ report, box }) {
  const table = tableOf(report);
  const pages = paginate(table.rows.length);
  return createPortal(
    <div ref={box} aria-hidden className="exam-report-print"><style>{PRINT_CSS}</style>{pages.map((range, i) => <Page key={i} {...{ report, table, range }} number={i + 1} total={pages.length} />)}</div>,
    document.body,
  );
}
