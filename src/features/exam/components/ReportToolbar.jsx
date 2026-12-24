import { useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Download, FileImage, FileSpreadsheet, FileText, FileType, Filter, Mail, Maximize, Minimize, MoveHorizontal, Presentation, Printer, Redo2, RefreshCw, Search, Sheet, Undo2, X, ZoomIn, ZoomOut } from 'lucide-react';
import clsx from 'clsx';
import { FORMATS } from '../data/reportFiles';
import { FOCUS } from './parts';
import { TextInput } from './inputs';
import { Popover } from './Popover';

const FORMAT_ICON = { pdf: FileText, xlsx: FileSpreadsheet, docx: FileType, pptx: Presentation, csv: Sheet, rtf: FileText, tiff: FileImage };

/** Nút công cụ luôn bấm được. Khi không có gì để làm thì bản xem trước tự báo lý do. */
const Tool = ({ icon: Icon, label, on, children, ...props }) => (
  <button type="button" aria-label={label} title={label} {...props} className={clsx(FOCUS, 'inline-flex h-9 min-w-9 cursor-pointer items-center justify-center gap-1 rounded-lg px-2 transition-colors', on ? 'bg-[#0284c7] text-white hover:bg-[#0369a1]' : 'text-[#0284c7] hover:bg-sky-50 dark:text-ioc-accent dark:hover:bg-ioc-accent-bg')}>
    <Icon size={17} aria-hidden />{children}
  </button>
);
const Group = ({ children }) => <div className="flex items-center gap-0.5 border-line px-2 sm:[&:not(:last-child)]:border-r">{children}</div>;

/** Ô gõ số trang, nhận khi bấm Enter hoặc rời ô */
function PageInput({ now, total, onPage }) {
  const [text, setText] = useState(String(now));
  const go = () => { const n = Math.min(total, Math.max(1, Number(text) || now)); setText(String(n)); if (n !== now) onPage(n); };
  return (
    <span className="flex items-center gap-1.5 px-1 text-[13px] tabular-nums text-ink">
      <TextInput compact value={text} inputMode="numeric" aria-label="Số trang" onChange={(e) => setText(e.target.value.replace(/\D/g, ''))} onBlur={go} onKeyDown={(e) => { if (e.key === 'Enter') go(); }} className="!w-11 !px-1 text-center" />
      <span>/ {total}</span>
    </span>
  );
}

function ExportMenu({ onExport }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const move = (e) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();
    const items = [...e.currentTarget.querySelectorAll('button')];
    const at = items.indexOf(document.activeElement);
    items[(at + (e.key === 'ArrowDown' ? 1 : at < 0 ? 0 : -1) + items.length) % items.length].focus();
  };
  return (
    <span ref={ref}>
      <Tool icon={Download} label="Xuất file" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}><ChevronDown size={14} aria-hidden /></Tool>
      {open && (
        <Popover anchor={ref} role="menu" aria-label="Xuất file" onKeyDown={move} onClose={() => setOpen(false)} className="w-[17.14rem] p-1.5">
          {Object.entries(FORMATS).map(([key, label]) => {
            const Icon = FORMAT_ICON[key];
            return <button key={key} type="button" role="menuitem" onClick={() => { setOpen(false); onExport(key); }} className={clsx(FOCUS, 'flex h-10 w-full items-center gap-3 rounded-lg px-3 text-left text-[13px] font-semibold text-ink hover:bg-bg-muted focus:bg-bg-muted')}><Icon size={17} className="shrink-0 text-brand" aria-hidden />{label}<span className="ml-auto text-xs text-ink-soft">.{key}</span></button>;
          })}
        </Popover>
      )}
    </span>
  );
}

/** Thanh công cụ của bản xem trước. Mọi việc do ReportPreview và ReportsScreen xử lý. */
export function ReportToolbar({ now, total, onPage, scale, onZoom, onFit, full, onFull, finding, onFind, filtering, onFilter, onBack, onForward, onClose, onRefresh, onExport, onPrint, onMail }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-y-1 border-b border-line px-2 py-2" role="toolbar" aria-label="Công cụ báo cáo">
      <Group>
        <Tool icon={Undo2} label="Báo cáo trước đó" onClick={onBack} />
        <Tool icon={Redo2} label="Báo cáo kế tiếp" onClick={onForward} />
        <Tool icon={X} label="Đóng báo cáo" onClick={onClose} />
        <Tool icon={RefreshCw} label="Làm mới" onClick={onRefresh} />
      </Group>
      <Group>
        <Tool icon={ChevronsLeft} label="Trang đầu" onClick={() => onPage(1)} />
        <Tool icon={ChevronLeft} label="Trang trước" onClick={() => onPage(now - 1)} />
        <PageInput key={now} now={now} total={total} onPage={onPage} />
        <Tool icon={ChevronRight} label="Trang sau" onClick={() => onPage(now + 1)} />
        <Tool icon={ChevronsRight} label="Trang cuối" onClick={() => onPage(total)} />
      </Group>
      <Group>
        <ExportMenu onExport={onExport} />
        <Tool icon={Printer} label="In" onClick={onPrint} />
        <Tool icon={Mail} label="Gửi email" onClick={onMail} />
        <Tool icon={Filter} label={filtering ? 'Ẩn bộ lọc' : 'Hiện bộ lọc'} aria-pressed={filtering} onClick={onFilter} />
      </Group>
      <Group>
        <Tool icon={ZoomOut} label="Thu nhỏ" onClick={() => onZoom(-1)} />
        <span className="w-11 text-center text-[13px] tabular-nums text-ink" aria-live="polite">{Math.round(scale * 100)}%</span>
        <Tool icon={ZoomIn} label="Phóng to" onClick={() => onZoom(1)} />
        <Tool icon={MoveHorizontal} label="Vừa bề ngang" onClick={onFit} />
        <Tool icon={full ? Minimize : Maximize} label={full ? 'Thoát toàn màn hình' : 'Toàn màn hình'} on={full} onClick={onFull} />
        <Tool icon={Search} label="Tìm trong báo cáo" on={finding} aria-pressed={finding} onClick={onFind} />
      </Group>
    </div>
  );
}
