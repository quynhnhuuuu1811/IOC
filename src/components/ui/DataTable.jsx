import clsx from 'clsx';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Spinner } from './Spinner';
import { EmptyState, ErrorState } from './EmptyState';
import { fmtNumber } from '@/lib/format';

/**
 * columns: [{ key, header, render?(row), className?, align? }]
 * pagination (tùy chọn): { page, pageSize, total, onChange(page) } — page bắt đầu từ 1
 */
export function DataTable({ columns, rows, rowKey = (r, i) => r.id ?? i, loading, error, empty, onRowClick, pagination, className }) {
  return (
    <div className={clsx('card overflow-hidden', className)}>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="bg-bg-muted text-xs uppercase tracking-wide text-ink-soft">
            <tr>{columns.map((c) => <th key={c.key} scope="col" className={clsx('whitespace-nowrap px-4 py-2.5 font-semibold', c.align === 'right' && 'text-right', c.className)}>{c.header}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-line">
            {!loading && !error && rows?.map((r, i) => (
              <tr key={rowKey(r, i)} onClick={onRowClick ? () => onRowClick(r) : undefined}
                className={clsx('hover:bg-bg-muted/60', onRowClick && 'cursor-pointer')}>
                {columns.map((c) => <td key={c.key} className={clsx('px-4 py-2.5 align-middle', c.align === 'right' && 'text-right tabular-nums', c.className)}>{c.render ? c.render(r, i) : r[c.key] ?? '—'}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {loading && <div className="flex justify-center py-10"><Spinner /></div>}
      {!loading && error && <ErrorState error={error} />}
      {!loading && !error && !rows?.length && (empty ?? <EmptyState />)}
      {pagination && <Pager {...pagination} />}
    </div>
  );
}

function Pager({ page, pageSize, total, onChange }) {
  const pages = Math.max(1, Math.ceil((total || 0) / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0;
  const to = Math.min(page * pageSize, total || 0);
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-2.5 text-xs text-ink-soft">
      <span>{fmtNumber(from)}–{fmtNumber(to)} / {fmtNumber(total || 0)}</span>
      <div className="flex items-center gap-1">
        <button type="button" aria-label="Trang trước" disabled={page <= 1} onClick={() => onChange(page - 1)} className="rounded-md p-1.5 hover:bg-bg-muted disabled:opacity-40"><ChevronLeft className="h-4 w-4" /></button>
        <span className="px-2 tabular-nums">{page} / {pages}</span>
        <button type="button" aria-label="Trang sau" disabled={page >= pages} onClick={() => onChange(page + 1)} className="rounded-md p-1.5 hover:bg-bg-muted disabled:opacity-40"><ChevronRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
