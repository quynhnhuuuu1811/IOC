import { useId, useRef, useState } from 'react';
import { ArrowLeft, Ban, Pencil, Save } from 'lucide-react';
import clsx from 'clsx';
import { PageHeader } from '@/components/ui/PageHeader';
import { EmptyState } from '@/components/ui/EmptyState';
import { SwitchField } from '../components/Dialog';
import { Action, CAMERA_TONE, FOCUS, FieldError, INVALID, PANEL, Pill, REQUIRED, SubmitButton, focusInvalid } from '../components/parts';
import { Select } from '../components/Select';
import { useErrors } from '../components/useErrors';
import { CAMERA_STATUS, CAMERA_TYPES, CAMERA_USES } from '../data/mockData';
import { cameraErrors, hideLogin, saveCamera, useExamData } from '../data/examStore';

const CONTROL = 'input !h-11 !px-3.5 !text-[14px] read-only:bg-bg-muted disabled:cursor-not-allowed disabled:bg-bg-muted disabled:text-ink-soft';
const EMPTY = { centerId: '', areaId: '', use: '', id: '', name: '', type: '', stream: '', url: '', serverId: '', license: '' };
const TEXT = { id: 30, name: 60, stream: 300, url: 300, license: 60 }; // các ô gõ tay và độ dài tối đa

/** Nhãn bên trái, ô bên phải, lỗi nằm ngay dưới ô. children nhận các thuộc tính nối ô với nhãn và lỗi. */
function Row({ label, error, hint, required, children }) {
  const id = useId();
  const note = error || hint;
  return (
    <div className="grid items-start gap-x-6 gap-y-1.5 md:grid-cols-[180px_minmax(0,1fr)]">
      <label htmlFor={id} className={clsx('text-[14px] text-ink md:pt-3', required && REQUIRED)}>{label}</label>
      <div className="min-w-0">
        {children({ id, 'aria-invalid': Boolean(error) || undefined, 'aria-describedby': note ? `${id}-note` : undefined, className: clsx(CONTROL, error && INVALID) })}
        {error ? <FieldError id={`${id}-note`}>{error}</FieldError> : hint && <p id={`${id}-note`} className="mt-1.5 text-[13px] text-ink-soft">{hint}</p>}
      </div>
    </div>
  );
}

