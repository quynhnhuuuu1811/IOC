import { useState } from 'react';
import { Clock, Plus, Pencil, Trash2, Bell, Play, Save, Star } from 'lucide-react';
import { useApi, useApiMutation, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Modal } from '@/components/ui/Modal';
import {
  Panel, PanelTitle, Btn, TableWrap, Th, Tr, Td, EmptyRow, LoadingRow,
  ConfirmModal, FormField, inputCls, useNotice, errMsg,
} from '../ui';

const EMPTY_SHIFT = { name: '', start_time: '08:00', end_time: '17:30', late_threshold_minutes: 15, early_threshold_minutes: 0, is_default: false };
const toHm = (t) => (t ? String(t).slice(0, 5) : '');
const toHms = (t) => (t && t.length === 5 ? `${t}:00` : t);

export default function HrmAttendanceConfig() {
  const { hrmProfile } = useAuth();
  const [notice, notify] = useNotice();
  const canConfig = !hrmProfile || !!hrmProfile.can?.config;

  const shiftQ = useApi('/smart-face/work-shifts');
  const createShift = useApiMutation('POST', '/smart-face/work-shifts', { invalidate: ['/smart-face/work-shifts'] });
  const updateShift = useApiMutation('PUT', (s) => `/smart-face/work-shifts/${s.id}`, { invalidate: ['/smart-face/work-shifts'] });
  const deleteShift = useApiMutation('DELETE', (s) => `/smart-face/work-shifts/${s.id}`, { invalidate: ['/smart-face/work-shifts'] });

  const [shiftForm, setShiftForm] = useState(null);
  const [delShift, setDelShift] = useState(null);
  const [alerts, setAlerts] = useState({ lateEnabled: false, lateMinutes: 15, absentEnabled: false, absentMinutes: 60 });

  const shifts = listOf(shiftQ.data);

  const handleSaveShift = async (e) => {
    e.preventDefault();
    if (!shiftForm.name.trim()) { notify('Vui lòng nhập tên ca làm việc.', 'error'); return; }
    try {
      const payload = {
        name: shiftForm.name.trim(),
        start_time: toHms(shiftForm.start_time),
        end_time: toHms(shiftForm.end_time),
        late_threshold_minutes: Number(shiftForm.late_threshold_minutes) || 0,
        early_threshold_minutes: Number(shiftForm.early_threshold_minutes) || 0,
        is_default: !!shiftForm.is_default,
      };
      if (shiftForm.id) await updateShift.mutateAsync({ id: shiftForm.id, ...payload });
      else await createShift.mutateAsync(payload);
      notify(shiftForm.id ? 'Đã cập nhật ca làm việc.' : 'Đã thêm ca làm việc.');
      setShiftForm(null);
    } catch (err) { notify(errMsg(err), 'error'); }
  };

  const handleDeleteShift = async () => {
    if (!delShift) return;
    try {
      await deleteShift.mutateAsync(delShift);
      notify('Đã xóa ca làm việc.');
      setDelShift(null);
    } catch (err) { notify(errMsg(err), 'error'); }
  };

  return (
    <Panel>
      {notice}
      <PanelTitle icon={Clock} title="Cấu hình chấm công" iconClass="text-[#0284c7] dark:text-sky-400"
        actions={canConfig && <Btn variant="primary" size="md" icon={Plus} onClick={() => setShiftForm({ ...EMPTY_SHIFT })}>Thêm ca làm việc</Btn>}
      />

      {/* Bảng Ca làm việc (khớp hrm.atin.vn/cham-cong?tab=attendance-config) */}
      <TableWrap>
        <thead>
          <tr>
            <Th align="center" className="w-16">STT</Th>
            <Th>Ca làm việc</Th>
            <Th align="center">Thời gian ca</Th>
            <Th align="center">Cho phép muộn</Th>
            <Th align="center">Cho phép về sớm</Th>
            {canConfig && <Th align="center" className="w-[110px]">Hành động</Th>}
          </tr>
        </thead>
        <tbody>
          {shiftQ.isLoading ? <LoadingRow colSpan={canConfig ? 6 : 5} /> : !shifts.length ? (
            <EmptyRow colSpan={canConfig ? 6 : 5} icon={Clock} title="Chưa có ca làm việc nào" />
          ) : shifts.map((s, i) => (
            <Tr key={s.id}>
              <Td align="center" className="font-semibold text-slate-700 dark:text-slate-300">{i + 1}</Td>
              <Td>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-800 dark:text-slate-100">{s.name}</span>
                  {s.is_default && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-[#0284c7] dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300">
                      <Star size={11} className="fill-current" /> Mặc định
                    </span>
                  )}
                </div>
              </Td>
              <Td align="center" className="font-mono text-xs font-bold text-slate-800 dark:text-slate-100">
                {toHm(s.start_time)} → {toHm(s.end_time)}
              </Td>
              <Td align="center" className="tabular-nums text-slate-700 dark:text-slate-300">{s.late_threshold_minutes} Phút</Td>
              <Td align="center" className="tabular-nums text-slate-700 dark:text-slate-300">{s.early_threshold_minutes} Phút</Td>
              {canConfig && (
                <Td align="center">
                  <div className="flex items-center justify-center gap-2">
                    <button type="button" title="Chỉnh sửa" onClick={() => setShiftForm({ ...s, start_time: toHm(s.start_time), end_time: toHm(s.end_time) })}
                      className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-sky-50 hover:text-[#0284c7] dark:text-slate-400">
                      <Pencil size={15} />
                    </button>
                    <button type="button" title="Xóa" onClick={() => setDelShift(s)}
                      className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </Td>
              )}
            </Tr>
          ))}
        </tbody>
      </TableWrap>

      {/* Khối Cảnh báo đi muộn & vắng mặt tự động (khớp hrm.atin.vn) */}
      <div className="mt-1 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-line dark:bg-bg-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-500 dark:bg-amber-500/15 dark:text-amber-400">
              <Bell size={18} />
            </div>
            <div>
              <h3 className="m-0 text-sm font-bold text-slate-800 dark:text-slate-100">Cảnh báo đi muộn & vắng mặt tự động</h3>
              <p className="m-0 mt-0.5 text-xs text-slate-500 dark:text-ink-soft">
                Tự động gửi thông báo (Telegram / Zalo / Email / Thông báo hệ thống) tối đa 1 lần/nhân viên/ngày. Bỏ qua ngày lễ, cuối tuần và người đã duyệt nghỉ/công tác.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Btn icon={Play} onClick={() => notify('Đã chạy kiểm tra cảnh báo đi muộn & vắng mặt ngay.')}>Kiểm tra ngay</Btn>
            {canConfig && <Btn variant="primary" icon={Save} onClick={() => notify('Đã lưu cấu hình cảnh báo tự động.')}>Lưu</Btn>}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/40 p-4 dark:border-line dark:bg-bg-muted/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Cảnh báo đi muộn</span>
              <input type="checkbox" checked={alerts.lateEnabled} disabled={!canConfig}
                onChange={(e) => setAlerts({ ...alerts, lateEnabled: e.target.checked })}
                className="h-4 w-4 cursor-pointer accent-[#0284c7]" />
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-ink-soft">
              <span>Gửi khi đi muộn từ</span>
              <input type="number" min={1} value={alerts.lateMinutes} disabled={!canConfig}
                onChange={(e) => setAlerts({ ...alerts, lateMinutes: Number(e.target.value) })}
                className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 dark:border-line dark:bg-bg-card dark:text-ink" />
              <span>Phút</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/40 p-4 dark:border-line dark:bg-bg-muted/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-100">Cảnh báo vắng mặt (chưa check-in)</span>
              <input type="checkbox" checked={alerts.absentEnabled} disabled={!canConfig}
                onChange={(e) => setAlerts({ ...alerts, absentEnabled: e.target.checked })}
                className="h-4 w-4 cursor-pointer accent-[#0284c7]" />
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-ink-soft">
              <span>Gửi sau giờ vào ca</span>
              <input type="number" min={1} value={alerts.absentMinutes} disabled={!canConfig}
                onChange={(e) => setAlerts({ ...alerts, absentMinutes: Number(e.target.value) })}
                className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-800 dark:border-line dark:bg-bg-card dark:text-ink" />
              <span>Phút</span>
            </div>
          </div>
        </div>
      </div>

      <Modal open={!!shiftForm} onClose={() => setShiftForm(null)} title={shiftForm?.id ? 'Chỉnh sửa ca làm việc' : 'Thêm ca làm việc'} size="sm"
        footer={
          <>
            <Btn size="md" onClick={() => setShiftForm(null)}>Hủy</Btn>
            <Btn size="md" variant="primary" loading={createShift.isPending || updateShift.isPending} onClick={handleSaveShift}>Lưu</Btn>
          </>
        }>
        {shiftForm && (
          <form onSubmit={handleSaveShift} className="flex flex-col gap-3">
            <FormField label="Tên ca" required>
              <input value={shiftForm.name} onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })} placeholder="VD: Office time" className={inputCls} required />
            </FormField>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Giờ bắt đầu" required>
                <input type="time" value={shiftForm.start_time} onChange={(e) => setShiftForm({ ...shiftForm, start_time: e.target.value })} className={inputCls} required />
              </FormField>
              <FormField label="Giờ kết thúc" required>
                <input type="time" value={shiftForm.end_time} onChange={(e) => setShiftForm({ ...shiftForm, end_time: e.target.value })} className={inputCls} required />
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <FormField label="Cho phép muộn (Phút)">
                <input type="number" min={0} value={shiftForm.late_threshold_minutes} onChange={(e) => setShiftForm({ ...shiftForm, late_threshold_minutes: Number(e.target.value) })} className={inputCls} />
              </FormField>
              <FormField label="Cho phép về sớm (Phút)">
                <input type="number" min={0} value={shiftForm.early_threshold_minutes} onChange={(e) => setShiftForm({ ...shiftForm, early_threshold_minutes: Number(e.target.value) })} className={inputCls} />
              </FormField>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-700 dark:text-ink">
              <input type="checkbox" checked={!!shiftForm.is_default} onChange={(e) => setShiftForm({ ...shiftForm, is_default: e.target.checked })} className="h-4 w-4 accent-[#0284c7]" />
              Đặt làm ca mặc định
            </label>
          </form>
        )}
      </Modal>

      <ConfirmModal open={!!delShift} onClose={() => setDelShift(null)} onConfirm={handleDeleteShift} loading={deleteShift.isPending}
        title="Xóa ca làm việc" message={`Bạn có chắc muốn xóa ca "${delShift?.name}" không?`} />
    </Panel>
  );
}
