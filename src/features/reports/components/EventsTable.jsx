import clsx from 'clsx';
import { FileText, ExternalLink, ChevronLeft, ChevronRight } from 'lucide-react';
import { Dialog } from '@/features/sop/components/Dialog';
import { SEVERITY, STATUS } from '../reportUtils';

const TH = 'whitespace-nowrap px-4 py-3';

/** Bảng chi tiết sự kiện & chỉ số + phân trang (offset/limit như bản gốc). */
export default function EventsTable({ rows, total, page, pageSize, onPage, onPageSize, loading, onSelect }) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  const from = total ? (page - 1) * pageSize + 1 : 0;
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col justify-between gap-2 border-b border-slate-100 px-4 py-3.5 dark:border-slate-800 sm:flex-row sm:items-center">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"><FileText size={15} /></span>
          <h3 className="m-0 truncate text-sm font-bold text-slate-800 dark:text-slate-100">Danh sách chi tiết sự kiện &amp; chỉ số</h3>
        </div>
        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-slate-600 dark:bg-slate-800 dark:text-slate-300">Tổng số: <strong className="text-slate-900 dark:text-slate-100">{total.toLocaleString('vi-VN')}</strong> sự kiện</span>
      </div>
      <div className={clsx('overflow-x-auto transition-opacity duration-150', loading && rows.length > 0 ? 'opacity-65' : 'opacity-100')}>
        <table className="w-full min-w-[760px] border-collapse text-left text-sm">
          <thead><tr className="border-b border-slate-200/80 bg-slate-50/90 text-[10px] font-semibold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-slate-800/60 dark:text-slate-300">
            <th className={TH}>Mã</th><th className={TH}>Thời gian</th><th className={TH}>Khu vực</th><th className={TH}>Lĩnh vực</th><th className="px-4 py-3">Sự kiện / Chỉ số</th><th className={TH}>Mức độ</th><th className={TH}>Trạng thái</th>
          </tr></thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
            {loading && rows.length === 0 ? Array.from({ length: 5 }).map((_, i) => (
              <tr key={i}>{Array.from({ length: 7 }).map((__, j) => <td key={j} className="px-4 py-3"><div className="h-4 w-24 animate-pulse rounded bg-slate-200 dark:bg-slate-700" /></td>)}</tr>
            )) : rows.length === 0 ? (
              <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-500">Chưa có dữ liệu báo cáo trong khoảng thời gian đã chọn</td></tr>
            ) : rows.map((n) => (
              <tr key={n.id} onClick={() => onSelect(n)} className="group cursor-pointer transition-colors hover:bg-slate-50/90 dark:hover:bg-slate-800/50">
                <td className="whitespace-nowrap px-4 py-3 text-xs font-bold tabular-nums text-sky-700 dark:text-sky-400"><span className="inline-flex items-center gap-1.5">{n.code}<ExternalLink size={13} className="opacity-40 transition-opacity group-hover:opacity-100" /></span></td>
                <td className="whitespace-nowrap px-4 py-3 text-xs tabular-nums text-slate-600 dark:text-slate-300">{n.time}</td>
                <td className="whitespace-nowrap px-4 py-3 text-xs font-semibold text-slate-900 dark:text-slate-100">{n.zone || '—'}</td>
                <td className="whitespace-nowrap px-4 py-3 text-xs"><span className="inline-flex items-center rounded-md border border-slate-200/70 bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">{n.domainName || n.domain}</span></td>
                <td className="max-w-md px-4 py-3 text-xs text-slate-800 dark:text-slate-200"><div className="font-semibold text-slate-900 dark:text-slate-100">{n.cat}</div>{n.text && <div className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">{n.text}</div>}</td>
                <td className="whitespace-nowrap px-4 py-3 text-xs"><span className={clsx('inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider', (SEVERITY[n.sev] ?? SEVERITY.low)[1])}>{(SEVERITY[n.sev] ?? SEVERITY.low)[0]}</span></td>
                <td className="whitespace-nowrap px-4 py-3 text-xs"><span className={clsx('inline-flex items-center rounded-md px-2 py-0.5 text-[10px] font-semibold', (STATUS[n.st] ?? STATUS.resolved)[1])}>{(STATUS[n.st] ?? STATUS.resolved)[0]}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {total > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-4 py-3 text-xs text-slate-500 print:hidden dark:border-slate-800">
          <div className="flex items-center gap-2"><span>Hiển thị</span>
            <select value={pageSize} onChange={(e) => onPageSize(+e.target.value)} aria-label="Số dòng mỗi trang" className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs dark:border-slate-700 dark:bg-slate-800">{[10, 20, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}</select>
            <span>{from}–{Math.min(page * pageSize, total)} / {total.toLocaleString('vi-VN')}</span></div>
          <div className="flex items-center gap-1.5"><span className="px-1">Trang {page} / {pages}</span>
            <button type="button" aria-label="Trang trước" disabled={page <= 1} onClick={() => onPage(page - 1)} className="rounded-md border border-slate-200 p-1 disabled:opacity-40 dark:border-slate-700"><ChevronLeft size={14} /></button>
            <button type="button" aria-label="Trang sau" disabled={page >= pages} onClick={() => onPage(page + 1)} className="rounded-md border border-slate-200 p-1 disabled:opacity-40 dark:border-slate-700"><ChevronRight size={14} /></button>
          </div>
        </div>
      )}
    </section>
  );
}

/** Hộp thoại chi tiết một sự kiện báo cáo. */
export function EventDetail({ ev, onClose }) {
  const place = [ev?.areaName, ev?.zoneName].filter((x, i, a) => x && a.indexOf(x) === i).join(' · ') || ev?.zone || '—';
  return (
    <Dialog open={!!ev} onClose={onClose} title="Chi tiết sự kiện báo cáo" icon={FileText}>
      {ev && (
        <div className="space-y-3">
          <div className="font-mono text-xs font-bold text-sky-700">{ev.code}</div>
          <div className="grid grid-cols-2 gap-3">
            {[['Thời gian', ev.time], ['Lĩnh vực', ev.domainName || ev.domain], ['Khu vực', place], ['Thiết bị / Nguồn', ev.deviceName || '—']].map(([k, v]) => (
              <div key={k} className="rounded-xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800"><div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">{k}</div><div className="mt-1 text-sm font-semibold">{v || '—'}</div></div>
            ))}
          </div>
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700"><div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Sự kiện / Chỉ số</div><div className="mt-1 font-semibold">{ev.cat}</div>{ev.valueText && <div className="text-xs text-slate-500">{ev.valueText}</div>}</div>
          {ev.resolutionNote && <div className="rounded-xl border border-slate-200 p-3 text-sm dark:border-slate-700"><div className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Kết quả / Ghi chú xử lý</div>{ev.resolutionNote}</div>}
          {ev.snapshotUrl && <div><span className="mb-1.5 block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Hình ảnh ghi nhận</span><img src={ev.snapshotUrl} alt={ev.cat} className="w-full rounded-xl border border-slate-200 dark:border-slate-700" /></div>}
        </div>
      )}
    </Dialog>
  );
}
