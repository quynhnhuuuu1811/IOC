import { ChevronLeft, ChevronRight } from 'lucide-react';
import { IconButton } from './parts';

export const PER_PAGE = 15;

/** Chân bảng: đang xem dòng nào và nút chuyển trang */
export function Pager({ page, total, noun, onChange }) {
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));
  const start = (page - 1) * PER_PAGE;
  return (
    <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-5 py-3 text-[13px] text-ink-soft">
      <span>{start + 1} đến {Math.min(total, start + PER_PAGE)} trong {total} {noun}</span>
      {pages > 1 && (
        <span className="flex items-center gap-1">
          <IconButton icon={ChevronLeft} label="Trang trước" reason={page === 1 && 'Đang ở trang đầu'} onClick={() => onChange(page - 1)} />
          <span className="px-2 tabular-nums text-ink">Trang {page}/{pages}</span>
          <IconButton icon={ChevronRight} label="Trang sau" reason={page === pages && 'Đang ở trang cuối'} onClick={() => onChange(page + 1)} />
        </span>
      )}
    </footer>
  );
}
