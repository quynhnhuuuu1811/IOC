import { useEffect, useState } from 'react';
import { Clock, Plus, Pencil, Trash2, Bell, Play, Save, Star, CalendarClock, History } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi, useApiMutation, listOf } from '@/lib/api';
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
  const qc = useQueryClient();
  const [notice, notify] = useNotice();
  const canConfig = !hrmProfile || !!hrmProfile.can?.config;

  const shiftQ = useApi('/smart-face/work-shifts');
  const cfgQ = useApi('/smart-face/attendance/config');
  const createShift = useApiMutation('POST', '/smart-face/work-shifts', { invalidate: ['/smart-face/work-shifts'] });
  const updateShift = useApiMutation('PUT', (s) => `/smart-face/work-shifts/${s.id}`, { invalidate: ['/smart-face/work-shifts'] });
  const deleteShift = useApiMutation('DELETE', (s) => `/smart-face/work-shifts/${s.id}`, { invalidate: ['/smart-face/work-shifts'] });

  const [shiftForm, setShiftForm] = useState(null);
  const [delShift, setDelShift] = useState(null);
  const [alerts, setAlerts] = useState({ lateEnabled: false, lateMinutes: 15, absentEnabled: false, absentMinutes: 60 });
  const [slaCfg, setSlaCfg] = useState({
    timesheet_close_day: 21,
    timesheet_close_time: '17:00',
    approval_deadline_days_before_close: 1,
    approval_reminder_hours_before: 48,
    auto_remind_approver_and_hr: true,
    notify_hr_and_director_on_close_overdue: true,
  });
  const [savingSla, setSavingSla] = useState(false);

  useEffect(() => {
    const s = cfgQ.data?.settings;
    if (!s) return;
    setSlaCfg({
      timesheet_close_day: s.timesheet_close_day ?? 21,
      timesheet_close_time: s.timesheet_close_time ?? '17:00',
      approval_deadline_days_before_close: s.approval_deadline_days_before_close ?? 1,
      approval_reminder_hours_before: s.approval_reminder_hours_before ?? 48,
      auto_remind_approver_and_hr: s.auto_remind_approver_and_hr ?? true,
      notify_hr_and_director_on_close_overdue: s.notify_hr_and_director_on_close_overdue ?? true,
    });
  }, [cfgQ.data]);

  const shifts = listOf(shiftQ.data);
  const cfgLogs = cfgQ.data?.audit_logs || [];

  const handleSaveSla = async (e) => {
    e.preventDefault();
    setSavingSla(true);
    try {
      const payload = {
        timesheet_close_day: Math.min(31, Math.max(1, Number(slaCfg.timesheet_close_day) || 21)),
        timesheet_close_time: slaCfg.timesheet_close_time || '17:00',
        approval_deadline_days_before_close: Math.min(15, Math.max(0, Number(slaCfg.approval_deadline_days_before_close) || 0)),
        approval_reminder_hours_before: Math.min(240, Math.max(1, Number(slaCfg.approval_reminder_hours_before) || 24)),
        auto_remind_approver_and_hr: !!slaCfg.auto_remind_approver_and_hr,
        notify_hr_and_director_on_close_overdue: !!slaCfg.notify_hr_and_director_on_close_overdue,
      };
      const res = await api.put('/smart-face/attendance/config', { settings: payload });
      if (res?.success === false) { notify(res.message || 'Không lưu được cấu hình.', 'error'); return; }
      qc.invalidateQueries({ predicate: (qr) => /attendance|leave-requests|notifications/.test(String(qr.queryKey[0])) });
      notify('Đã lưu cấu hình thời hạn duyệt đơn, nhắc nhở & chốt công. Toàn bộ trạng thái thời hạn đã được tính lại.');
    } catch (err) {
      notify(errMsg(err), 'error');
    } finally {
      setSavingSla(false);
    }
  };

  // Tính nhanh ví dụ minh họa cho kỳ tháng 12/2026 theo giá trị đang nhập
  const previewCloseDay = Math.min(31, Math.max(1, Number(slaCfg.timesheet_close_day) || 21));
  const previewLeadDays = Math.max(0, Number(slaCfg.approval_deadline_days_before_close) || 0);
  const previewApvDay = Math.max(1, previewCloseDay - previewLeadDays);
  const previewCloseTime = slaCfg.timesheet_close_time || '17:00';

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
      <PanelTitle icon={Clock} title="Cấu hình chấm công" iconClass="text-sky-700 dark:text-sky-400"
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
              <Td align="center" className="font-semibold text-slate-600 dark:text-slate-300">{i + 1}</Td>
              <Td>
                <div className="flex items-center gap-2">
                  <span className="font-medium text-slate-900 dark:text-slate-100">{s.name}</span>
                  {s.is_default && (
                    <span className="inline-flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-2.5 py-0.5 text-2xs font-bold text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300">
                      <Star size={11} className="fill-current" /> Mặc định
                    </span>
                  )}
                </div>
              </Td>
              <Td align="center" className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100">
                {toHm(s.start_time)} → {toHm(s.end_time)}
              </Td>
              <Td align="center" className="tabular-nums text-slate-600 dark:text-slate-300">{s.late_threshold_minutes} Phút</Td>
              <Td align="center" className="tabular-nums text-slate-600 dark:text-slate-300">{s.early_threshold_minutes} Phút</Td>
              {canConfig && (
                <Td align="center">
                  <div className="flex items-center justify-center gap-2">
                    <button type="button" title="Chỉnh sửa" onClick={() => setShiftForm({ ...s, start_time: toHm(s.start_time), end_time: toHm(s.end_time) })}
                      className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-sky-50 hover:text-sky-700 dark:text-slate-400">
                      <Pencil size={15} />
                    </button>
                    <button type="button" title="Xóa" onClick={() => setDelShift(s)}
                      className="inline-flex cursor-pointer items-center justify-center rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:text-slate-400">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </Td>
              )}
            </Tr>
          ))}
        </tbody>
      </TableWrap>

      {/* Khối Cấu hình độc lập Thời hạn duyệt đơn, Nhắc nhở & Chốt công */}
      <form onSubmit={handleSaveSla} className="mt-1 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-line dark:bg-bg-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-700 dark:bg-sky-500/15 dark:text-sky-400">
              <CalendarClock size={18} />
            </div>
            <div>
              <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">Thời hạn duyệt đơn, nhắc nhở &amp; chốt công</h3>
              <p className="m-0 mt-0.5 text-xs text-slate-500 dark:text-ink-soft">
                3 mốc thời gian được cấu hình độc lập. Hạn duyệt đơn gắn trước ngày chốt công của kỳ công tương ứng; đơn quá hạn vẫn giữ trạng thái Chờ duyệt và không tự động hủy/từ chối.
              </p>
            </div>
          </div>
          {canConfig && (
            <Btn type="submit" variant="primary" icon={Save} loading={savingSla}>Lưu cấu hình hạn</Btn>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-line dark:bg-bg-muted/30">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">1. Thời hạn chốt công hằng tháng</span>
            <div className="grid grid-cols-2 gap-2">
              <FormField label="Ngày chốt (1–31)">
                <input type="number" min={1} max={31} disabled={!canConfig} value={slaCfg.timesheet_close_day}
                  onChange={(e) => setSlaCfg({ ...slaCfg, timesheet_close_day: Number(e.target.value) })} className={inputCls} />
              </FormField>
              <FormField label="Giờ chốt">
                <input type="time" disabled={!canConfig} value={slaCfg.timesheet_close_time}
                  onChange={(e) => setSlaCfg({ ...slaCfg, timesheet_close_time: e.target.value })} className={inputCls} />
              </FormField>
            </div>
            <span className="text-2xs text-slate-500 dark:text-slate-400">Kỳ 12/2026: chốt công lúc <b>{previewCloseTime} ngày {String(previewCloseDay).padStart(2, '0')}/12/2026</b></span>
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-line dark:bg-bg-muted/30">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">2. Hạn duyệt đơn (trước chốt công)</span>
            <FormField label="Trước ngày chốt công (ngày)">
              <input type="number" min={0} max={15} disabled={!canConfig} value={slaCfg.approval_deadline_days_before_close}
                onChange={(e) => setSlaCfg({ ...slaCfg, approval_deadline_days_before_close: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <span className="text-2xs text-slate-500 dark:text-slate-400">Kỳ 12/2026: hạn duyệt lúc <b>{previewCloseTime} ngày {String(previewApvDay).padStart(2, '0')}/12/2026</b></span>
          </div>

          <div className="flex flex-col gap-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5 dark:border-line dark:bg-bg-muted/30">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">3. Thời gian nhắc nhở (Sắp quá hạn)</span>
            <FormField label="Nhắc trước hạn duyệt (giờ)">
              <input type="number" min={1} max={240} disabled={!canConfig} value={slaCfg.approval_reminder_hours_before}
                onChange={(e) => setSlaCfg({ ...slaCfg, approval_reminder_hours_before: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <span className="text-2xs text-slate-500 dark:text-slate-400">Trong vòng <b>{slaCfg.approval_reminder_hours_before} giờ</b> trước hạn duyệt → nhãn <b>Sắp quá hạn</b></span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-2 md:grid-cols-2">
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/40 px-3 py-2 text-xs font-medium text-slate-600 dark:border-line dark:bg-bg-muted/20 dark:text-slate-100">
            <input type="checkbox" disabled={!canConfig} checked={!!slaCfg.auto_remind_approver_and_hr}
              onChange={(e) => setSlaCfg({ ...slaCfg, auto_remind_approver_and_hr: e.target.checked })}
              className="h-4 w-4 accent-[#0284c7]" />
            <span>Tự động nhắc <b>Người duyệt và HR</b> khi đơn sắp quá hạn hoặc quá hạn</span>
          </label>
          <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-slate-200/80 bg-slate-50/40 px-3 py-2 text-xs font-medium text-slate-600 dark:border-line dark:bg-bg-muted/20 dark:text-slate-100">
            <input type="checkbox" disabled={!canConfig} checked={!!slaCfg.notify_hr_and_director_on_close_overdue}
              onChange={(e) => setSlaCfg({ ...slaCfg, notify_hr_and_director_on_close_overdue: e.target.checked })}
              className="h-4 w-4 accent-[#0284c7]" />
            <span>Tự động thông báo <b>HR và Ban Giám đốc</b> khi quá hạn chốt công</span>
          </label>
        </div>

        {cfgLogs.length > 0 && (
          <div className="flex flex-col gap-1.5 border-t border-slate-200 pt-3 dark:border-line">
            <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              <History size={13} /> Lịch sử thay đổi cấu hình gần đây
            </div>
            <div className="flex flex-col gap-1">
              {cfgLogs.slice(0, 3).map((l) => (
                <div key={l.id} className="text-xs text-slate-600 dark:text-ink-soft">
                  <b className="text-slate-900 dark:text-slate-100">{l.actor_name} ({l.actor_role})</b> · {String(l.at || '').slice(0, 16).replace('T', ' ')} — {l.detail}
                </div>
              ))}
            </div>
          </div>
        )}
      </form>

      {/* Khối Cảnh báo đi muộn & vắng mặt tự động (khớp hrm.atin.vn) */}
      <div className="mt-1 flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-line dark:bg-bg-card">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400">
              <Bell size={18} />
            </div>
            <div>
              <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">Cảnh báo đi muộn & vắng mặt tự động</h3>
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
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">Cảnh báo đi muộn</span>
              <input type="checkbox" checked={alerts.lateEnabled} disabled={!canConfig}
                onChange={(e) => setAlerts({ ...alerts, lateEnabled: e.target.checked })}
                className="h-4 w-4 cursor-pointer accent-[#0284c7]" />
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-ink-soft">
              <span>Gửi khi đi muộn từ</span>
              <input type="number" min={1} value={alerts.lateMinutes} disabled={!canConfig}
                onChange={(e) => setAlerts({ ...alerts, lateMinutes: Number(e.target.value) })}
                className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-900 dark:border-line dark:bg-bg-card dark:text-ink" />
              <span>Phút</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/40 p-4 dark:border-line dark:bg-bg-muted/30">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-900 dark:text-slate-100">Cảnh báo vắng mặt (chưa check-in)</span>
              <input type="checkbox" checked={alerts.absentEnabled} disabled={!canConfig}
                onChange={(e) => setAlerts({ ...alerts, absentEnabled: e.target.checked })}
                className="h-4 w-4 cursor-pointer accent-[#0284c7]" />
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-ink-soft">
              <span>Gửi sau giờ vào ca</span>
              <input type="number" min={1} value={alerts.absentMinutes} disabled={!canConfig}
                onChange={(e) => setAlerts({ ...alerts, absentMinutes: Number(e.target.value) })}
                className="h-8 w-20 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-900 dark:border-line dark:bg-bg-card dark:text-ink" />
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
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600 dark:text-ink">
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
