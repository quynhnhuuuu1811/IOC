import { useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import clsx from 'clsx';
import { DevicePage, FormButton, FormRow, SelectRow } from '../components/DeviceForm';
import { FOCUS, focusInvalid } from '../components/parts';
import { codeFromName } from '@/features/system/lib';
import { notifyError } from '../components/Toast';
import { useErrors } from '../components/useErrors';
import { CAMERA_TYPES, CAMERA_USES } from '../data/mockData';
import { cameraErrors, hideLogin, saveCamera, useExamData } from '../data/examStore';

const EMPTY = { centerId: '', areaId: '', use: '', id: '', name: '', type: '', stream: '', url: '', serverId: '', license: '' };
const TEXT = { id: 30, name: 60, stream: 300, url: 300, license: 60 }; // các ô gõ tay và độ dài tối đa

/** Mã tạo từ tên, thêm số ở cuối nếu mã đó đã có: "Cửa vào" → CUA-VAO, rồi CUA-VAO-2 */
function freeCode(name, taken) {
  const base = codeFromName(name, TEXT.id);
  let code = base;
  for (let n = 2; code && taken.has(code); n += 1) code = `${codeFromName(name, TEXT.id - `-${n}`.length)}-${n}`;
  return code;
}

/** Màn thêm mới, xem và sửa một camera. device bỏ trống là thêm mới. onDone(thông báo) được gọi sau khi lưu. */
export default function CameraDetail({ device: camera, adding, startEditing, onBack, onDone }) {
  const db = useExamData();
  const form = useRef(null);
  const valuesOf = (c) => (c ? { ...EMPTY, ...c, areaId: c.areaId ?? '', centerId: db.areas.find((a) => a.id === c.areaId)?.centerId ?? '' } : EMPTY);
  const [draft, setDraft] = useState(() => (adding || startEditing ? valuesOf(camera) : null)); // null = đang xem
  const v = draft ?? valuesOf(camera);
  const { errors, incomplete, clear, check } = useErrors(Object.keys(EMPTY).map((key) => v[key]));
  const editing = Boolean(draft);
  const change = (values) => { clear(...Object.keys(values)); setDraft({ ...v, ...values }); };
  const pickCenter = (centerId) => change({ centerId, areaId: '', serverId: db.servers.find((s) => s.centerId === centerId)?.id ?? v.serverId });
  const submit = (e) => {
    e.preventDefault();
    const { centerId, ...rest } = { ...v, ...Object.fromEntries(Object.keys(TEXT).map((key) => [key, v[key].replace(/\s+/g, ' ').trim()])), id: v.id.trim().toUpperCase() };
    if (!check(cameraErrors(db, { ...rest, centerId }, camera?.id))) { focusInvalid(form.current); return; }
    // Khi nối thật, hệ thống tự kiểm tra kết nối; tạm coi như camera mới là kết nối được
    saveCamera(camera?.id, { ...rest, status: rest.status ?? 'online' });
    onDone(adding ? `Đã thêm ${rest.id}.` : `Đã lưu ${rest.id}.`);
  };

  const generateId = () => {
    const id = freeCode(v.name, new Set(db.cameras.map((c) => c.id)));
    if (id.length >= 2) change({ id });
    else { notifyError('Nhập tên camera trước rồi bấm tạo mã.'); form.current.querySelector('[name="name"]').focus(); }
  };

  const text = (key, label, props) => (
    <FormRow label={label} required={editing} error={errors[key]}>
      {(link) => {
        const input = <input {...link} name={key} className={clsx(link.className, props?.onGenerate && '!pr-10')} value={editing ? v[key] : hideLogin(v[key])} readOnly={!editing || props?.locked} title={editing && props?.locked ? 'Mã camera không đổi được' : undefined} maxLength={TEXT[key]} placeholder={editing ? props?.placeholder : undefined} autoComplete="off" spellCheck={false} onChange={(e) => change({ [key]: e.target.value })} />;
        if (!props?.onGenerate) return input;
        return (
          <div className="relative">
            {input}
            <button type="button" title="Tạo mã từ tên" aria-label="Tạo mã từ tên" onClick={props.onGenerate} className={clsx(FOCUS, 'absolute right-1 top-1/2 grid h-7 w-7 -translate-y-1/2 cursor-pointer place-items-center rounded-md text-[#0284c7] transition-colors hover:bg-sky-50 dark:text-ioc-accent dark:hover:bg-sky-950/60')}><Sparkles size={15} aria-hidden /></button>
          </div>
        );
      }}
    </FormRow>
  );
  const select = (key, label, options, props) => (
    <SelectRow required {...{ label, options, editing }} value={v[key]} error={errors[key]} onChange={(value) => change({ [key]: value })} {...props} />
  );

  return (
    <DevicePage noun="camera" title={adding ? 'Thêm thiết bị' : camera?.id} device={camera} {...{ adding, editing, onBack }} onEdit={() => setDraft(valuesOf(camera))}>
      <form ref={form} noValidate onSubmit={submit} className="mx-auto flex max-w-[60rem] flex-col gap-3.5 px-5 py-5">
        {select('centerId', 'Cơ sở', db.centers.map((c) => [c.id, c.name]), { onChange: pickCenter })}
        {select('areaId', 'Khu vực', db.areas.filter((a) => a.centerId === v.centerId).map((a) => [a.id, a.name]), { disabled: !v.centerId, placeholder: v.centerId ? 'Lựa chọn' : 'Chọn cơ sở trước' })}
        {select('use', 'Chức năng', Object.entries(CAMERA_USES))}
        {text('name', 'Tên camera', { placeholder: 'Cửa vào phòng lý thuyết 01' })}
        {text('id', 'Mã camera', { placeholder: 'CAM-21', locked: Boolean(camera), onGenerate: camera ? undefined : generateId })}
        {select('type', 'Loại camera', Object.entries(CAMERA_TYPES))}
        {text('stream', 'Đường dẫn link', { placeholder: 'rtsp://10.0.10.31:554/stream1' })}
        {text('url', 'URL', { placeholder: 'http://10.0.10.31' })}
        {select('serverId', 'Server', db.servers.map((s) => [s.id, s.name]))}
        {text('license', 'Giấy phép sản phẩm', { placeholder: 'GSSH-2026-0021' })}
        {editing && <FormButton adding={adding} dim={incomplete} />}
      </form>
    </DevicePage>
  );
}
