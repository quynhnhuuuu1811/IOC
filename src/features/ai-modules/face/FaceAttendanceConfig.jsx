import { useEffect, useState } from 'react';
import { Settings2, Clock, Camera, Plus, Pencil, Trash2, Save, RefreshCw } from 'lucide-react';
import { useApi, useApiMutation, listOf } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import {
  Panel, PanelTitle, Btn, RowAction, TableWrap, Th, Tr, Td, EmptyRow, LoadingRow,
  ConfirmModal, FormField, inputCls, KSelect, useNotice, errMsg,
} from './ui';

const CHECKOUT_MODES = [
  { value: 'DIRECTION_FIRST', label: 'Ưu tiên hướng camera (IN/OUT)' },
  { value: 'FIRST_LAST', label: 'Lượt đầu vào – lượt cuối ra' },
];
const EMPTY_SHIFT = { name: '', start_time: '08:00', end_time: '17:00', late_threshold_minutes: 15, early_threshold_minutes: 15, is_default: false };
const toHm = (t) => (t ? String(t).slice(0, 5) : '');
const toHms = (t) => (t && t.length === 5 ? `${t}:00` : t);

export default function FaceAttendanceConfig() {
  const [notice, notify] = useNotice();
  const cfgQ = useApi('/smart-face/attendance/config');
  const shiftQ = useApi('/smart-face/work-shifts');

  const saveCfg = useApiMutation('PUT', '/smart-face/attendance/config', { invalidate: ['/smart-face/attendance/config'] });
  const createShift = useApiMutation('POST', '/smart-face/work-shifts', { invalidate: ['/smart-face/work-shifts'] });
  const updateShift = useApiMutation('PUT', (s) => `/smart-face/work-shifts/${s.id}`, { invalidate: ['/smart-face/work-shifts'] });
  const deleteShift = useApiMutation('DELETE', (s) => `/smart-face/work-shifts/${s.id}`, { invalidate: ['/smart-face/work-shifts'] });

  const [settings, setSettings] = useState(null);
  const [shiftForm, setShiftForm] = useState(null);
  const [delShift, setDelShift] = useState(null);

  useEffect(() => {
    if (cfgQ.data?.settings) setSettings({ ...cfgQ.data.settings });
  }, [cfgQ.data]);

  const cameras = cfgQ.data?.cameras ?? [];
  const shifts = listOf(shiftQ.data);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    if (!settings) return;
    try {
      await saveCfg.mutateAsync({ settings });
      notify('Đã lưu cấu hình chấm công.');
    } catch (err) { notify(errMsg(err), 'error'); }
  };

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
    <div className="flex flex-col gap-4">
      {notice}
      <Panel>
        <PanelTitle icon={Settings2} title="Cấu hình chấm công"
          actions={
            <>
              <Btn icon={RefreshCw} onClick={() => cfgQ.refetch()} loading={cfgQ.isFetching}>Làm mới</Btn>
              <Btn variant="primary" icon={Save} loading={saveCfg.isPending} onClick={handleSaveSettings}>Lưu cấu hình</Btn>
            </>
          }
        />
        {settings ? (
          <form onSubmit={handleSaveSettings} className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <FormField label="Chế độ xác định giờ ra">
              <KSelect value={settings.checkout_mode} onChange={(v) => setSettings({ ...settings, checkout_mode: v })} options={CHECKOUT_MODES} />
            </FormField>
            <FormField label="Khoảng cách tối thiểu vào – ra (phút)">
              <input type="number" min={0} value={settings.min_checkout_gap_minutes ?? 30}
                onChange={(e) => setSettings({ ...settings, min_checkout_gap_minutes: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <FormField label="Ngưỡng độ khớp khuôn mặt (%)">
              <input type="number" min={0} max={100} value={settings.min_score_match ?? 60}
                onChange={(e) => setSettings({ ...settings, min_score_match: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <FormField label="Khử trùng lặp sự kiện (giây)">
              <input type="number" min={0} value={settings.dedup_window_seconds ?? 60}
                onChange={(e) => setSettings({ ...settings, dedup_window_seconds: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <FormField label="Chấp nhận vào trước ca (phút)">
              <input type="number" min={0} value={settings.checkin_grace_before_minutes ?? 60}
                onChange={(e) => setSettings({ ...settings, checkin_grace_before_minutes: Number(e.target.value) })} className={inputCls} />
            </FormField>
            <FormField label="Chấp nhận ra ca qua đêm (phút)">
              <input type="number" min={0} value={settings.overnight_checkout_grace_minutes ?? 240}
                onChange={(e) => setSettings({ ...settings, overnight_checkout_grace_minutes: Number(e.target.value) })} className={inputCls} />
            </FormField>
          </form>
        ) : <div className="py-6 text-center text-sm text-slate-500 dark:text-slate-400">Đang tải cấu hình...</div>}
      </Panel>

      <Panel>
        <PanelTitle icon={Clock} title="Ca làm việc"
          actions={<Btn variant="primary" icon={Plus} onClick={() => setShiftForm({ ...EMPTY_SHIFT })}>Thêm ca làm</Btn>}
        />
        <TableWrap>
          <thead>
            <tr>
              <Th>Tên ca</Th>
              <Th align="center">Giờ bắt đầu</Th>
              <Th align="center">Giờ kết thúc</Th>
              <Th align="center">Ngưỡng đi muộn</Th>
              <Th align="center">Ngưỡng về sớm</Th>
              <Th align="center">Mặc định</Th>
              <Th align="center">Thao tác</Th>
            </tr>
          </thead>
          <tbody>
            {shiftQ.isLoading ? <LoadingRow colSpan={7} /> : !shifts.length ? (
              <EmptyRow colSpan={7} icon={Clock} title="Chưa có ca làm việc nào" />
            ) : shifts.map((s) => (
              <Tr key={s.id}>
                <Td className="font-semibold">{s.name}</Td>
                <Td align="center" className="font-mono text-xs">{toHm(s.start_time)}</Td>
                <Td align="center" className="font-mono text-xs">{toHm(s.end_time)}</Td>
                <Td align="center" className="tabular-nums">{s.late_threshold_minutes} phút</Td>
                <Td align="center" className="tabular-nums">{s.early_threshold_minutes} phút</Td>
                <Td align="center">{s.is_default ? <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:bg-blue-500/15 dark:text-blue-300">Mặc định</span> : '—'}</Td>
                <Td align="center">
                  <div className="flex items-center justify-center gap-1.5">
                    <RowAction icon={Pencil} title="Chỉnh sửa" onClick={() => setShiftForm({ ...s, start_time: toHm(s.start_time), end_time: toHm(s.end_time) })} />
                    <RowAction icon={Trash2} title="Xóa" tone="red" onClick={() => setDelShift(s)} />
                  </div>
                </Td>
              </Tr>
            ))}
          </tbody>
        </TableWrap>
      </Panel>

      <Panel>
        <PanelTitle icon={Camera} title="Camera chấm công" />
        <TableWrap>
          <thead>
            <tr>
              <Th>Camera</Th>
              <Th>Mã camera</Th>
              <Th align="center">Vai trò</Th>
              <Th align="center">Kích hoạt</Th>
              <Th align="center">Trạng thái</Th>
            </tr>
          </thead>
          <tbody>
            {!cameras.length ? <EmptyRow colSpan={5} icon={Camera} title="Chưa có camera nào" /> : cameras.map((c) => (
              <Tr key={c.camera_id}>
                <Td className="font-semibold">{c.camera_name}</Td>
                <Td className="font-mono text-xs text-slate-500 dark:text-slate-400">{c.camera_code}</Td>
                <Td align="center" className="text-xs font-semibold">{c.role || 'BOTH'}</Td>
                <Td align="center" className="text-xs">{c.enabled ? 'Đang bật' : 'Tắt'}</Td>
                <Td align="center">
                  <span className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${c.status === 'ONLINE'
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                    : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300'}`}>
                    {c.status === 'ONLINE' ? 'Trực tuyến' : 'Mất kết nối'}
                  </span>
                </Td>
              </Tr>
            ))}
          </tbody>
        </TableWrap>
      </Panel>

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
              <input value={shiftForm.name} onChange={(e) => setShiftForm({ ...shiftForm, name: e.target.value })} className={inputCls} required />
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
              <FormField label="Ngưỡng đi muộn (phút)">
                <input type="number" min={0} value={shiftForm.late_threshold_minutes} onChange={(e) => setShiftForm({ ...shiftForm, late_threshold_minutes: Number(e.target.value) })} className={inputCls} />
              </FormField>
              <FormField label="Ngưỡng về sớm (phút)">
                <input type="number" min={0} value={shiftForm.early_threshold_minutes} onChange={(e) => setShiftForm({ ...shiftForm, early_threshold_minutes: Number(e.target.value) })} className={inputCls} />
              </FormField>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-sm font-medium text-slate-600 dark:text-ink">
              <input type="checkbox" checked={!!shiftForm.is_default} onChange={(e) => setShiftForm({ ...shiftForm, is_default: e.target.checked })} className="h-4 w-4 accent-blue-600" />
              Đặt làm ca mặc định
            </label>
          </form>
        )}
      </Modal>

      <ConfirmModal open={!!delShift} onClose={() => setDelShift(null)} onConfirm={handleDeleteShift} loading={deleteShift.isPending}
        title="Xóa ca làm việc" message={`Bạn có chắc muốn xóa ca "${delShift?.name}" không?`} />
    </div>
  );
}
