import { useMemo, useState } from 'react';
import { CalendarDays, Plus, Pencil, Trash2, RefreshCw, Search, RotateCcw } from 'lucide-react';
import { useApi, useApiMutation, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { hrmScopeFor } from '@/lib/hrmRoles';
import { hrmMock } from '@/mocks/hrmMock';
import { Modal } from '@/components/ui/Modal';
import {
  Panel, PanelTitle, KInput, KSelect, Btn, Th, Tr, Td, EmptyRow, TablePagination,
  ConfirmModal, FormField, inputCls, useNotice, errMsg,
} from '../ui';

const YEAR_OPTS = [
  { value: '2026', label: 'Năm 2026' },
  { value: '2025', label: 'Năm 2025' },
  { value: '2027', label: 'Năm 2027' },
  { value: 'all', label: 'Tất cả năm' },
];
const MONTH_OPTS = [
  { value: 'all', label: 'Tất cả tháng' },
  ...Array.from({ length: 12 }, (_, i) => ({ value: String(i + 1).padStart(2, '0'), label: `Tháng ${i + 1}` })),
];
const ATTR_OPTS = [
  { value: 'all', label: 'Tất cả thuộc tính' },
  { value: 'paid', label: 'Có lương' },
  { value: 'recurring', label: 'Lặp hàng năm' },
];
const dmy = (s) => (s ? `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}` : '—');
const tableCardCls = 'overflow-hidden rounded-[20px] border-[1.5px] border-[#d7e2f0] bg-white shadow-[0_1px_2px_rgba(15,23,42,.04),0_14px_34px_-18px_rgba(15,42,80,.16)] dark:border-[#243454] dark:bg-[#0f1626] dark:shadow-[0_1px_2px_rgba(0,0,0,.35)]';

export default function HrmHolidays() {
  const { hrmRole } = useAuth();
  const roleKey = hrmRole || 'admin';
  // Chỉ Quản trị hệ thống mới có quyền thêm / sửa / xóa ngày nghỉ lễ
  const canEdit = hrmRole === 'admin';
  const [notice, notify] = useNotice();

  const [year, setYear] = useState('2026');
  const [month, setMonth] = useState('all');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [attr, setAttr] = useState('all');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [date, setDate] = useState('');
  const [name, setName] = useState('');
  const [isPaid, setIsPaid] = useState(true);
  const [isRecurring, setIsRecurring] = useState(false);
  const [editing, setEditing] = useState(null);
  const [del, setDel] = useState(null);

  const apiParams = year !== 'all' ? { year, role: roleKey } : { role: roleKey };
  const holQ = useApi('/smart-face/holidays', apiParams);
  const fallbackHol = useMemo(() => {
    const sp = new URLSearchParams(year !== 'all' ? { year } : {});
    return hrmMock('GET', '/api/v1/smart-face/holidays', sp, {}, hrmScopeFor(roleKey));
  }, [year, roleKey]);

  const createM = useApiMutation('POST', '/smart-face/holidays', { invalidate: ['/smart-face/holidays'] });
  const updateM = useApiMutation('PUT', (v) => `/smart-face/holidays/${v.id}`, { invalidate: ['/smart-face/holidays'] });
  const deleteM = useApiMutation('DELETE', (v) => `/smart-face/holidays/${v.id}`, { invalidate: ['/smart-face/holidays'] });

  const liveRows = listOf(holQ.data);
  const baseRows = liveRows.length ? liveRows : listOf(fallbackHol);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return [...baseRows]
      .filter((h) => {
        const d = String(h.holiday_date || '');
        if (month !== 'all' && d.slice(5, 7) !== month) return false;
        if (fromDate && d < fromDate) return false;
        if (toDate && d > toDate) return false;
        if (attr === 'paid' && !h.is_paid) return false;
        if (attr === 'recurring' && !h.is_recurring) return false;
        if (s && !`${h.name} ${h.note || ''} ${d} ${dmy(d)}`.toLowerCase().includes(s)) return false;
        return true;
      })
      .sort((a, b) => String(a.holiday_date).localeCompare(String(b.holiday_date)));
  }, [baseRows, month, fromDate, toDate, attr, q]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const curPage = Math.min(page, totalPages);
  const startIdx = (curPage - 1) * pageSize;
  const pagedRows = rows.slice(startIdx, startIdx + pageSize);
  const hasFilter = !!q.trim() || year !== '2026' || month !== 'all' || !!fromDate || !!toDate || attr !== 'all';
  const resetFilters = () => {
    setQ(''); setYear('2026'); setMonth('all'); setFromDate(''); setToDate(''); setAttr('all'); setPage(1);
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!canEdit) return;
    if (!date || !name.trim()) {
      notify('Vui lòng chọn ngày và nhập tên ngày lễ.', 'error');
      return;
    }
    try {
      const res = await createM.mutateAsync({
        holiday_date: date,
        name: name.trim(),
        is_paid: isPaid,
        is_recurring: isRecurring,
        note: 'BLLĐ 2019 Điều 112',
      });
      if (res?.success === false) { notify(res.message || 'Không thêm được ngày lễ.', 'error'); return; }
      notify('Đã thêm ngày nghỉ lễ.');
      setDate('');
      setName('');
      setIsPaid(true);
      setIsRecurring(false);
    } catch (err) {
      notify(errMsg(err), 'error');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!canEdit || !editing) return;
    if (!editing.holiday_date || !editing.name.trim()) {
      notify('Vui lòng nhập đầy đủ ngày và tên ngày lễ.', 'error');
      return;
    }
    try {
      const res = await updateM.mutateAsync({
        id: editing.id,
        holiday_date: editing.holiday_date,
        name: editing.name.trim(),
        is_paid: !!editing.is_paid,
        is_recurring: !!editing.is_recurring,
        note: editing.note?.trim() || null,
      });
      if (res?.success === false) { notify(res.message || 'Không cập nhật được ngày lễ.', 'error'); return; }
      notify('Đã cập nhật thông tin ngày nghỉ lễ.');
      setEditing(null);
    } catch (err) {
      notify(errMsg(err), 'error');
    }
  };

  const confirmDelete = async () => {
    if (!canEdit || !del) return;
    try {
      const res = await deleteM.mutateAsync(del);
      if (res?.success === false) { notify(res.message || 'Không xóa được ngày lễ.', 'error'); return; }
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
        <PanelTitle icon={CalendarDays} title="Nghỉ lễ" iconClass="text-emerald-700 dark:text-emerald-400"
          actions={
            <Btn icon={RefreshCw} onClick={() => holQ.refetch()} loading={holQ.isFetching}>Tải lại</Btn>
          }
        />

        {/* Bộ lọc tìm kiếm + lọc theo thời gian */}
        <div className="flex flex-wrap items-end gap-3">
          <div className="w-full sm:w-[230px]">
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-ink-soft">Tìm kiếm ngày lễ</label>
            <KInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Tìm tên lễ, ghi chú..." icon={Search} />
          </div>
          <div className="w-[125px]">
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-ink-soft">Năm</label>
            <KSelect value={year} onChange={(v) => { setYear(v); setPage(1); }} options={YEAR_OPTS} />
          </div>
          <div className="w-[135px]">
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-ink-soft">Tháng</label>
            <KSelect value={month} onChange={(v) => { setMonth(v); setPage(1); }} options={MONTH_OPTS} />
          </div>
          <div className="w-[148px]">
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-ink-soft">Từ ngày</label>
            <input type="date" aria-label="Từ ngày" value={fromDate} onChange={(e) => { setFromDate(e.target.value); setPage(1); }} className={inputCls} />
          </div>
          <div className="w-[148px]">
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-ink-soft">Đến ngày</label>
            <input type="date" aria-label="Đến ngày" min={fromDate || undefined} value={toDate} onChange={(e) => { setToDate(e.target.value); setPage(1); }} className={inputCls} />
          </div>
          <div className="w-[160px]">
            <label className="mb-1 block text-xs font-semibold text-slate-600 dark:text-ink-soft">Thuộc tính</label>
            <KSelect value={attr} onChange={(v) => { setAttr(v); setPage(1); }} options={ATTR_OPTS} />
          </div>
          {hasFilter && (
            <button type="button" onClick={resetFilters}
              className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border-0 bg-transparent px-2.5 text-xs font-semibold text-sky-700 transition-colors hover:bg-sky-50 dark:text-sky-400 dark:hover:bg-sky-500/15">
              <RotateCcw size={13} />Xóa lọc
            </button>
          )}
        </div>

        {/* Thanh thêm ngày lễ inline — chỉ Quản trị hệ thống mới được thao tác */}
        {canEdit && (
          <form onSubmit={handleAdd} className="mt-1 flex flex-wrap items-end gap-3 rounded-xl border border-slate-200 bg-slate-50/40 p-3.5 dark:border-line dark:bg-bg-muted/40">
            <div className="flex w-[160px] flex-col gap-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Ngày lễ mới</label>
              <input type="date" value={date} onChange={(e) => setDate(e.target.value)} className={inputCls} />
            </div>
            <div className="flex min-w-[220px] flex-1 flex-col gap-1">
              <label className="text-xs font-semibold text-slate-600 dark:text-ink-soft">Tên ngày lễ</label>
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: Quốc khánh" className={inputCls} />
            </div>
            <div className="flex h-9 items-center gap-4 px-1">
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-ink">
                <input type="checkbox" checked={isPaid} onChange={(e) => setIsPaid(e.target.checked)} className="h-4 w-4 accent-[#0284c7]" />
                <span>Có lương</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-semibold text-slate-600 dark:text-ink">
                <input type="checkbox" checked={isRecurring} onChange={(e) => setIsRecurring(e.target.checked)} className="h-4 w-4 accent-[#0284c7]" />
                <span>Lặp hàng năm</span>
              </label>
            </div>
            <Btn type="submit" variant="primary" size="md" icon={Plus} loading={createM.isPending}>Thêm ngày lễ</Btn>
          </form>
        )}
      </Panel>

      <div className={tableCardCls}>
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-max border-collapse whitespace-nowrap text-left text-sm text-slate-900 dark:text-slate-100">
            <thead>
              <tr>
                <Th align="center" className="w-16">STT</Th>
                <Th className="w-[150px]">Ngày</Th>
                <Th>Tên lễ</Th>
                <Th align="center" className="w-[220px]">Thuộc tính</Th>
                {canEdit && <Th align="center" className="w-[110px]">Hành động</Th>}
              </tr>
            </thead>
            <tbody>
              {!pagedRows.length ? (
                <EmptyRow colSpan={canEdit ? 5 : 4} icon={CalendarDays} title="Không có ngày nghỉ lễ phù hợp" />
              ) : pagedRows.map((h, i) => (
                <Tr key={h.id}>
                  <Td align="center" className="text-xs font-medium tabular-nums text-slate-500 dark:text-slate-400">{startIdx + i + 1}</Td>
                  <Td className="font-mono text-xs tabular-nums text-slate-600 dark:text-slate-300">{dmy(h.holiday_date)}</Td>
                  <Td>
                    <div className="font-bold text-slate-900 dark:text-slate-100">{h.name}</div>
                    <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">{h.note || (h.is_recurring ? 'BLLĐ 2019 Điều 112' : `Lịch nghỉ lễ ${String(h.holiday_date || year).slice(0, 4)}`)}</div>
                  </Td>
                  <Td align="center">
                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      {h.is_paid && (
                        <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
                          Có lương
                        </span>
                      )}
                      {h.is_recurring && (
                        <span className="inline-flex rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-700 dark:bg-sky-500/15 dark:text-sky-300">
                          Lặp hàng năm
                        </span>
                      )}
                    </div>
                  </Td>
                  {canEdit && (
                    <Td align="center">
                      <div className="flex items-center justify-center gap-1.5">
                        <button type="button" title="Chỉnh sửa ngày lễ" aria-label={`Chỉnh sửa ${h.name}`} onClick={() => setEditing({ ...h })}
                          className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-sky-50 hover:text-sky-700 dark:text-slate-400 dark:hover:bg-sky-500/15 dark:hover:text-sky-300">
                          <Pencil size={15} />
                        </button>
                        <button type="button" title="Xóa" aria-label={`Xóa ${h.name}`} onClick={() => setDel(h)}
                          className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-rose-700 dark:text-rose-300 transition-colors hover:bg-rose-50 dark:hover:bg-rose-500/15">
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </Td>
                  )}
                </Tr>
              ))}
            </tbody>
          </table>
        </div>

        <TablePagination page={curPage} pageSize={pageSize} total={rows.length} onChange={setPage}
          onPageSize={(s) => { setPageSize(s); setPage(1); }} sizes={[10, 20, 50]} unit="ngày lễ"
          className="rounded-none border-0 border-t border-[#eef2f8] shadow-none dark:border-[#162138]" />
      </div>

      {/* Modal chỉnh sửa ngày nghỉ lễ (chỉ Quản trị hệ thống) */}
      <Modal open={!!editing} onClose={() => setEditing(null)} title="Chỉnh sửa ngày nghỉ lễ" size="sm"
        footer={
          <>
            <Btn size="md" onClick={() => setEditing(null)}>Hủy</Btn>
            <Btn size="md" variant="primary" loading={updateM.isPending} onClick={handleSaveEdit}>Lưu thay đổi</Btn>
          </>
        }>
        {editing && (
          <form onSubmit={handleSaveEdit} className="flex flex-col gap-3">
            <FormField label="Ngày lễ" required>
              <input type="date" value={editing.holiday_date || ''} onChange={(e) => setEditing({ ...editing, holiday_date: e.target.value })} className={inputCls} required />
            </FormField>
            <FormField label="Tên ngày lễ" required>
              <input value={editing.name || ''} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className={inputCls} required />
            </FormField>
            <FormField label="Ghi chú">
              <input value={editing.note || ''} onChange={(e) => setEditing({ ...editing, note: e.target.value })} placeholder="VD: BLLĐ 2019 Điều 112" className={inputCls} />
            </FormField>
            <div className="flex items-center gap-5 pt-1">
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600 dark:text-ink">
                <input type="checkbox" checked={!!editing.is_paid} onChange={(e) => setEditing({ ...editing, is_paid: e.target.checked })} className="h-4 w-4 accent-[#0284c7]" />
                <span>Có lương</span>
              </label>
              <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-600 dark:text-ink">
                <input type="checkbox" checked={!!editing.is_recurring} onChange={(e) => setEditing({ ...editing, is_recurring: e.target.checked })} className="h-4 w-4 accent-[#0284c7]" />
                <span>Lặp hàng năm</span>
              </label>
            </div>
          </form>
        )}
      </Modal>

      <ConfirmModal open={!!del} onClose={() => setDel(null)} onConfirm={confirmDelete} loading={deleteM.isPending}
        title="Xóa ngày nghỉ lễ" message={`Bạn có chắc muốn xóa ngày lễ "${del?.name}" (${dmy(del?.holiday_date)}) không?`} />
    </div>
  );
}
