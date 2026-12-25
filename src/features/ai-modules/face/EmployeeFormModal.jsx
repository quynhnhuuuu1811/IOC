import { useState } from 'react';
import { ImageUp, ChevronDown, ChevronUp } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { api, assetUrl } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import { Btn, FormField, inputCls, errMsg } from './ui';

const LIMITS = { code: 50, full_name: 200, position: 200, phone_number: 20, email: 255, address: 500, card_id: 50, job_duties: 500, notes: 1000 };

/** Thêm / Cập nhật nhân viên (POST|PUT /smart-face/employees), kèm tải ảnh khuôn mặt (POST /smart-face/detect-image). */
export function EmployeeFormModal({ employee, depts, onClose, notify }) {
  const edit = !!employee;
  const qc = useQueryClient();
  const [f, setF] = useState(() => ({
    code: '', department_id: '', position: '', phone_number: '', email: '', birthday: '', gender: '', address: '',
    citizen_id: '', card_id: '', job_duties: '', start_time: '', end_time: '', status: 1, time_recorder_id: '', notes: '',
    ...(employee ?? {}), full_name: employee?.full_name ?? employee?.name ?? '',
  }));
  const [more, setMore] = useState(false);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(employee?.snapshot_url ?? null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.value }));

  const submit = async () => {
    if (!String(f.code).trim() || !String(f.full_name).trim()) return setErr('Mã NV và Họ tên là bắt buộc.');
    for (const [k, n] of Object.entries(LIMITS)) if (String(f[k] ?? '').length > n) return setErr(`Trường vượt quá ${n} ký tự.`);
    if (f.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email)) return setErr('Địa chỉ Email không hợp lệ.');
    if (f.citizen_id && !/^\d{9,12}$/.test(f.citizen_id)) return setErr('CCCD/CMND không hợp lệ (chỉ gồm 9-12 chữ số).');
    if (f.birthday && new Date(f.birthday) > new Date()) return setErr('Ngày sinh không được lớn hơn ngày hiện tại.');
    if (f.time_recorder_id && !/^[1-9]\d{0,14}$/.test(String(f.time_recorder_id))) return setErr('ID máy chấm công phải là số nguyên dương từ 1 đến 15 chữ số.');
    setBusy(true); setErr('');
    const dep = depts.find((d) => String(d.id) === String(f.department_id));
    const body = { ...f, name: f.full_name, user_code: f.code, department_id: f.department_id ? Number(f.department_id) : null, department_name: dep?.name ?? null, status: Number(f.status) };
    try {
      const saved = edit ? await api.put(`/smart-face/employees/${employee.id}`, body) : await api.post('/smart-face/employees', { ...body, person_type: 1, face_registered: false });
      const id = edit ? employee.id : (saved?.data?.id ?? saved?.id);
      if (file && id) {
        const fd = new FormData(); fd.append('file', file);
        const res = await fetch(assetUrl(`/api/v1/smart-face/detect-image?employee_id=${id}`), { method: 'POST', body: fd });
        if (!res.ok) notify('Đã lưu thông tin nhân viên, nhưng lỗi tải ảnh khuôn mặt.', 'error');
      }
      qc.invalidateQueries({ predicate: (q) => /^\/smart-face\/(employees|departments)/.test(String(q.queryKey[0])) });
      notify(edit ? 'Cập nhật nhân viên thành công.' : 'Thêm nhân viên thành công.');
      onClose();
    } catch (e) { setErr(errMsg(e, 'Lưu thất bại.')); } finally { setBusy(false); }
  };

  const pick = (fl) => { if (!fl) return; if (!fl.type.startsWith('image/')) { setErr('Vui lòng chọn tệp hình ảnh (JPG, PNG, WEBP).'); return; } setFile(fl); setPreview(URL.createObjectURL(fl)); };

  return (
    <Modal open onClose={onClose} title={edit ? 'Cập nhật nhân viên' : 'Thêm nhân viên'} size="lg"
      footer={<><Btn size="md" onClick={onClose}>Hủy</Btn><Btn size="md" variant="primary" loading={busy} onClick={submit}>{edit ? 'Cập nhật' : 'Thêm nhân viên'}</Btn></>}>
      <div className="grid gap-4 sm:grid-cols-[160px_1fr]">
        <div className="flex flex-col items-center gap-2">
          <label className="flex h-40 w-40 cursor-pointer items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800/50"
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0]); }}>
            {preview ? <img src={preview} alt="Ảnh khuôn mặt nhận diện" className="h-full w-full object-cover" /> : <ImageUp size={28} className="text-blue-500" aria-hidden />}
            <input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
          </label>
          <span className="text-center text-2xs font-semibold text-slate-500 dark:text-slate-400">{file ? 'Đã chọn ảnh mới' : employee?.face_registered ? '✓ Đã đăng ký' : '○ Chưa đăng ký'}</span>
          <span className="text-center text-2xs text-slate-500 dark:text-slate-400">Định dạng hỗ trợ: JPG, PNG, WEBP</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <FormField label="Mã NV" required><input className={inputCls} value={f.code ?? ''} onChange={set('code')} placeholder="VD: NV001" /></FormField>
          <FormField label="Họ và tên" required><input className={inputCls} value={f.full_name} onChange={set('full_name')} placeholder="Họ tên đầy đủ" /></FormField>
          <FormField label="Phòng ban"><select className={inputCls} value={f.department_id ?? ''} onChange={set('department_id')}><option value="">Chọn</option>{depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></FormField>
          <FormField label="Chức vụ"><input className={inputCls} value={f.position ?? ''} onChange={set('position')} placeholder="Nhập chức vụ..." /></FormField>
          <FormField label="Số điện thoại"><input className={inputCls} value={f.phone_number ?? ''} onChange={set('phone_number')} /></FormField>
          <FormField label="Email"><input className={inputCls} value={f.email ?? ''} onChange={set('email')} placeholder="email@company.com" /></FormField>
        </div>
      </div>
      <button type="button" onClick={() => setMore((m) => !m)} className="mt-4 flex w-full items-center justify-between rounded-lg border border-line bg-bg-muted px-3 py-2 text-xs font-semibold text-ink-soft">
        Thông tin bổ sung {more ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
      </button>
      {more && (
        <div className="mt-3 grid gap-3 sm:grid-cols-3">
          <FormField label="Ngày sinh"><input type="date" className={inputCls} value={f.birthday?.slice(0, 10) ?? ''} onChange={set('birthday')} /></FormField>
          <FormField label="Giới tính"><select className={inputCls} value={f.gender ?? ''} onChange={set('gender')}><option value="">Chọn</option><option value="male">Nam</option><option value="female">Nữ</option><option value="other">Khác</option></select></FormField>
          <FormField label="Số CCCD/CMND"><input className={inputCls} value={f.citizen_id ?? ''} onChange={set('citizen_id')} placeholder="9-12 chữ số" /></FormField>
          <FormField label="Địa chỉ" className="sm:col-span-2"><input className={inputCls} value={f.address ?? ''} onChange={set('address')} placeholder="Địa chỉ thường trú" /></FormField>
          <FormField label="Mã thẻ"><input className={inputCls} value={f.card_id ?? ''} onChange={set('card_id')} placeholder="Mã thẻ nhân viên" /></FormField>
          <FormField label="Công việc / Nhiệm vụ" className="sm:col-span-3"><input className={inputCls} value={f.job_duties ?? ''} onChange={set('job_duties')} placeholder="Mô tả công việc" /></FormField>
          <FormField label="Giờ vào ca"><input type="time" className={inputCls} value={f.start_time ?? ''} onChange={set('start_time')} /></FormField>
          <FormField label="Giờ tan ca"><input type="time" className={inputCls} value={f.end_time ?? ''} onChange={set('end_time')} /></FormField>
          <FormField label="Trạng thái"><select className={inputCls} value={f.status} onChange={set('status')}><option value={1}>Hoạt động</option><option value={0}>Tạm dừng</option></select></FormField>
          <FormField label="ID máy chấm công"><input className={inputCls} value={f.time_recorder_id ?? ''} onChange={set('time_recorder_id')} placeholder="ID" /></FormField>
          <FormField label="Ghi chú" className="sm:col-span-2"><input className={inputCls} value={f.notes ?? ''} onChange={set('notes')} placeholder="Ghi chú nội bộ" /></FormField>
        </div>
      )}
      {err && <p className="mt-3 text-xs font-medium text-rose-700 dark:text-rose-300">{err}</p>}
    </Modal>
  );
}
