import { Eye, FileUp, Pencil, Plus, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { EmptyState } from '@/components/ui/EmptyState';
import { PER_PAGE, Pager } from './Pager';
import { ACTION_CELL, ACTION_HEAD, Action, CAMERA_TONE, ExportButton, IconButton, ListHeader, PANEL, Pill, TABLE_HEAD } from './parts';
import { CAMERA_STATUS } from '../data/mockData';

const SOFT = 'text-slate-500 dark:text-ioc-muted';
const PLAIN = 'text-slate-700 dark:text-ioc-muted';
const STRONG = 'font-medium text-slate-800 dark:text-ioc-text';

/**
 * Bảng thiết bị dùng chung cho tab Camera và Face Terminal: hai tab cùng cột, chỉ khác tên gọi.
 * rows: [{ device, area, center, use, server }]. noun: tên gọi giữa câu; names: tiêu đề các cột riêng. lockOf trả về lý do không xóa được. children: bộ lọc, nằm giữa tiêu đề và bảng.
 */
export function DeviceList({ icon: Icon, noun, names, rows, page, onPage, lockOf, onOpen, onDelete, onAdd, onImport, onExport, children }) {
  const now = Math.min(page, Math.max(1, Math.ceil(rows.length / PER_PAGE)));
  const first = (now - 1) * PER_PAGE;
  const columns = ['STT', 'Cơ sở', names.id, names.name, 'Chức năng', 'Khu vực', names.server, 'Trạng thái', 'Thao tác'];
  return (
    <section className={clsx(PANEL, 'min-w-0 overflow-hidden')} aria-label={`Danh sách ${noun}`}>
      <ListHeader icon={Icon} title={`Danh sách ${noun} (${rows.length})`}>
        <Action icon={FileUp} iconClassName={SOFT} onClick={onImport}>Import Excel</Action>
        <ExportButton empty={rows.length ? null : `Chưa có ${noun} để xuất.`} onClick={onExport} />
        <Action icon={Plus} tone="primary" onClick={onAdd}>Thêm thiết bị</Action>
      </ListHeader>
      {children}
      {!rows.length ? <EmptyState icon={Icon} title={`Không có ${noun} nào`} description={`Bỏ bớt bộ lọc hoặc thêm ${noun} mới.`} /> : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[13px]">
              <thead className={TABLE_HEAD}><tr>{columns.map((h) => <th key={h} scope="col" className={clsx('whitespace-nowrap px-3 py-2.5 first:pl-4 last:pr-4', h === 'Thao tác' && ACTION_HEAD)}>{h}</th>)}</tr></thead>
              <tbody className="divide-y divide-slate-200/80 dark:divide-ioc-border">
                {rows.slice(first, first + PER_PAGE).map((r, i) => {
                  const { device: d, area, center, use, server } = r;
                  return (
                    <tr key={d.id} className="group transition-colors hover:bg-slate-50/90 dark:hover:bg-ioc-panel2 [&>*]:px-3 [&>*]:py-2.5 [&>*:first-child]:pl-4 [&>*:last-child]:pr-4">
                      <td className={clsx('tabular-nums', SOFT)}>{first + i + 1}</td>
                      <td className={clsx('whitespace-nowrap', center ? STRONG : SOFT)}>{center?.name ?? 'Chưa gán'}</td>
                      <td className="whitespace-nowrap"><code className="inline-block rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">{d.id}</code></td>
                      <td className="min-w-[120px] font-semibold text-slate-900 dark:text-ioc-text">{d.name}</td>
                      <td className={clsx('min-w-[140px]', PLAIN)}>{use}</td>
                      <td className={clsx('min-w-[140px]', area ? STRONG : SOFT)}>{area?.name ?? 'Chưa gán'}</td>
                      <td className={PLAIN}><span className="block max-w-[13rem] truncate" title={server}>{server ?? 'Chưa có'}</span></td>
                      <td><Pill tone={CAMERA_TONE[d.status]}>{CAMERA_STATUS[d.status]}</Pill></td>
                      <td className={ACTION_CELL}><span className="flex gap-1.5">
                        <IconButton icon={Eye} label={`Xem chi tiết ${d.id}`} onClick={() => onOpen(d)} />
                        <IconButton icon={Pencil} label={`Sửa ${d.id}`} onClick={() => onOpen(d, true)} />
                        <IconButton icon={Trash2} label={`Xóa ${d.id}`} danger reason={lockOf(d.id)} onClick={() => onDelete(r)} />
                      </span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pager noun={noun} page={now} total={rows.length} onChange={onPage} />
        </>
      )}
    </section>
  );
}
