import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from 'lucide-react';
import { EventsDropdown } from './EventsDropdown';

const NAV = 'inline-flex items-center justify-center w-8 h-8 text-xs font-medium rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-sky-50 hover:text-sky-600 transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer shadow-2xs';
const NUM = 'min-w-8 h-8 px-2 inline-flex items-center justify-center text-xs font-semibold rounded-lg border transition-colors cursor-pointer shadow-2xs';

/** 1 … (trang hiện tại ±1) … trang cuối — giống hàm phân trang của bản gốc */
function pageList(cur, count) {
  const keep = [];
  for (let p = 1; p <= count; p += 1) if (p === 1 || p === count || Math.abs(p - cur) <= 1) keep.push(p);
  const out = [];
  keep.forEach((p, i) => { if (i && p - keep[i - 1] > 1) out.push(`gap${p}`); out.push(p); });
  return out;
}

export function EventsPagination({ page, pageSize, total, onPage, onPageSize }) {
  const count = Math.max(1, Math.ceil(total / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(total, page * pageSize);
  return (
    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 p-4 border-t border-slate-200 bg-slate-50/50 text-xs sm:text-sm">
      <div className="text-slate-500 font-medium">Đang hiển thị từ {from} đến {to} trong tổng số {total} sự kiện.</div>
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <span className="text-slate-500 whitespace-nowrap">Số phần tử/trang:</span>
          <div className="w-[80px]">
            <EventsDropdown size="sm" value={pageSize} onChange={(v) => onPageSize(Number(v))}
              options={[10, 25, 50, 100].map((n) => ({ value: n, label: String(n) }))} />
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <button type="button" className={NAV} disabled={page <= 1} onClick={() => onPage(1)} title="Trang đầu" aria-label="Trang đầu"><ChevronsLeft size={16} className="shrink-0" /></button>
          <button type="button" className={NAV} disabled={page <= 1} onClick={() => onPage(page - 1)} title="Trang trước" aria-label="Trang trước"><ChevronLeft size={16} className="shrink-0" /></button>
          {pageList(page, count).map((p) => (typeof p === 'string'
            ? <span key={p} className="px-1 text-xs font-bold text-slate-400 select-none">…</span>
            : (
              <button key={p} type="button" aria-label={`Trang ${p}`} aria-current={p === page ? 'page' : undefined} onClick={() => onPage(p)}
                className={`${NUM} ${p === page ? 'bg-sky-600 text-white border-sky-600' : 'border-slate-200 bg-white text-slate-700 hover:bg-sky-50 hover:text-sky-600'}`}>
                {p}
              </button>
            )))}
          <button type="button" className={NAV} disabled={page >= count} onClick={() => onPage(page + 1)} title="Trang sau" aria-label="Trang sau"><ChevronRight size={16} className="shrink-0" /></button>
          <button type="button" className={NAV} disabled={page >= count} onClick={() => onPage(count)} title="Trang cuối" aria-label="Trang cuối"><ChevronsRight size={16} className="shrink-0" /></button>
        </div>
      </div>
    </div>
  );
}
