import clsx from 'clsx';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { FOCUS } from './parts';

export const PER_PAGE = 15;

const PG_BTN = clsx(FOCUS, 'flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 shadow-2xs transition-colors hover:border-slate-300 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-ioc-border dark:bg-ioc-panel2 dark:text-ioc-text dark:hover:bg-slate-800');

/**
 * Chân bảng đồng bộ phân trang của AIOC (/devices): tổng số bên trái, nút số trang bên phải.
 * compact: chỉ hiện "trang / số trang" giữa hai nút, dùng cho khung hẹp như cây kỳ thi.
 */
export function Pager({ page, total, noun, onChange, perPage = PER_PAGE, compact = false }) {
  const pages = Math.max(1, Math.ceil(total / perPage));
  const start = (page - 1) * perPage;
  const nums = Array.from({ length: pages }, (_, i) => i + 1).filter(
    (n) => pages <= 7 || n === 1 || n === pages || Math.abs(n - page) <= 1,
  );
  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-white px-4 py-3 text-xs font-medium text-slate-500 dark:border-ioc-border dark:bg-ioc-panel dark:text-ioc-muted">
      <span className="tabular-nums">
        Hiển thị <strong className="font-semibold text-slate-800 dark:text-ioc-text">{start + 1}–{Math.min(total, start + perPage)}</strong> / {total} {noun}
      </span>
      <div className="flex items-center gap-1.5">
        <button type="button" className={PG_BTN} disabled={page <= 1} onClick={() => onChange(page - 1)} aria-label="Trang trước" title="Trang trước">
          <ChevronLeft size={15} aria-hidden />
        </button>
        {compact && <span className="min-w-[3.14rem] text-center font-semibold tabular-nums text-slate-700 dark:text-ioc-text">{page} / {pages}</span>}
        {!compact && nums.map((n, idx) => (
          <span key={n} className="inline-flex items-center gap-1.5">
            {idx > 0 && n - nums[idx - 1] > 1 && <span className="px-1 text-slate-400">…</span>}
            <button
              type="button"
              onClick={() => onChange(n)}
              aria-current={n === page ? 'page' : undefined}
              className={clsx(
                FOCUS,
                'flex h-8 min-w-[2.29rem] cursor-pointer items-center justify-center rounded-lg border px-2 text-[13px] font-semibold tabular-nums transition-colors',
                n === page
                  ? 'border-[#0284c7] bg-[#0284c7] text-white shadow-xs'
                  : 'border-slate-200 bg-slate-50 text-slate-700 shadow-2xs hover:bg-slate-100 dark:border-ioc-border dark:bg-ioc-panel2 dark:text-ioc-text dark:hover:bg-slate-800',
              )}
            >
              {n}
            </button>
          </span>
        ))}
        <button type="button" className={PG_BTN} disabled={page >= pages} onClick={() => onChange(page + 1)} aria-label="Trang sau" title="Trang sau">
          <ChevronRight size={15} aria-hidden />
        </button>
      </div>
    </footer>
  );
}
