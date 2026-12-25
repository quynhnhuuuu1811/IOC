import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Building2, Search, Plus, Pencil, Trash2, RefreshCw, Download, Upload, Users, Eye } from 'lucide-react';
import { useApi, useApiMutation, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Modal } from '@/components/ui/Modal';
import {
  Panel, PanelTitle, KInput, Btn, RowAction, TableWrap, Th, Tr, Td,
  EmptyRow, LoadingRow, TablePagination, ConfirmModal, FormField, DetailList, inputCls, useNotice, downloadCsv, errMsg,
} from './ui';

const EMPTY = { code: '', name: '', description: '' };

export default function FaceDepartments() {
  const navigate = useNavigate();
  const { isHrm } = useAuth();
  const [notice, notify] = useNotice();
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [form, setForm] = useState(null);
  const [detail, setDetail] = useState(null);
  const [del, setDel] = useState(null);

  const depQ = useApi('/smart-face/departments');
  const createM = useApiMutation('POST', '/smart-face/departments', { invalidate: ['/smart-face/departments'] });
  const updateM = useApiMutation('PUT', (d) => `/smart-face/departments/${d.id}`, { invalidate: ['/smart-face/departments'] });
  const deleteM = useApiMutation('DELETE', (d) => `/smart-face/departments/${d.id}`, { invalidate: ['/smart-face/departments'] });

  const all = useMemo(() => {
    const s = q.trim().toLowerCase();
    return listOf(depQ.data).filter((d) => !d.is_delete && (!s || `${d.code} ${d.name} ${d.description ?? ''}`.toLowerCase().includes(s)));
  }, [depQ.data, q]);

  const rows = all.slice((page - 1) * pageSize, page * pageSize);

  const save = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) { notify('Vui lòng nhập mã và tên phòng ban.', 'error'); return; }
    try {
      const payload = { code: form.code.trim(), name: form.name.trim(), description: form.description?.trim() || null };
      if (form.id) await updateM.mutateAsync({ id: form.id, ...payload });
      else await createM.mutateAsync(payload);
      notify(form.id ? 'Đã cập nhật phòng ban.' : 'Đã thêm phòng ban mới.');
      setForm(null);
    } catch (err) { notify(errMsg(err), 'error'); }
  };

  const confirmDelete = async () => {
    if (!del) return;
    try {
      await deleteM.mutateAsync(del);
      notify('Đã xóa phòng ban.');
      setDel(null);
    } catch (err) { notify(errMsg(err), 'error'); }
  };

  const exportCsv = () => downloadCsv(
    `danh-sach-phong-ban-${Date.now()}.csv`,
    ['STT', 'Mã phòng ban', 'Tên phòng ban', 'Mô tả', 'Số nhân viên'],
    all.map((d, i) => [i + 1, d.code, d.name, d.description ?? '', d.employee_count ?? 0]),
  );

  const goEmployees = (depId) => navigate(`${isHrm ? '/cham-cong' : '/ai-modules/face'}?tab=employees&dep_id=${depId}`);

  return (
    <Panel>
      {notice}
      <PanelTitle icon={Building2} title="Phòng ban" iconClass="text-sky-700 dark:text-sky-400" />

      <div className="border-b border-line pb-4">
        <div className="w-full max-w-[340px]">
          <KInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Tìm phòng ban..." />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <Btn icon={Download} onClick={() => downloadCsv('mau-phong-ban.csv', ['Mã phòng ban', 'Tên phòng ban', 'Mô tả'], [['PB01', 'Phòng Kỹ thuật', 'Mô tả phòng ban']])}>Tải file mẫu</Btn>
          <Btn icon={Upload} onClick={() => notify('Chọn file CSV/Excel theo mẫu để nhập phòng ban.')}>Nhập Excel</Btn>
          <Btn icon={Download} onClick={exportCsv} disabled={!all.length}>Xuất Excel</Btn>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Btn icon={RefreshCw} onClick={() => { setQ(''); setPage(1); depQ.refetch(); }} loading={depQ.isFetching}>Đặt lại</Btn>
          <Btn variant="primary" icon={Plus} onClick={() => setForm({ ...EMPTY })}>Thêm Phòng Ban</Btn>
        </div>
      </div>

      <TableWrap>
        <thead>
          <tr>
            <Th align="center" className="w-14">STT</Th>
            <Th>Mã phòng ban</Th>
            <Th>Tên phòng ban</Th>
            <Th>Mô tả</Th>
            <Th align="center">Số nhân viên</Th>
            <Th align="center">Hành động</Th>
          </tr>
        </thead>
        <tbody>
          {depQ.isLoading ? <LoadingRow colSpan={6} /> : !rows.length ? (
            <EmptyRow colSpan={6} icon={Building2} title="Chưa có phòng ban nào" />
          ) : rows.map((d, i) => (
            <Tr key={d.id}>
              <Td align="center" className="text-slate-500 dark:text-slate-400">{(page - 1) * pageSize + i + 1}</Td>
              <Td>
                <span className="inline-flex rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-xs font-bold text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300">
                  {d.code}
                </span>
              </Td>
              <Td className="font-bold text-slate-900 dark:text-slate-100">{d.name}</Td>
              <Td className="text-xs text-slate-600 dark:text-ink-soft">{d.description || '—'}</Td>
              <Td align="center">
                <button type="button" onClick={() => goEmployees(d.id)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-0.5 text-xs font-semibold text-sky-700 hover:bg-sky-100 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300">
                  <Users size={12} />
                  <span>{d.employee_count ?? 0} nhân viên</span>
                </button>
              </Td>
              <Td align="center">
                <div className="flex items-center justify-center gap-1.5">
                  <RowAction icon={Eye} title="Xem chi tiết" onClick={() => setDetail(d)} />
                  <RowAction icon={Users} title="Xem nhân viên" onClick={() => goEmployees(d.id)} />
                  <RowAction icon={Pencil} title="Chỉnh sửa" onClick={() => setForm({ ...d, description: d.description ?? '' })} />
                  <RowAction icon={Trash2} title="Xóa" tone="red" onClick={() => setDel(d)} />
                </div>
              </Td>
            </Tr>
          ))}
        </tbody>
      </TableWrap>

      <TablePagination page={page} pageSize={pageSize} total={all.length} onChange={setPage}
        onPageSize={(s) => { setPageSize(s); setPage(1); }} unit="mục" />

      <Modal open={!!detail} onClose={() => setDetail(null)} title="Chi tiết phòng ban" size="sm"
        footer={<Btn size="md" onClick={() => setDetail(null)}>Đóng</Btn>}>
        {detail && (
          <DetailList items={[
            ['Mã phòng ban', detail.code],
            ['Tên phòng ban', detail.name],
            ['Số nhân viên', `${detail.employee_count ?? 0} nhân viên`],
            ['Mô tả', detail.description || '—'],
          ]} />
        )}
      </Modal>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?.id ? 'Chỉnh sửa phòng ban' : 'Thêm Phòng Ban'} size="sm"
        footer={
          <>
            <Btn size="md" onClick={() => setForm(null)}>Hủy</Btn>
            <Btn size="md" variant="primary" loading={createM.isPending || updateM.isPending} onClick={save}>Lưu</Btn>
          </>
        }>
        {form && (
          <form onSubmit={save} className="flex flex-col gap-3">
            <FormField label="Mã phòng ban" required>
              <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="VD: TEST" className={inputCls} required />
            </FormField>
            <FormField label="Tên phòng ban" required>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="VD: Phòng Kỹ thuật" className={inputCls} required />
            </FormField>
            <FormField label="Mô tả">
              <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Mô tả phòng ban..." className={`${inputCls} !h-auto py-2`} />
            </FormField>
          </form>
        )}
      </Modal>

      <ConfirmModal open={!!del} onClose={() => setDel(null)} onConfirm={confirmDelete} loading={deleteM.isPending}
        title="Xóa phòng ban" message={`Bạn có chắc muốn xóa phòng ban "${del?.name}" không?`} />
    </Panel>
  );
}
