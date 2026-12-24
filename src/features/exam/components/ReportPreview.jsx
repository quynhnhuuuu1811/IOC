import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { ChartColumn, ChevronDown, ChevronUp } from 'lucide-react';
import clsx from 'clsx';
import { EmptyState } from '@/components/ui/EmptyState';
import { fold } from '../data/sheetTable';
import { PER_PAGE, Pager } from './Pager';
import { IconButton } from './parts';
import { TextInput } from './inputs';
import { ReportPaper } from './ReportPaper';
import { ReportTable } from './ReportTable';
import { ReportToolbar } from './ReportToolbar';

const ZOOM = { min: 0.5, max: 1.5, step: 0.1 };
const NOUN = { summary: 'khu vực', detail: 'thí sinh' };

/** Hàng tìm chữ trong báo cáo. Enter là kết quả kế, Shift + Enter là kết quả trước. */
function FindBar({ text, onText, at, count, onStep, onClose }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-2 border-b border-line bg-bg-muted px-4 py-2" role="search">
      <TextInput compact autoFocus type="search" value={text} aria-label="Tìm trong báo cáo" placeholder="Khu vực, SBD, họ tên" onChange={(e) => onText(e.target.value)}
        onKeyDown={(e) => { if (e.key === 'Enter') onStep(e.shiftKey ? -1 : 1); if (e.key === 'Escape') onClose(); }} className="!w-[20rem] max-w-full" />
      <span role="status" className="min-w-[6.86rem] text-center text-[13px] tabular-nums text-ink-soft">{text.trim() ? (count ? `${at + 1}/${count} kết quả` : 'Không tìm thấy') : ''}</span>
      <IconButton icon={ChevronUp} label="Kết quả trước" onClick={() => onStep(-1)} />
      <IconButton icon={ChevronDown} label="Kết quả sau" onClick={() => onStep(1)} />
    </div>
  );
}

const textOf = (x) => fold([x.sbd, x.name, x.exam, x.area, x.stage, x.center, x.state?.label].filter(Boolean).join(' '));

/**
 * Nội dung báo cáo: thanh công cụ, bảng có phân trang. File PDF, bản in lấy từ các trang giấy ẩn (ReportPaper).
 * onExport(loại, các trang giấy) và onMail(các trang giấy) chạy xong thì trả về câu báo kết quả; onBack, onForward, onRefresh cũng vậy.
 */