/** Màn thêm mới, xem và sửa một camera. camera bỏ trống là thêm mới. onDone(thông báo) được gọi sau khi lưu. */
export default function CameraDetail({ camera, adding, startEditing, onBack, onDone }) {
  const db = useExamData();
  const form = useRef(null);
  const valuesOf = (c) => (c ? { ...EMPTY, ...c, areaId: c.areaId ?? '', centerId: db.areas.find((a) => a.id === c.areaId)?.centerId ?? '' } : EMPTY);
  const [draft, setDraft] = useState(() => (adding || startEditing ? valuesOf(camera) : null)); // null = đang xem
  const v = draft ?? valuesOf(camera);
  const { errors, incomplete, clear, check } = useErrors(Object.keys(EMPTY).map((key) => v[key]));
  const back = <button type="button" onClick={onBack} className={clsx(FOCUS, 'mb-3 inline-flex items-center gap-2 rounded text-[14px] font-medium text-brand-primary hover:underline dark:text-ioc-accent')}><ArrowLeft size={17} aria-hidden />Quản lý thiết bị camera</button>;
  if (!camera && !adding) return <>{back}<section className={PANEL}><EmptyState title="Không tìm thấy camera" description="Camera này đã bị xóa hoặc không còn trên hệ thống." /></section></>;

  const editing = Boolean(draft);
  const change = (values) => { clear(...Object.keys(values)); setDraft({ ...v, ...values }); };
  const pickCenter = (centerId) => change({ centerId, areaId: '', serverId: db.servers.find((s) => s.centerId === centerId)?.id ?? v.serverId });
  const cancel = () => { if (adding) onBack(); else { setDraft(null); clear(...Object.keys(errors)); } };
  const submit = (e) => {
    e.preventDefault();
    const { centerId, ...rest } = { ...v, ...Object.fromEntries(Object.keys(TEXT).map((key) => [key, v[key].replace(/\s+/g, ' ').trim()])), id: v.id.trim().toUpperCase() };
    if (!check(cameraErrors(db, { ...rest, centerId }, camera?.id))) { focusInvalid(form.current); return; }
    // Khi nối thật, hệ thống tự kiểm tra kết nối; tạm coi như camera mới là kết nối được
    saveCamera(camera?.id, { ...rest, status: rest.status ?? 'online' });
    onDone(adding ? `Đã thêm ${rest.id}.` : `Đã lưu ${rest.id}.`);
  };

  const text = (key, label, props) => (
    <Row label={label} required={editing} error={errors[key]} hint={editing ? props?.hint : undefined}>
      {(link) => <input {...link} value={editing ? v[key] : hideLogin(v[key])} readOnly={!editing || props?.locked} maxLength={TEXT[key]} placeholder={editing ? props?.placeholder : undefined} autoComplete="off" spellCheck={false} onChange={(e) => change({ [key]: e.target.value })} />}
    </Row>
  );
  const select = (key, label, options, { onPick = (value) => change({ [key]: value }), placeholder = 'Lựa chọn', disabled } = {}) => (
    <Row label={label} required={editing} error={errors[key]}>
      {(link) => (editing
        ? <Select {...link} {...{ options, placeholder, disabled }} value={v[key]} onChange={onPick} className={clsx(link.className, !disabled && '!bg-bg-card', !v[key] && 'text-ink-soft')} />
        : <input {...link} readOnly value={options.find(([value]) => value === v[key])?.[1] ?? 'Chưa có'} />)}
    </Row>
  );

  return (
    <>
      {back}
      <PageHeader title={adding ? 'Thêm mới camera' : camera.id} actions={!editing && <Action icon={Pencil} tone="primary" onClick={() => setDraft(valuesOf(camera))}>Chỉnh sửa</Action>} />
      <section className={PANEL} aria-label="Thông tin camera">
        <header className="flex min-h-[60px] flex-wrap items-center justify-between gap-3 border-b border-line px-6 py-3">
          <h2 className="text-[16px] font-semibold text-ink">Thông tin camera</h2>
          {camera && <Pill tone={CAMERA_TONE[camera.status]}>{CAMERA_STATUS[camera.status]}</Pill>}
        </header>
        <form ref={form} noValidate onSubmit={submit} className="mx-auto flex max-w-[960px] flex-col gap-4 px-6 py-7">
          {select('centerId', 'Cơ sở', db.centers.map((c) => [c.id, c.name]), { onPick: pickCenter })}
          {select('areaId', 'Khu vực', db.areas.filter((a) => a.centerId === v.centerId).map((a) => [a.id, a.name]), { disabled: !v.centerId, placeholder: v.centerId ? 'Lựa chọn' : 'Chọn cơ sở trước' })}
          {select('use', 'Chức năng', Object.entries(CAMERA_USES))}
          {text('id', 'Mã camera', { placeholder: 'CAM-21', locked: Boolean(camera), hint: camera && 'Mã camera không đổi được' })}
          {text('name', 'Tên camera', { placeholder: 'Cửa vào phòng lý thuyết 01' })}
          {select('type', 'Loại camera', Object.entries(CAMERA_TYPES))}
          {text('stream', 'Đường dẫn link', { placeholder: 'rtsp://10.0.10.31:554/stream1', hint: 'Luồng hình để hệ thống lấy ảnh nhận diện' })}
          {text('url', 'URL', { placeholder: 'http://10.0.10.31', hint: 'Địa chỉ mở trang của camera trên trình duyệt' })}
          {select('serverId', 'Server', db.servers.map((s) => [s.id, s.name]))}
          {text('license', 'Giấy phép sản phẩm', { placeholder: 'GSSH-2026-0021' })}
          {editing && camera && <SwitchField label="Đang bảo trì" note="Tạm ngừng nhận diện ở camera này" checked={v.status === 'bao_tri'} onChange={(on) => change({ status: on ? 'bao_tri' : camera.status === 'bao_tri' ? 'online' : camera.status })} />}
          {editing && (
            <div className="mt-3 flex flex-wrap justify-center gap-3">
              <SubmitButton icon={Save} dim={incomplete}>Lưu</SubmitButton>
              <button type="button" onClick={cancel} className={clsx(FOCUS, 'inline-flex h-11 min-w-[132px] items-center justify-center gap-2 rounded-lg border border-line-strong bg-bg-card px-5 text-[14px] font-medium text-ink transition-colors hover:bg-bg-muted')}><Ban size={17} aria-hidden />{adding ? 'Quay lại' : 'Hủy'}</button>
            </div>
          )}
        </form>
      </section>
    </>
  );
}
