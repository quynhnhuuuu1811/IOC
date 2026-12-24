import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronDown, ChevronUp } from 'lucide-react';
import clsx from 'clsx';
import { DETAIL_COLUMNS, DETAIL_WIDTHS, REPORT_STATUS, SUMMARY_WIDTHS, paginate } from '../data/report';
import { fold } from '../data/sheetTable';
import { IconButton, PANEL } from './parts';
import { ReportToolbar } from './ReportToolbar';

const PAPER = { width: 1123, height: 794 }; // A4 ngang ở 96 điểm mỗi inch
const ZOOM = { min: 0.5, max: 1.5, step: 0.1 };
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

/* Trang giấy luôn nền trắng chữ đen, kể cả khi ứng dụng ở chế độ tối */
const CELL = 'h-7 truncate border border-slate-300 px-2 text-[12px]';
// CSS chung ép th viết hoa, không xuống dòng, lề rộng; ở tờ giấy cột hẹp nên phải cho xuống dòng
const HEAD = 'border border-slate-300 bg-slate-100 !whitespace-normal !px-1 !py-1 !text-center text-[12px] font-semibold !normal-case leading-tight !tracking-normal';
const STATUS_COLOR = { tu_dong: 'text-emerald-700', thu_cong: 'text-sky-700', cho: 'text-amber-700', hau_kiem: 'text-rose-700', chua_du: 'text-amber-700', vang: 'text-slate-600' };
// Bảng tổng hợp: số lượt cần chú ý (lớn hơn 0) được tô màu. Vị trí trong counts, ô đầu là tổng lượt.
const COUNT_COLOR = Object.keys(REPORT_STATUS).reduce((out, key, i) => (['hau_kiem', 'chua_du'].includes(key) ? { ...out, [i + 1]: STATUS_COLOR[key] } : out), {});
const LEFT_ALIGNED = new Set([2, 5]); // họ tên, khu vực

const markOf = (key, marks) => (key === marks?.current ? '[&>*]:!bg-amber-300' : marks?.keys.has(key) && '[&>*]:!bg-amber-100');

