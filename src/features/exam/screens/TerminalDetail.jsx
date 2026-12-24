import { useRef, useState } from 'react';
import { ImageUp, X } from 'lucide-react';
import clsx from 'clsx';
import { DevicePage, FormButton, FormRow, SelectRow } from '../components/DeviceForm';
import { SwitchField } from '../components/Dialog';
import { FOCUS, focusInvalid } from '../components/parts';
import { useErrors } from '../components/useErrors';
import { FACE_USES, ON_OFF, TERMINAL_DEFAULTS } from '../data/mockData';
import { macOf, saveTerminal, terminalErrors, useExamData } from '../data/examStore';
import { MAX_REVIEW_FILE, readPhoto } from '../data/photos';

const TEXT = { name: 100, note: 500, imei: 15, mac: 17, host: 200 }; // các ô gõ tay và độ dài tối đa
const NUMBERS = ['threshold', 'distance', 'interval']; // bỏ trống thì dùng giá trị mặc định
const SWITCHES = [['antiSpoof', 'Kiểm tra giả mạo'], ['autoStart', 'Tự động bật chương trình'], ['light', 'Sử dụng đèn']];
const EMPTY = { centerId: '', areaId: '', use: 'nhan_dien', name: '', note: '', imei: '', mac: '', host: '', ...TERMINAL_DEFAULTS };
const REQUIRED_KEYS = ['centerId', 'areaId', 'use', ...Object.keys(TEXT), 'startTimer', 'screensaver'];
// Tối đa 2 cột, tự về 1 cột khi mỗi cột hẹp hơn 27rem (kể cả khi tăng Cỡ chữ)
const GRID = 'grid grid-cols-[repeat(auto-fit,minmax(min(100%,max(27rem,40%)),1fr))] gap-x-8 gap-y-3';

/** Ô chọn logo hiện trên màn hình thiết bị. logo: { name, url } hoặc null */
function LogoRow({ logo, editing, error, onChange, onError }) {
  const pick = async (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) { onError('Chỉ nhận ảnh JPG hoặc PNG.'); return; }
    if (file.size > MAX_REVIEW_FILE) { onError('Ảnh vượt quá 5 MB.'); return; }
    try { onChange({ name: file.name, url: await readPhoto(file) }); } catch (x) { onError(x.message); }
  };
  const preview = logo && <img src={logo.url} alt="Logo của thiết bị" className="h-6 w-10 shrink-0 rounded border border-line bg-white object-contain" />;
  return (
    <FormRow label="Logo" error={error}>
      {({ className, ...link }) => (editing ? (
        <div className="flex items-center gap-2">
          <label className={clsx('flex h-9 min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-lg border border-dashed px-3 text-[13px] text-ink transition-colors focus-within:ring-2 focus-within:ring-brand/50 hover:border-brand hover:bg-bg-muted', error ? 'border-ioc-danger' : 'border-line-strong')}>
            {preview ?? <ImageUp size={15} className="shrink-0 text-ink-soft" aria-hidden />}
            <span className="truncate">{logo?.name ?? 'Chọn ảnh (JPG, PNG ≤ 5MB)'}</span>
            <input {...link} type="file" accept=".jpg,.jpeg,.png" onChange={pick} className="sr-only" />
          </label>
          {logo && <button type="button" aria-label="Bỏ logo" title="Bỏ logo" onClick={() => onChange(null)} className={clsx(FOCUS, 'grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-lg border border-line text-ink-soft transition-colors hover:bg-bg-muted hover:text-ioc-danger')}><X size={15} aria-hidden /></button>}
        </div>
      ) : logo ? <span className={clsx(className, 'flex items-center gap-2 !bg-bg-muted')}>{preview}<span className="truncate">{logo.name}</span></span>
        : <input {...link} className={className} readOnly value="Chưa có" />)}
    </FormRow>
  );
}

