import { useState } from 'react';
import clsx from 'clsx';
import { CheckCircle, XCircle, Plus, RotateCcw, SquarePen, Trash2, Fingerprint } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { api, listOf, useApi } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import { Btn, ConfirmDialog } from './ui';

const ROLE_LABEL = {
  BOTH: 'Vào và Ra',
  IN: 'Chiều Vào',
  OUT: 'Chiều Ra',
};

const EMPTY_FACEID = { code: '', name: '', attendance_role: 'BOTH', status: 'ONLINE', note: '' };
const ACT_BTN = 'p-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-primary)] text-[var(--color-text-secondary)] transition-all shrink-0 cursor-pointer';
const INPUT_CLS = 'h-9 w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-primary)] px-3 text-sm text-[var(--color-text-primary)] outline-none focus:border-blue-500';

export default function FaceIdTab({ notify }) {
  const qc = useQueryClient();
  const faceQ = useApi('/devices', { device_type: 'FACEID' });
  const rows = listOf(faceQ.data);

  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const refresh = () => qc.invalidateQueries({ predicate: (x) => String(x.queryKey[0]).startsWith('/devices') });

  const openEdit = (d) => setForm({
    id: d.id,
    code: d.code || '',
    name: d.name || '',
    attendance_role: d.meta?.attendance_role || 'BOTH',
    status: d.status || 'ONLINE',
    note: d.meta?.note || '',
  });

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim()) {
      notify('Vui lòng nhập mã máy và tên hiển thị', 'error');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        code: form.code.trim(),
        name: form.name.trim(),
        device_type: 'FACEID',
        status: form.status,
        meta: { attendance: true, attendance_role: form.attendance_role, note: form.note.trim() },
      };
      if (form.id) {
        await api.put(`/devices/${encodeURIComponent(form.id)}`, payload);
        notify('Đã cập nhật thiết bị FaceID');
      } else {
        await api.post('/devices', payload);
        notify('Đã thêm thiết bị FaceID mới');
      }
      setForm(null);
      refresh();
    } catch (err) {
      notify(err?.message || 'Không thể lưu thiết bị FaceID', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.del(`/devices/${encodeURIComponent(toDelete.id)}`);
      notify(`Đã xóa thiết bị "${toDelete.name}"`);
      setToDelete(null);
      refresh();
    } catch (err) {
      notify(err?.message || 'Không thể xóa thiết bị FaceID', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-end gap-2">
        <Btn data-cy="faceid-refresh-btn" onClick={refresh}>
          <RotateCcw size={16} className={clsx('text-slate-600 dark:text-slate-300', faceQ.isFetching && 'animate-spin')} />
          <span>Làm mới</span>
        </Btn>
        <Btn variant="primary" onClick={() => setForm({ ...EMPTY_FACEID })} className="!bg-[#0284c7] hover:!bg-[#0369a1]">
          <Plus size={16} />
          <span>Thêm FaceID</span>
        </Btn>
      </div>

      <div className="w-full overflow-x-auto rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-primary)]">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="whitespace-nowrap border-b border-[var(--color-border)] bg-[var(--color-bg-tertiary)] text-xs font-semibold uppercase tracking-wider text-[var(--color-text-secondary)]">
              <th className="p-3 px-4">Mã máy</th>
              <th className="p-3 px-4">Tên hiển thị</th>
              <th className="p-3 px-4">Vai trò cổng</th>
              <th className="p-3 px-4">Trạng thái</th>
              <th className="p-3 px-4">Ghi chú</th>
              <th className="p-3 px-4 text-center">Hành động</th>
            </tr>
          </thead>
          <tbody>
            {faceQ.isLoading ? (
              <tr><td colSpan={6} className="p-8 text-center text-sm text-[var(--color-text-secondary)]">Đang tải danh sách thiết bị FaceID...</td></tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="p-10 text-center">
                  <div className="mx-auto flex flex-col items-center gap-2 text-slate-500 dark:text-slate-400">
                    <Fingerprint size={28} className="text-blue-500" />
                    <span className="text-sm font-semibold">Chưa có máy chấm công FaceID nào</span>
                  </div>
                </td>
              </tr>
            ) : rows.map((d) => {
              const online = String(d.status || 'ONLINE').toUpperCase() === 'ONLINE';
              return (
                <tr key={d.id} className="border-b border-[var(--color-border)] transition-colors hover:bg-[var(--color-bg-card-hover)]">
                  <td className="whitespace-nowrap p-3 px-4 font-semibold text-xs text-slate-900 dark:text-slate-100">{d.code}</td>
                  <td className="whitespace-nowrap p-3 px-4 font-bold text-slate-900 dark:text-slate-100">{d.name}</td>
                  <td className="whitespace-nowrap p-3 px-4 text-xs font-semibold text-slate-600 dark:text-slate-100">
                    {ROLE_LABEL[d.meta?.attendance_role] || d.meta?.attendance_role || 'Vào và Ra'}
                  </td>
                  <td className="whitespace-nowrap p-3 px-4 text-xs font-semibold text-slate-600 dark:text-slate-100">
                    {online ? 'ONLINE' : 'OFFLINE'}
                  </td>
                  <td className="p-3 px-4 text-xs text-[var(--color-text-secondary)]">{d.meta?.note || '—'}</td>
                  <td className="whitespace-nowrap p-3 px-4">
                    <div className="flex items-center justify-center gap-2">
                      <button type="button" title="Chỉnh sửa" onClick={() => openEdit(d)}
                        className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-slate-500 dark:text-slate-400 transition-colors hover:bg-sky-50 hover:text-sky-700">
                        <SquarePen size={15} />
                      </button>
                      <button type="button" title="Xóa" onClick={() => setToDelete(d)}
                        className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-rose-700 dark:text-rose-300 transition-colors hover:bg-rose-50">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal open={!!form} onClose={() => !saving && setForm(null)} title={form?.id ? 'Chỉnh sửa máy FaceID' : 'Thêm thiết bị FaceID'} size="sm"
        footer={
          <>
            <Btn onClick={() => setForm(null)} disabled={saving}>Hủy</Btn>
            <Btn variant="primary" onClick={handleSave} disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu'}</Btn>
          </>
        }>
        {form && (
          <form onSubmit={handleSave} className="flex flex-col gap-3">
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span>Mã máy <span className="text-rose-700 dark:text-rose-300">*</span></span>
              <input value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} placeholder="VD: FaceID01" className={INPUT_CLS} required />
            </label>
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span>Tên hiển thị <span className="text-rose-700 dark:text-rose-300">*</span></span>
              <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="VD: Máy FaceID 01" className={INPUT_CLS} required />
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span>Vai trò cổng</span>
                <select value={form.attendance_role} onChange={(e) => setForm({ ...form, attendance_role: e.target.value })} className={INPUT_CLS}>
                  <option value="BOTH">Vào và Ra</option>
                  <option value="IN">Chiều Vào</option>
                  <option value="OUT">Chiều Ra</option>
                </select>
              </label>
              <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
                <span>Trạng thái</span>
                <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })} className={INPUT_CLS}>
                  <option value="ONLINE">ONLINE</option>
                  <option value="OFFLINE">OFFLINE</option>
                </select>
              </label>
            </div>
            <label className="flex flex-col gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">
              <span>Ghi chú</span>
              <textarea rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="Vị trí lắp đặt hoặc mô tả..." className={`${INPUT_CLS} !h-auto py-2`} />
            </label>
          </form>
        )}
      </Modal>

      <ConfirmDialog open={!!toDelete} title="Xác nhận xóa thiết bị FaceID" loading={deleting}
        message={toDelete ? `Bạn có chắc muốn xóa thiết bị "${toDelete.name}" (${toDelete.code}) không?` : ''}
        confirmLabel="Xóa thiết bị" onConfirm={handleDelete} onClose={() => !deleting && setToDelete(null)} />
    </div>
  );
}