function SummaryTable({ lines, marks }) {
  return (
    <table className="w-full table-fixed border-collapse">
      <colgroup>{SUMMARY_WIDTHS.map((width, i) => <col key={i} style={{ width: `${width}%` }} />)}</colgroup>
      <thead>
        <tr>
          <th rowSpan={2} className={HEAD}>STT</th><th rowSpan={2} className={HEAD}>Phần thi / Khu vực</th><th rowSpan={2} className={HEAD}>Cơ sở</th><th rowSpan={2} className={HEAD}>Tổng lượt</th>
          <th colSpan={2} scope="colgroup" className={HEAD}>Xác thực</th><th colSpan={4} scope="colgroup" className={HEAD}>Chưa hoàn tất</th><th rowSpan={2} className={HEAD}>Tỷ lệ hợp lệ</th>
        </tr>
        <tr>{['Tự động', 'Thủ công', 'Chờ nhận diện', 'Cần hậu kiểm', 'Chưa đủ căn cứ', 'Vắng mặt'].map((h) => <th key={h} className={clsx(HEAD, h === REPORT_STATUS.chua_du && '!bg-amber-50 !text-amber-800')}>{h}</th>)}</tr>
      </thead>
      <tbody>
        {lines.map((x) => {
          const strong = x.kind === 'group' || x.kind === 'total';
          if (x.kind === 'note') return <tr key={x.key}><td className={CELL} /><td colSpan={10} className={clsx(CELL, 'text-slate-600')}>{x.label}</td></tr>;
          return (
            <tr key={x.key} data-line={x.key} className={clsx(markOf(x.key, marks), strong && 'font-semibold', x.kind === 'group' && 'bg-slate-50', x.kind === 'total' && 'bg-slate-100')}>
              {x.kind === 'row' && <td className={clsx(CELL, 'text-center tabular-nums')}>{x.no}</td>}
              <th scope="row" colSpan={strong ? 3 : 1} title={x.label} className={clsx(CELL, 'text-left', strong ? 'font-semibold' : 'font-normal')}>{x.label}</th>
              {x.kind === 'row' && <td className={clsx(CELL, 'text-center')}>{x.center}</td>}
              {[...x.counts, x.rate].map((n, i) => <td key={i} className={clsx(CELL, 'text-center tabular-nums', n > 0 && COUNT_COLOR[i] && ['font-semibold', COUNT_COLOR[i]])}>{n}</td>)}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

const DetailTable = ({ lines, marks }) => (
  <table className="w-full table-fixed border-collapse">
    <colgroup>{DETAIL_WIDTHS.map((width, i) => <col key={i} style={{ width: `${width}%` }} />)}</colgroup>
    <thead><tr>{DETAIL_COLUMNS.map((h) => <th key={h} scope="col" className={clsx(HEAD, 'h-9')}>{h}</th>)}</tr></thead>
    <tbody>
      {lines.map((x) => (
        <tr key={x.key} data-line={x.key} className={clsx(markOf(x.key, marks))}>{x.cells.map((text, i) => <td key={i} title={String(text)} className={clsx(CELL, 'tabular-nums', !LEFT_ALIGNED.has(i) && 'text-center', i === 8 && clsx('font-medium', STATUS_COLOR[x.status]))}>{text}</td>)}</tr>
      ))}
    </tbody>
  </table>
);

function Page({ report, lines, number, total, marks }) {
  const Table = report.type === 'summary' ? SummaryTable : DetailTable;
  return (
    <article style={PAPER} className="flex flex-col overflow-hidden bg-white px-11 pb-6 pt-9 text-slate-900" aria-label={`Trang ${number} trên ${total}`}>
      {number === 1 && (
        <header className="mb-4">
          <h2 className="bg-slate-50 py-2 text-center text-[21px] font-bold uppercase leading-tight">{report.title}</h2>
          <dl className="mx-auto mt-3 grid max-w-[860px] grid-cols-2 gap-x-12 gap-y-1.5 text-[13px]">
            {report.conditions.map(([label, value]) => <div key={label} className="flex gap-2"><dt className="w-[110px] shrink-0 text-slate-600">{label}:</dt><dd className="min-w-0 font-medium">{value}</dd></div>)}
          </dl>
        </header>
      )}
      <Table {...{ lines, marks }} />
      {!report.lines.length && <p className="border border-t-0 border-slate-300 py-10 text-center text-[13px] text-slate-600">Không có dữ liệu khớp điều kiện lọc.</p>}
      <footer className="mt-auto text-right text-[11px] tabular-nums text-slate-600">Trang {number}/{total}</footer>
    </article>
  );
}

/** Hàng tìm chữ trong báo cáo. Enter là kết quả kế, Shift + Enter là kết quả trước. */
function FindBar({ text, onText, at, count, onStep, onClose }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 border-b border-line bg-bg-muted px-4 py-2" role="search">
      <input autoFocus type="search" value={text} aria-label="Tìm trong báo cáo" placeholder="Tên, SBD, CCCD, khu vực" onChange={(e) => onText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') onStep(e.shiftKey ? -1 : 1); if (e.key === 'Escape') onClose(); }} className="input !h-9 !w-[280px] max-w-full !text-[14px]" />
      <span role="status" className="min-w-[96px] text-center text-[13px] tabular-nums text-ink-soft">{text.trim() ? (count ? `${at + 1}/${count} kết quả` : 'Không tìm thấy') : ''}</span>
      <IconButton icon={ChevronUp} label="Kết quả trước" onClick={() => onStep(-1)} />
      <IconButton icon={ChevronDown} label="Kết quả sau" onClick={() => onStep(1)} />
    </div>
  );
}

const textOf = (line) => fold(line.cells ? line.cells.join(' ') : `${line.label} ${line.center ?? ''}`);

/**
 * Khung xem trước: thanh công cụ và từng trang giấy A4. stale: bộ lọc đã đổi nhưng chưa bấm Báo cáo.
 * onExport(loại, các trang giấy) và onMail(các trang giấy) chạy xong thì trả về câu báo kết quả; onBack, onForward, onRefresh cũng vậy.
 */
export function ReportPreview({ report, page, onPage, onExport, onMail, onBack, onForward, onRefresh, onClose, filtering, onFilter, stale }) {
  const frame = useRef(null);
  const desk = useRef(null);
  const printed = useRef(null);
  const [zoom, setZoom] = useState(null); // null: vừa bề ngang khung, không quá 100%
  const [fit, setFit] = useState(1);
  const [full, setFull] = useState(false);
  const [hint, setHint] = useState(null); // { text } câu báo ngắn, tự tắt
  const [find, setFind] = useState(null); // { text, at } khi đang mở ô tìm
  useEffect(() => {
    const watcher = new window.ResizeObserver(([entry]) => setFit(Math.min(1, Math.floor((entry.contentRect.width / PAPER.width) * 100) / 100)));
    watcher.observe(desk.current);
    const onFull = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFull);
    return () => { watcher.disconnect(); document.removeEventListener('fullscreenchange', onFull); };
  }, []);
  useEffect(() => {
    if (!hint || hint.wait) return undefined;
    const timer = window.setTimeout(() => setHint(null), 3500);
    return () => window.clearTimeout(timer);
  }, [hint]);

  const pages = paginate(report.lines);
  const now = Math.min(page, pages.length);
  const scale = zoom ?? fit;
  const say = (text) => setHint({ text });

  const query = fold(find?.text ?? '');
  const hits = query ? pages.flatMap((lines, i) => lines.filter((x) => textOf(x).includes(query)).map((x) => ({ key: x.key, page: i + 1 }))) : [];
  const at = Math.min(find?.at ?? 0, Math.max(0, hits.length - 1));
  const current = hits[at];
  const marks = current && { current: current.key, keys: new Set(hits.map((h) => h.key)) };
  const currentKey = current?.key;
  const currentPage = current?.page;
  // Tới kết quả đang chọn: mở đúng trang rồi cuộn dòng đó vào tầm mắt
  useEffect(() => { if (currentKey && currentPage !== now) onPage(currentPage); }, [currentKey, currentPage]);
  useEffect(() => { if (currentKey) desk.current.querySelector(`[data-line="${window.CSS.escape(currentKey)}"]`)?.scrollIntoView({ block: 'nearest' }); }, [currentKey, now]);

  const goTo = (n) => {
    if (n < 1 || (n === now && n === 1)) return say(pages.length === 1 ? 'Báo cáo chỉ có 1 trang.' : 'Đang ở trang đầu.');
    if (n > pages.length || n === now) return say(pages.length === 1 ? 'Báo cáo chỉ có 1 trang.' : 'Đang ở trang cuối.');
    return onPage(n);
  };
  const step = (by) => {
    const next = Math.min(ZOOM.max, Math.max(ZOOM.min, Math.round((scale + by * ZOOM.step) * 10) / 10));
    if (next === scale) say(by > 0 ? 'Đã phóng to hết mức.' : 'Đã thu nhỏ hết mức.');
    setZoom(next);
  };
  const make = async (work) => {
    if (hint?.wait) return;
    setHint({ text: 'Đang tạo file...', wait: true });
    try { say(await work([...printed.current.querySelectorAll('article')])); } catch { say('Chưa tạo được file. Bấm lại để thử lần nữa.'); }
  };
  const sheet = (lines, i, extra) => <Page key={i} {...{ report, lines, ...extra }} number={i + 1} total={pages.length} />;

  return (
    <section ref={frame} className={clsx(PANEL, 'relative min-w-0', full ? 'flex flex-col overflow-hidden !rounded-none' : 'overflow-hidden')} aria-label="Bản xem trước báo cáo">
      <ReportToolbar {...{ now, scale, full, filtering, onFilter, onClose }} total={pages.length} onPage={goTo} onZoom={step} onFit={() => setZoom(null)}
        onFull={() => (document.fullscreenElement ? document.exitFullscreen() : frame.current.requestFullscreen())}
        finding={Boolean(find)} onFind={() => setFind(find ? null : { text: '', at: 0 })}
        onBack={() => say(onBack())} onForward={() => say(onForward())} onRefresh={() => say(onRefresh())}
        onExport={(format) => make((sheets) => onExport(format, sheets))} onMail={() => make(onMail)} onPrint={() => window.print()} />
      {find && <FindBar text={find.text} at={at} count={hits.length} onText={(text) => setFind({ text, at: 0 })} onStep={(by) => hits.length && setFind({ ...find, at: (at + by + hits.length) % hits.length })} onClose={() => setFind(null)} />}
      {stale && <p role="status" className="border-b border-line bg-amber-50 px-4 py-2 text-center text-[13px] text-amber-800 dark:bg-amber-900/40 dark:text-amber-200">Bộ lọc đã đổi. Bấm Báo cáo để cập nhật.</p>}
      <div className="relative min-h-0 flex-1">
        <p role="status" className={hint ? 'absolute left-1/2 top-3 z-10 max-w-[calc(100%-24px)] -translate-x-1/2 rounded-lg bg-slate-800 px-4 py-2 text-[14px] text-white shadow-lg' : 'sr-only'}>{hint?.text}</p>
        <div className="h-full overflow-auto bg-slate-200 p-3 dark:bg-slate-800 sm:p-6">
          <div ref={desk}>
            <div className="mx-auto w-fit shadow-lg" style={{ zoom: scale }}>{sheet(pages[now - 1], now - 1, { marks })}</div>
          </div>
        </div>
      </div>
      {createPortal(<div ref={printed} aria-hidden className="exam-report-print"><style>{PRINT_CSS}</style>{pages.map((lines, i) => sheet(lines, i))}</div>, document.body)}
    </section>
  );
}