/** Màn thêm mới, xem và sửa một Face Terminal. device bỏ trống là thêm mới. onDone(thông báo) được gọi sau khi lưu. */
export default function TerminalDetail({ device, adding, startEditing, onBack, onDone }) {
  const db = useExamData();
  const form = useRef(null);
  const valuesOf = (t) => {
    const all = { ...EMPTY, ...t, areaId: t?.areaId ?? '', centerId: db.areas.find((a) => a.id === t?.areaId)?.centerId ?? '' };
    return { ...all, ...Object.fromEntries(NUMBERS.map((key) => [key, String(all[key])])) };
  };
  const [draft, setDraft] = useState(() => (adding || startEditing ? valuesOf(device) : null)); // null = đang xem
  const [logoError, setLogoError] = useState('');
  const v = draft ?? valuesOf(device);
  const { errors, incomplete, clear, check } = useErrors(REQUIRED_KEYS.map((key) => v[key]));
  const editing = Boolean(draft);
  const change = (values) => { clear(...Object.keys(values)); setDraft((old) => ({ ...old, ...values })); };
  const submit = (e) => {
    e.preventDefault();
    const text = Object.fromEntries(Object.keys(TEXT).map((key) => [key, v[key].replace(/\s+/g, ' ').trim()]));
    const numbers = Object.fromEntries(NUMBERS.map((key) => [key, v[key].trim() ? Number(v[key].trim().replace(',', '.')) : TERMINAL_DEFAULTS[key]]));
    const { centerId, ...values } = { ...v, ...text, ...numbers, mac: macOf(text.mac) };
    if (!check(terminalErrors(db, { ...values, centerId }, device?.id))) { focusInvalid(form.current); return; }
    // Khi nối thật, hệ thống tự kiểm tra kết nối; tạm coi như thiết bị mới là kết nối được
    const id = saveTerminal(device?.id, { ...values, status: values.status ?? 'online' });
    onDone(adding ? `Đã thêm ${id}.` : `Đã lưu ${id}.`);
  };

  const text = (key, label, { placeholder, ...props } = {}) => (
    <FormRow label={label} required={editing && key in TEXT} error={errors[key]}>
      {(link) => <input {...link} {...props} name={key} value={v[key]} readOnly={!editing} maxLength={TEXT[key] ?? 8} placeholder={editing ? placeholder : undefined} autoComplete="off" spellCheck={false} onChange={(e) => change({ [key]: e.target.value })} />}
    </FormRow>
  );
  const select = (key, label, options, props) => (
    <SelectRow required {...{ label, options, editing }} value={v[key]} error={errors[key]} onChange={(value) => change({ [key]: value })} {...props} />
  );
  const title = adding ? 'Thêm thiết bị' : device?.id;

  return (
    <DevicePage noun="Face Terminal" {...{ title, device, adding, editing, onBack }} onEdit={() => setDraft(valuesOf(device))}>
      <form ref={form} noValidate onSubmit={submit} className="flex flex-col gap-5 px-5 py-5">
        <div className={GRID}>
          {select('centerId', 'Cơ sở', db.centers.map((c) => [c.id, c.name]), { onChange: (centerId) => change({ centerId, areaId: '' }) })}
          {select('areaId', 'Khu vực', db.areas.filter((a) => a.centerId === v.centerId).map((a) => [a.id, a.name]), { disabled: !v.centerId, placeholder: v.centerId ? 'Lựa chọn' : 'Chọn cơ sở trước' })}
          {text('name', 'Tên thiết bị', { placeholder: 'Face Terminal lối vào' })}
          {select('use', 'Chức năng thiết bị', Object.entries(FACE_USES))}
          {text('imei', 'Số IMEI', { placeholder: '15 chữ số', inputMode: 'numeric' })}
          {text('mac', 'Địa chỉ MAC', { placeholder: '02:1A:2B:3C:4D:5E' })}
          {text('host', 'Địa chỉ máy chủ', { placeholder: 'http://10.0.10.5:8080' })}
          {text('note', 'Mô tả', { placeholder: 'Vị trí lắp, ghi chú' })}
        </div>
        <h3 className="border-t border-line pt-4 text-sm font-bold text-slate-900 dark:text-ioc-text">Cấu hình nhận diện</h3>
        <div className={GRID}>
          {text('threshold', 'Ngưỡng điểm nhận diện', { placeholder: '0.8', inputMode: 'decimal' })}
          {text('distance', 'Khoảng cách nhận diện (cm)', { placeholder: '80', inputMode: 'numeric' })}
          {text('interval', 'Thời gian giữa 2 lần nhận diện (mili giây)', { placeholder: '2000', inputMode: 'numeric' })}
          {select('startTimer', 'Bật/Tắt thời gian khởi động', Object.entries(ON_OFF))}
          {select('screensaver', 'Chế độ bảo vệ màn hình', Object.entries(ON_OFF))}
          <LogoRow logo={v.logo} editing={editing} error={logoError} onError={setLogoError} onChange={(logo) => { setLogoError(''); change({ logo }); }} />
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-3">
          {SWITCHES.map(([key, label]) => <SwitchField key={key} compact label={label} checked={v[key]} disabled={!editing} onChange={(on) => change({ [key]: on })} />)}
        </div>
        {editing && <FormButton adding={adding} dim={incomplete} />}
      </form>
    </DevicePage>
  );
}
