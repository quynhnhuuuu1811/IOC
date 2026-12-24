import { useRef, useState } from 'react';
import { ImageUp, X } from 'lucide-react';
import clsx from 'clsx';
import { DeviceBody, DevicePage, FORM_GRID, SelectRow } from '../components/DeviceForm';
import { Field, SwitchField } from '../components/Dialog';
import { IconButton, focusInvalid } from '../components/parts';
import { FileBox, TextInput } from '../components/inputs';
import { useErrors } from '../components/useErrors';
import { FACE_USES, ON_OFF, TERMINAL_DEFAULTS } from '../data/mockData';
import { macOf, saveTerminal, terminalErrors, useExamData } from '../data/examStore';
import { MAX_REVIEW_FILE, readPhoto } from '../data/photos';

const TEXT = { name: 100, note: 500, imei: 15, mac: 17, host: 200 }; // các ô gõ tay và độ dài tối đa
const NUMBERS = ['threshold', 'distance', 'interval']; // bỏ trống thì dùng giá trị mặc định
const SWITCHES = [['antiSpoof', 'Kiểm tra giả mạo'], ['autoStart', 'Tự động bật chương trình'], ['light', 'Sử dụng đèn']];
const EMPTY = { centerId: '', areaId: '', use: 'nhan_dien', name: '', note: '', imei: '', mac: '', host: '', ...TERMINAL_DEFAULTS };
const REQUIRED_KEYS = ['centerId', 'areaId', 'use', ...Object.keys(TEXT), 'startTimer', 'screensaver'];

/** Ô chọn logo hiện trên màn hình thiết bị. logo: { name, url } hoặc null */
function LogoRow({ logo, editing, error, onChange, onError }) {
  const pick = async ([file]) => {
    if (!file) return;
    if (!['image/jpeg', 'image/png'].includes(file.type)) { onError('Chỉ nhận ảnh JPG hoặc PNG.'); return; }
    if (file.size > MAX_REVIEW_FILE) { onError('Ảnh vượt quá 5 MB.'); return; }
    try { onChange({ name: file.name, url: await readPhoto(file) }); } catch (x) { onError(x.message); }
  };
  const preview = logo && <img src={logo.url} alt="Logo của thiết bị" className="h-6 w-10 shrink-0 rounded-md border border-line bg-white object-contain" />;
  return (
    <Field label="Logo" error={error}>
      {(link) => (editing ? (
        <div className="flex items-center gap-2">
          <FileBox {...link} icon={ImageUp} name={logo?.name} placeholder="Chọn ảnh (JPG, PNG ≤ 5MB)" preview={preview} accept=".jpg,.jpeg,.png" invalid={Boolean(error)} onFiles={pick} />
          {logo && <IconButton icon={X} label="Bỏ logo" danger onClick={() => onChange(null)} />}
        </div>
      ) : logo ? <span className={clsx(link.className, 'flex items-center gap-2 !bg-bg-muted')}>{preview}<span className="truncate">{logo.name}</span></span>
        : <TextInput {...link} readOnly value="Chưa có" />)}
    </Field>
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
    <Field label={label} required={editing && key in TEXT} error={errors[key]}>
      {(link) => <TextInput {...link} {...props} name={key} value={v[key]} readOnly={!editing} maxLength={TEXT[key] ?? 8} placeholder={editing ? placeholder : undefined} autoComplete="off" spellCheck={false} onChange={(e) => change({ [key]: e.target.value })} />}
    </Field>
  );
  const select = (key, label, options, props) => (
    <SelectRow required {...{ label, options, editing }} value={v[key]} error={errors[key]} onChange={(value) => change({ [key]: value })} {...props} />
  );
  const title = adding ? 'Thêm thiết bị' : device?.id;

  return (
    <DevicePage noun="Face Terminal" {...{ title, device, adding, editing, onBack }} onEdit={() => setDraft(valuesOf(device))}>
      <DeviceBody formRef={form} onSubmit={submit} dim={incomplete} {...{ adding, editing }}>
        <div className={FORM_GRID}>
          {select('centerId', 'Cơ sở', db.centers.map((c) => [c.id, c.name]), { onChange: (centerId) => change({ centerId, areaId: '' }) })}
          {select('areaId', 'Khu vực', db.areas.filter((a) => a.centerId === v.centerId).map((a) => [a.id, a.name]), { disabled: !v.centerId, placeholder: v.centerId ? undefined : 'Chọn cơ sở trước' })}
          {text('name', 'Tên thiết bị', { placeholder: 'Ví dụ: Face Terminal lối vào' })}
          {select('use', 'Chức năng thiết bị', Object.entries(FACE_USES))}
          {text('imei', 'Số IMEI', { placeholder: 'Đủ 15 chữ số', inputMode: 'numeric' })}
          {text('mac', 'Địa chỉ MAC', { placeholder: 'Ví dụ: 02:1A:2B:3C:4D:5E' })}
          {text('host', 'Địa chỉ máy chủ', { placeholder: 'Ví dụ: http://10.0.10.5:8080' })}
          {text('note', 'Mô tả', { placeholder: 'Ví dụ: Lắp cạnh cửa vào' })}
        </div>
        <h3 className="border-t border-line pt-4 text-sm font-bold text-slate-900 dark:text-ioc-text">Cấu hình nhận diện</h3>
        <div className={FORM_GRID}>
          {text('threshold', 'Ngưỡng điểm nhận diện', { placeholder: 'Ví dụ: 0.8', inputMode: 'decimal' })}
          {text('distance', 'Khoảng cách nhận diện (cm)', { placeholder: 'Ví dụ: 80', inputMode: 'numeric' })}
          {text('interval', 'Thời gian giữa 2 lần nhận diện (mili giây)', { placeholder: 'Ví dụ: 2000', inputMode: 'numeric' })}
          {select('startTimer', 'Bật/Tắt thời gian khởi động', Object.entries(ON_OFF))}
          {select('screensaver', 'Chế độ bảo vệ màn hình', Object.entries(ON_OFF))}
          <LogoRow logo={v.logo} editing={editing} error={logoError} onError={setLogoError} onChange={(logo) => { setLogoError(''); change({ logo }); }} />
        </div>
        <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,15rem),1fr))] gap-x-5 gap-y-4">
          {SWITCHES.map(([key, label]) => <SwitchField key={key} label={label} checked={v[key]} disabled={!editing} onChange={(on) => change({ [key]: on })} />)}
        </div>
      </DeviceBody>
    </DevicePage>
  );
}