export function ReportPreview({ report, page, onPage, onExport, onMail, onBack, onForward, onRefresh, onClose, filtering, onFilter, backLabel }) {
  const frame = useRef(null);
  const desk = useRef(null);
  const printed = useRef(null);
  const [zoom, setZoom] = useState(1);
  const [fitting, setFitting] = useState(false); // vừa bấm Vừa bề ngang, chờ đo bảng ở cỡ 100%
  const [full, setFull] = useState(false);
  const [hint, setHint] = useState(null); // { text } câu báo ngắn, tự tắt
  const [find, setFind] = useState(null); // { text, at } khi đang mở ô tìm
  useEffect(() => {
    const onFull = () => setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFull);
    return () => document.removeEventListener('fullscreenchange', onFull);
  }, []);
  useEffect(() => {
    if (!hint || hint.wait) return undefined;
    const timer = window.setTimeout(() => setHint(null), 3500);
    return () => window.clearTimeout(timer);
  }, [hint]);
  // Bảng rộng hơn khung thì thu nhỏ cho vừa, còn lại giữ 100%
  useLayoutEffect(() => {
    if (!fitting) return;
    const { clientWidth, scrollWidth } = desk.current;
    setZoom(Math.max(ZOOM.min, Math.floor((clientWidth / scrollWidth) * 100) / 100));
    setFitting(false);
  }, [fitting]);

  const { type, lines } = report;
  const pageCount = Math.max(1, Math.ceil(lines.length / PER_PAGE));
  const now = Math.min(page, pageCount);
  const say = (text) => setHint({ text });

  const query = fold(find?.text ?? '');
  const hits = query ? lines.flatMap((x, i) => (textOf(x).includes(query) ? [{ key: x.key, page: Math.floor(i / PER_PAGE) + 1 }] : [])) : [];
  const at = Math.min(find?.at ?? 0, Math.max(0, hits.length - 1));
  const current = hits[at];
  const marks = current && { current: current.key, keys: new Set(hits.map((h) => h.key)) };
  const currentKey = current?.key;
  const currentPage = current?.page;
  // Tới kết quả đang chọn: mở đúng trang rồi cuộn dòng đó vào tầm mắt
  useEffect(() => { if (currentKey && currentPage !== now) onPage(currentPage); }, [currentKey, currentPage]);
  useEffect(() => { if (currentKey) desk.current.querySelector(`[data-line="${window.CSS.escape(currentKey)}"]`)?.scrollIntoView({ block: 'nearest' }); }, [currentKey, now]);

  const goTo = (n) => {
    if (n < 1 || (n === now && n === 1)) return say(pageCount === 1 ? 'Báo cáo chỉ có 1 trang.' : 'Đang ở trang đầu.');
    if (n > pageCount || n === now) return say(pageCount === 1 ? 'Báo cáo chỉ có 1 trang.' : 'Đang ở trang cuối.');
    return onPage(n);
  };
  const step = (by) => {
    const next = Math.min(ZOOM.max, Math.max(ZOOM.min, Math.round((zoom + by * ZOOM.step) * 10) / 10));
    if (next === zoom) say(by > 0 ? 'Đã phóng to hết mức.' : 'Đã thu nhỏ hết mức.');
    setZoom(next);
  };
  const make = async (work) => {
    if (hint?.wait) return;
    setHint({ text: 'Đang tạo file...', wait: true });
    try { say(await work([...printed.current.querySelectorAll('article')])); } catch { say('Chưa tạo được file. Bấm lại để thử lần nữa.'); }
  };

  return (
    <>
      <section ref={frame} className={clsx('min-w-0', full && 'overflow-y-auto bg-white dark:bg-ioc-panel')} aria-label="Báo cáo">
        <ReportToolbar {...{ now, full, filtering, onFilter, onClose }} scale={zoom} total={pageCount} onPage={goTo} onZoom={step} onFit={() => { setZoom(1); setFitting(true); }}
          onFull={() => (document.fullscreenElement ? document.exitFullscreen() : frame.current.requestFullscreen())}
          finding={Boolean(find)} onFind={() => setFind(find ? null : { text: '', at: 0 })}
          onBack={() => say(onBack())} onForward={() => say(onForward())} onRefresh={() => say(onRefresh())}
          onExport={(format) => make((sheets) => onExport(format, sheets))} onMail={() => make(onMail)} onPrint={() => window.print()} />
        {find && <FindBar text={find.text} at={at} count={hits.length} onText={(text) => setFind({ text, at: 0 })} onStep={(by) => hits.length && setFind({ ...find, at: (at + by + hits.length) % hits.length })} onClose={() => setFind(null)} />}
        <div className="relative">
          <p role="status" className={hint ? 'absolute left-1/2 top-3 z-10 max-w-[calc(100%-24px)] -translate-x-1/2 rounded-lg bg-slate-800 px-4 py-2 text-[13px] text-white shadow-lg' : 'sr-only'}>{hint?.text}</p>
          <div ref={desk} className="overflow-x-auto">
            {lines.length ? <div style={{ zoom }}><ReportTable {...{ type, marks, backLabel }} lines={lines.slice((now - 1) * PER_PAGE, now * PER_PAGE)} /></div>
              : <EmptyState icon={ChartColumn} title="Không có dữ liệu" description="Mở rộng khoảng thời gian hoặc bỏ bớt bộ lọc." />}
          </div>
        </div>
        {lines.length > 0 && <Pager noun={NOUN[type]} page={now} total={lines.length} onChange={onPage} />}
      </section>
      <ReportPaper report={report} box={printed} />
    </>
  );
}
