import { useState } from 'react';
import { LogOut, Printer } from 'lucide-react';
import { useApiMutation } from '@/lib/api';
import { fmtDateTime, fmtDate } from '@/lib/format';
import { Modal } from '@/components/ui/Modal';
import { Btn, FormField, inputCls, DetailList, errMsg } from './ui';

export const PURPOSES = ['Họp / Làm việc', 'Liên hệ công tác', 'Phỏng vấn tuyển dụng', 'Bảo trì / Sửa chữa', 'Giao dịch / Ký hợp đồng', 'Giao hàng / Shipper', 'Khách tham quan', 'Thăm thân nhân', 'Khác'];
const LIMITS = { full_name: 255, address: 500, host_name: 255, verified_by: 255, visit_purpose: 255, license_plate: 20, badge_number: 50, notes: 1000, phone_number: 20 };

/** Đón tiếp khách / Sửa thông tin khách (POST|PUT /smart-face/visitors). */
export function VisitorFormModal({ visitor, depts, purposes, onClose, notify }) {
  const edit = !!visitor;
  const [f, setF] = useState(() => ({
    citizen_id: '', full_name: '', birthday: '', gender: '', phone_number: '', address: '', department_id: '', host_name: '',
    verified_by: 'Trực ban', visit_purpose: purposes[0], custom_purpose: '', license_plate: '', badge_number: '', notes: '', ...(visitor ?? {}),
  }));
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF((o) => ({ ...o, [k]: e.target.value }));
  const save = useApiMutation(edit ? 'PUT' : 'POST', edit ? `/smart-face/visitors/${visitor.id}` : '/smart-face/visitors', { invalidate: ['/smart-face/visitors'] });

  const submit = () => {
    if (!edit && !f.citizen_id.trim()) return setErr('Vui lòng nhập hoặc quét số CCCD.');
    if (f.citizen_id && !/^(\d{9}|\d{12})$/.test(f.citizen_id.trim())) return setErr('Số CCCD/CMND phải gồm đúng 9 hoặc 12 chữ số.');
    if (!f.full_name.trim()) return setErr('Vui lòng nhập họ và tên khách.');
    if (f.phone_number && !/^[0-9+\s-]{8,20}$/.test(f.phone_number)) return setErr('Số điện thoại không hợp lệ.');
    if (f.birthday && new Date(f.birthday) > new Date()) return setErr('Ngày sinh không được lớn hơn ngày hiện tại.');
    for (const [k, n] of Object.entries(LIMITS)) if (String(f[k] ?? '').length > n) return setErr(`Trường vượt quá ${n} ký tự.`);
    const dept = depts.find((d) => String(d.id) === String(f.department_id));
    const body = { ...f, visit_purpose: f.visit_purpose === 'Khác' ? f.custom_purpose || 'Khác' : f.visit_purpose, department_name: dept?.name ?? f.department_name,
      ...(edit ? {} : { check_in_time: new Date().toISOString(), status: 'IN_BUILDING' }) };
    save.mutate(body, {
      onSuccess: () => { notify(edit ? 'Cập nhật thông tin khách thành công.' : `Đã đón tiếp khách ${f.full_name} vào tòa nhà.`); onClose(); },
      onError: (e) => setErr(errMsg(e, edit ? 'Không thể cập nhật thông tin.' : 'Lỗi lưu thông tin khách.')),
    });
  };

  return (
    <Modal open onClose={onClose} title={edit ? `Sửa thông tin khách: ${visitor.full_name}` : 'Đón tiếp khách vào tòa nhà'} size="lg"
      footer={<><Btn size="md" onClick={onClose}>Hủy</Btn><Btn size="md" variant="primary" loading={save.isPending} onClick={submit}>{edit ? 'Lưu thay đổi' : 'Xác nhận đón khách'}</Btn></>}>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField label="Số CCCD / CMND" required={!edit}><input className={inputCls} value={f.citizen_id} onChange={set('citizen_id')} placeholder="012345678901 hoặc quét mã QR CCCD..." /></FormField>
        <FormField label="Họ và tên" required><input className={inputCls} value={f.full_name} onChange={set('full_name')} placeholder="Nhập họ và tên..." /></FormField>
        <FormField label="Ngày sinh"><input type="date" className={inputCls} value={f.birthday?.slice(0, 10) ?? ''} onChange={set('birthday')} /></FormField>
        <FormField label="Giới tính"><select className={inputCls} value={f.gender ?? ''} onChange={set('gender')}><option value="">—</option><option value="male">Nam</option><option value="female">Nữ</option><option value="other">Khác</option></select></FormField>
        <FormField label="Số điện thoại"><input className={inputCls} value={f.phone_number ?? ''} onChange={set('phone_number')} /></FormField>
        <FormField label="Địa chỉ thường trú"><input className={inputCls} value={f.address ?? ''} onChange={set('address')} placeholder="Địa chỉ ghi trên CCCD..." /></FormField>
        <FormField label="Bộ phận / Phòng ban đến"><select className={inputCls} value={f.department_id ?? ''} onChange={set('department_id')}><option value="">Chọn phòng ban</option>{depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}</select></FormField>
        <FormField label="Cán bộ tiếp đón / Người cần gặp"><input className={inputCls} value={f.host_name ?? ''} onChange={set('host_name')} placeholder="Nhập người tiếp đón / bộ phận liên hệ..." /></FormField>
        <FormField label="Người tiếp đón & xác nhận"><input className={inputCls} value={f.verified_by ?? ''} onChange={set('verified_by')} placeholder="Tên trực ban / cán bộ xác nhận..." /></FormField>
        <FormField label="Lý do đến / Mục đích liên hệ"><select className={inputCls} value={purposes.includes(f.visit_purpose) ? f.visit_purpose : 'Khác'} onChange={set('visit_purpose')}>{purposes.map((p) => <option key={p}>{p}</option>)}</select></FormField>
        {f.visit_purpose === 'Khác' && <FormField label="Lý do khác" className="sm:col-span-2"><input className={inputCls} value={f.custom_purpose ?? ''} onChange={set('custom_purpose')} placeholder="Nhập lý do cụ thể khác..." /></FormField>}
        <FormField label="Biển số xe (nếu có xe vào)"><input className={inputCls} value={f.license_plate ?? ''} onChange={set('license_plate')} placeholder="Nhập biển số xe..." /></FormField>
        <FormField label="Số thẻ đeo / Thẻ khách phát"><input className={inputCls} value={f.badge_number ?? ''} onChange={set('badge_number')} placeholder="Nhập mã thẻ cấp phát..." /></FormField>
        <FormField label="Ghi chú của trực ban" className="sm:col-span-2"><textarea rows={3} className={`${inputCls} h-auto py-2`} value={f.notes ?? ''} onChange={set('notes')} placeholder="Ghi chú thêm về đồ đạc mang theo, bàn giao thiết bị..." /></FormField>
      </div>
      {err && <p className="mt-3 text-xs font-medium text-rose-700 dark:text-rose-300">{err}</p>}
    </Modal>
  );
}

