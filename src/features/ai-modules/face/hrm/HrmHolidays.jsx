import { useMemo, useState } from 'react';
import { CalendarDays, Plus, Trash2, RefreshCw } from 'lucide-react';
import { useApi, useApiMutation, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import {
  Panel, PanelTitle, Btn, TableWrap, Th, Tr, Td, EmptyRow, LoadingRow,
  ConfirmModal, inputCls, useNotice, errMsg,
} from '../ui';

export default function HrmHolidays() {
  const { hrmProfile } = useAuth();
  const [notice, notify] = useNotice();
  const [year, setYear] = useState('2026');
  const [date, setDate] = useState('');
  const [name, setName] = useState('');
  const [isPaid, setIsPaid] = useState(true);
  const [isRecurring, setIsRecurring] = useState(false);
  const [del, setDel] = useState(null);

  const canEdit = !hrmProfile || !!(hrmProfile.can?.edit || hrmProfile.can?.config);
  const holQ = useApi('/smart-face/holidays', year ? { year } : {});
  const createM = useApiMutation('POST', '/smart-face/holidays', { invalidate: ['/smart-face/holidays'] });
  const deleteM = useApiMutation('DELETE', (v) => `/smart-face/holidays/${v.id}`, { invalidate: ['/smart-face/holidays'] });

  const rows = useMemo(
    () => [...listOf(holQ.data)].sort((a, b) => String(a.holiday_date).localeCompare(String(b.holiday_date))),
    [holQ.data],
  );

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!date || !name.trim()) {
      notify('Vui lòng chọn ngày và nhập tên ngày lễ.', 'error');
      return;
    }
    try {
      await createM.mutateAsync({
        holiday_date: date,
        name: name.trim(),
        is_paid: isPaid,
        is_recurring: isRecurring,
        note: 'BLLĐ 2019 Điều 112',
      });
      notify('Đã thêm ngày nghỉ lễ.');
      setDate('');
      setName('');
      setIsPaid(true);
      setIsRecurring(false);
    } catch (err) {
      notify(errMsg(err), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!del) return;
    try {
      await deleteM.mutateAsync(del);
      notify('Đã xóa ngày lễ.');
      setDel(null);
    } catch (err) {
      notify(errMsg(err), 'error');
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {notice}

      <Panel>
        <PanelTitle icon={CalendarDays} title="Nghỉ lễ" iconClass="text-emerald-600 dark:text-emerald-400"
          actions={
            <>
              <input type="number" min={2020} max={2035} value={year} onChange={(e) => setYear(e.target.value)} aria-label="Năm"
                className="h-8 w-[84px] rounded-lg border border-slate-200 bg-white px-2.5 text-center text-xs font-bold tabular-nums text-slate-800 shadow-sm outline-none focus:border-[#0284c7] dark:border-line dark:bg-bg-card dark:text-ink" />
              <Btn iconOnly icon={RefreshCw} title="Làm mới" onClick={() => holQ.refetch()} loading={holQ.isFetching} />
            </>
          }
        />

        {/* Thanh thêm ngày lễ inline (khớp hrm.atin.vn/cham-cong?tab=holidays) */}
        {canEdit && (
          <form onSubmit={handleAdd} className="flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50/40 p-3.5 dark:border-line dark:bg-bg-muted/40">
            <div className="flex w-[160px] flex-col gap-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Ngày</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
            </div>
            <div className="flex min-w-[220px] flex-1 flex-col gap-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Tên lễ</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: Quốc khánh" className={inputCls} />
            </div>
            <div className="flex h-9 items-center gap-4 px-1">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-ink">
                <input type="checkbox" checked={isPaid} onChange={(e) => setIsPaid(e.target.checked)} className="h-4 w-4 accent-[#0284c7]" />
                <span>Có lương</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-ink">
                <input type="checkbox" checked={isRecurring} onChange={(e) => setIsRecurring(e.target.checked)} className="h-4 w-4 accent-[#0284c7]" />
                <span>Lặp hàng năm</span>
              </label>
            </div>
            <Btn type="submit" variant="primary" size="md" icon={Plus} loading={createM.isPending}>Thêm</Btn>
          </form>
        )}
      </Panel>

      <TableWrap>
        <thead>
          <tr>
            <Th align="center" className="w-16">STT</Th>
            <Th className="w-[140px]">Ngày</Th>
            <Th>Tên lễ</Th>
            <Th align="center" className="w-[220px]">Thuộc tính</Th>
            {canEdit && <Th align="center" className="w-[100px]">Hành động</Th>}
          </tr>
        </thead>
        <tbody>
          {holQ.isLoading ? <LoadingRow colSpan={canEdit ? 5 : 4} /> : !rows.length ? (
            <EmptyRow colSpan={canEdit ? 5 : 4} icon={CalendarDays} title="Chưa có ngày nghỉ lễ nào" />
          ) : rows.map((h, i) => (
            <Tr key={h.id}>
              <Td align="center" className="text-xs font-medium text-slate-500">{i + 1}</Td>
              <Td className="font-mono text-xs tabular-nums text-slate-700 dark:text-slate-300">{h.holiday_date}</Td>
              <Td>
                <div className="font-bold text-slate-800 dark:text-slate-100">{h.name}</div>
                <div className="mt-0.5 text-xs text-slate-400">{h.note || (h.is_recurring ? 'BLLĐ 2019 Điều 112' : `Lịch nghỉ lễ ${year}`)}</div>
              </Td>
              <Td align="center">
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {h.is_paid && (
                    <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                      Có lương
                    </span>
                  )}
                  {h.is_recurring && (
                    <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-[#0284c7] dark:bg-sky-500/15 dark:text-sky-300">
                      Lặp hàng năm
                    </span>
                  )}
                </div>
              </Td>
              {canEdit && (
                <Td align="center">
                  <button type="button" title="Xóa" aria-label="Xóa" onClick={() => setDel(h)}
                    className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-rose-500 transition-colors hover:bg-rose-50 dark:hover:bg-rose-500/15">
                    <Trash2 size={15} />
                  </button>
                </Td>
              )}
            </Tr>
          ))}
        </tbody>
      </TableWrap>

      <ConfirmModal open={!!del} onClose={() => setDel(null)} onConfirm={confirmDelete} loading={deleteM.isPending}
        title="Xóa ngày nghỉ lễ" message={`Bạn có chắc muốn xóa ngày lễ "${del?.name}" (${del?.holiday_date}) không?`} />
    </div>
  );
}