const durationText = (m) => (m <= 0 ? '0 phút' : m < 60 ? `${m} phút` : `${Math.floor(m / 60)} giờ ${m % 60} phút (${m} phút)`);

export function VisitorDetailModal({ visitor: v, onClose, onCheckout, busy }) {
  if (!v) return null;
  const inside = !v.check_out_time;
  const mins = v.duration_minutes ?? Math.max(0, Math.round(((v.check_out_time ? new Date(v.check_out_time) : new Date()) - new Date(v.check_in_time)) / 60000));
  return (
    <Modal open onClose={onClose} title={`Phiếu đón tiếp khách trực ban #${v.id}`} size="lg"
      footer={<>
        <Btn size="md" icon={Printer} onClick={() => window.print()}>In phiếu trực ban</Btn>
        {inside && <Btn size="md" variant="primary" icon={LogOut} loading={busy} onClick={() => onCheckout(v)}>Ghi nhận ra (Check-out)</Btn>}
        <Btn size="md" onClick={onClose}>Đóng</Btn>
      </>}>
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Lịch trình vào / ra & Lưu trú</h3>
      <DetailList className="mb-4" items={[
        ['Thời gian vào', fmtDateTime(v.check_in_time)], ['Thời gian ra', inside ? 'Chưa rời tòa nhà' : fmtDateTime(v.check_out_time)],
        ['Thời gian lưu trú', `${durationText(mins)}${inside ? ' — Đang tính theo thời gian thực' : ''}`],
        ['Bộ phận / Phòng ban đến làm việc', v.department_name || 'Chung'], ['Lý do đến / Mục đích', v.visit_purpose],
        ['Biển số xe & Số thẻ đeo', `${v.license_plate || '—'} · Thẻ: ${v.badge_number || '—'}`],
      ]} />
      <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">Thông tin nhân thân khách (CCCD)</h3>
      <DetailList items={[
        ['Họ và tên', v.full_name], ['Số CCCD / CMND', v.citizen_id], ['Ngày sinh', v.birthday ? fmtDate(v.birthday) : '—'],
        ['Số điện thoại', v.phone_number], ['Nơi thường trú', v.address], ['Ghi chú / Thông tin bổ sung', v.notes],
      ]} />
    </Modal>
  );
}
