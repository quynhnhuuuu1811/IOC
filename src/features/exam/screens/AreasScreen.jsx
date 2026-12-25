import { useMemo, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Building2, Camera, FileUp, Landmark, Lock, MapPin, Pencil, Plus, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { OrgTree } from '../components/OrgTree';
import { PER_PAGE, Pager } from '../components/Pager';
import { Dialog, Note, SelectField, SwitchField, TextField } from '../components/Dialog';
import { ACTION_CELL, ACTION_HEAD, Action, CAMERA_TONE, DetailHeader, ExportButton, ICON_TONE, IconButton, KIND_ICON, KIND_TONE, LIST_PANEL, ListHeader, NameLink, Pill, SPLIT, SPLIT_SIDE, Segments, TABLE, TABLE_BODY, TABLE_HEAD, TABLE_ROW } from '../components/parts';
import { CheckBox } from '../components/inputs';
import { notify } from '../components/Toast';
import { useErrors } from '../components/useErrors';
import { AREA_KINDS, CAMERA_STATUS, CAMERA_USES, FACE_USES, STAGES, STAGE_ORDER, VEHICLES, stageOf } from '../data/mockData';
import { areaLock, areaErrors, assignCameras, centerLock, deleteArea, deleteCenter, logExport, runningExams, saveArea, saveCenter, useExamData } from '../data/examStore';
import { LIMIT, needText, sameText, tidyText } from '../data/rules';
import { exportAreas } from '../data/areaSheet';
import ImportAreas from './ImportAreas';

const ROOT = 'root';
const ACTIVE = { label: 'Đang hoạt động', tone: 'success' };
const STOPPED = { label: 'Ngừng hoạt động', tone: 'neutral' };
const statusOf = (x) => ({ status: x.active ? 'active' : 'stopped', badge: x.active ? ACTIVE : STOPPED });
const vehicleText = (list) => list.map((v) => VEHICLES[v].name).join(' và ');
const byStage = (a, b) => STAGE_ORDER.indexOf(a.stage) - STAGE_ORDER.indexOf(b.stage) || a.name.localeCompare(b.name, 'vi');

const VEHICLE_SETS = [['oto'], ['moto'], ['oto', 'moto']].map((ids) => [ids.join(), vehicleText(ids)]);
const ActiveSwitch = ({ v, set }) => <SwitchField label={v.active ? ACTIVE.label : STOPPED.label} checked={v.active} onChange={(active) => set({ ...v, active })} />;

function CenterForm({ center, onClose, onSaved }) {
  const { centers, areas, exams } = useExamData();
  const [v, set] = useState({ name: center?.name ?? `Cơ sở ${centers.length + 1}`, vehicles: center?.vehicles ?? ['oto'], active: center?.active ?? true });
  const { errors, incomplete, clear, check } = useErrors([v.name]);
  const edit = (values) => { clear(...Object.keys(values)); set({ ...v, ...values }); };
  const submit = () => {
    const name = tidyText(v.name);
    const removed = (center?.vehicles ?? []).filter((k) => !v.vehicles.includes(k));
    const inUse = removed.some((k) => areas.some((a) => a.centerId === center.id && a.vehicle === k) || exams.some((x) => x.centerId === center.id && x.vehicles.includes(k)));
    const ok = check({
      name: needText(name, LIMIT.name, 'Tên cơ sở', 'Vui lòng nhập tên cơ sở.') || (centers.some((c) => c.id !== center?.id && sameText(c.name, name)) && 'Tên cơ sở này đã có.'),
      vehicles: inUse && 'Loại xe vừa bỏ đang có khu vực hoặc kỳ thi tại cơ sở này.',
    });
    if (ok) onSaved(saveCenter(center?.id, { ...v, name }));
  };
  return (
    <Dialog icon={Building2} title={center ? 'Sửa cơ sở' : 'Thêm cơ sở'} onClose={onClose} onSubmit={submit} submitLabel={center ? 'Lưu thay đổi' : 'Thêm cơ sở'} incomplete={incomplete}>
      <TextField label="Tên cơ sở" required error={errors.name} value={v.name} onChange={(e) => edit({ name: e.target.value })} maxLength={LIMIT.name[1]} />
      <SelectField label="Loại xe sát hạch" required error={errors.vehicles} value={v.vehicles.join()} onChange={(value) => edit({ vehicles: value.split(',') })} options={VEHICLE_SETS} />
      <ActiveSwitch v={v} set={set} />
    </Dialog>
  );
}

const KIND_EXAMPLE = { phong: 'Phòng lý thuyết 02', san: 'Sân thi 02', xe: 'Xe sát hạch 03' };

function AreaForm({ area, centerId, onClose, onSaved }) {
  const db = useExamData();
  const locked = Boolean(area && areaLock(db, area.id));
  const [v, set] = useState({ centerId: area?.centerId ?? centerId ?? db.centers[0].id, name: area?.name ?? '', kind: area?.kind ?? 'phong', vehicle: area?.vehicle ?? '', capacity: area?.capacity ?? 20, active: area?.active ?? true });
  const { errors, incomplete, clear, check } = useErrors([v.name, v.capacity]);
  const edit = (values) => { clear(...Object.keys(values), ...(values.centerId ? ['name', 'vehicle'] : [])); set({ ...v, ...values }); };
  const center = db.centers.find((c) => c.id === v.centerId);
  const kinds = Object.keys(AREA_KINDS).filter((k) => k !== 'xe' || center.vehicles.includes('oto'));
  const kind = kinds.includes(v.kind) ? v.kind : kinds[0];
  const vehicle = kind === 'phong' ? null : kind === 'xe' ? 'oto' : center.vehicles.includes(v.vehicle) ? v.vehicle : center.vehicles[0];
  const stagesAt = (k) => [...new Set((k === 'san' ? center.vehicles : [null]).map((x) => STAGES[stageOf(k, x)].name.toLowerCase()))].join(' hoặc ');
  const twoYards = kind === 'san' && center.vehicles.length > 1;
  const submit = () => {
    const values = { centerId: center.id, name: tidyText(v.name), kind, stage: stageOf(kind, vehicle), vehicle, capacity: Number(v.capacity), active: v.active };
    if (check(areaErrors(db, values, area?.id))) onSaved(saveArea(area?.id, values));
  };
  return (
    <Dialog icon={MapPin} title={area ? 'Sửa khu vực' : 'Thêm khu vực'} description={area && `Thuộc ${center.name}`} onClose={onClose} onSubmit={submit} submitLabel={area ? 'Lưu thay đổi' : 'Thêm khu vực'} incomplete={incomplete}>
      {!area && <SelectField label="Cơ sở" required error={errors.centerId} value={v.centerId} onChange={(value) => edit({ centerId: value })} options={db.centers.map((c) => [c.id, c.name])} />}
      <div className={clsx('grid gap-x-5 gap-y-4', twoYards && 'sm:grid-cols-2')}>
        <SelectField label="Loại khu vực" required disabled={locked} value={kind} onChange={(value) => edit({ kind: value })} hint={locked && 'Khu vực đã được xếp lượt thi nên không đổi được loại.'}
          options={kinds.map((k) => [k, `${AREA_KINDS[k]} (thi ${stagesAt(k)})`])} />
        {twoYards && (
          <SelectField label="Sân dành cho" required error={errors.vehicle} disabled={locked} value={vehicle} onChange={(value) => edit({ vehicle: value })}
            options={center.vehicles.map((k) => [k, `${VEHICLES[k].name} (thi ${STAGES[stageOf('san', k)].name.toLowerCase()})`])} />
        )}
      </div>
      <div className="grid gap-x-5 gap-y-4 sm:grid-cols-[2fr_1fr]">
        <TextField label="Tên khu vực" required error={errors.name} value={v.name} onChange={(e) => edit({ name: e.target.value })} maxLength={LIMIT.name[1]} placeholder={`Ví dụ: ${KIND_EXAMPLE[kind]}`} />
        <TextField label="Sức chứa (thí sinh)" required error={errors.capacity} inputMode="numeric" maxLength={4} autoComplete="off" value={v.capacity} onChange={(e) => edit({ capacity: e.target.value.replace(/\D/g, '') })} />
      </div>
      <ActiveSwitch v={v} set={set} />
    </Dialog>
  );
}

function CameraForm({ area, onClose, onSaved }) {
  const { cameras, areas } = useExamData();
  const byId = Object.fromEntries(areas.map((a) => [a.id, a]));
  const list = cameras.filter((c) => !c.areaId || byId[c.areaId].centerId === area.centerId);
  const [ids, set] = useState(() => cameras.filter((c) => c.areaId === area.id).map((c) => c.id));
  return (
    <Dialog icon={Camera} title="Gán camera" description={`Chọn camera cho ${area.name}`} onClose={onClose} onSubmit={() => { assignCameras(area, ids); onSaved(); }} submitLabel="Lưu camera">
      <Note>Camera đang ở khu vực khác sẽ được chuyển sang đây.</Note>
      <ul className="divide-y divide-line rounded-xl border border-line">
        {list.map((c) => (
          <li key={c.id}>
            <label className={clsx('flex cursor-pointer items-center gap-4 px-4 py-3.5', ids.includes(c.id) ? 'bg-brand/5' : 'hover:bg-bg-muted')}>
              <CheckBox checked={ids.includes(c.id)} onChange={() => set(ids.includes(c.id) ? ids.filter((x) => x !== c.id) : [...ids, c.id])} />
              <span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{c.id}, {c.name.toLowerCase()}</span><span className="block text-xs font-medium text-ink-soft">{!c.areaId ? 'Chưa gán' : c.areaId === area.id ? 'Đang ở khu vực này' : `Đang ở ${byId[c.areaId].name}`}</span></span>
              <Pill tone={CAMERA_TONE[c.status]}>{CAMERA_STATUS[c.status]}</Pill>
            </label>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

export function ConfirmDelete({ title, text, label, onClose, onConfirm }) {
  return (
    <Dialog icon={Trash2} tone="danger" size="md" title={title} description="Không hoàn tác được thao tác này." onClose={onClose} onSubmit={onConfirm} submitLabel={label} cancelLabel="Giữ lại">
      <p className="text-sm leading-relaxed text-ink">{text}</p>
    </Dialog>
  );
}

function DeleteBlocked({ item, reason, onClose, onStop }) {
  return (
    <Dialog icon={Lock} size="md" title={`Chưa xóa được ${item.name}`} description={reason} onClose={onClose} onSubmit={item.active ? onStop : onClose} submitLabel={item.active ? 'Ngừng hoạt động' : 'Đã hiểu'} cancelLabel="Đóng">
      <p className="text-sm leading-relaxed text-ink">{item.active ? 'Dữ liệu thi cần được giữ lại để tra cứu. Nếu không dùng nữa, bạn có thể chuyển sang Ngừng hoạt động.' : 'Dữ liệu thi cần được giữ lại để tra cứu. Mục này đã ngừng hoạt động.'}</p>
    </Dialog>
  );
}

const Info = ({ label, children }) => <div><dt className="text-xs font-bold text-slate-900 dark:text-ioc-text">{label}</dt><dd className="mt-0.5 text-sm text-ink">{children}</dd></div>;

const DEVICES = {
  camera: {
    tab: 'Camera', noun: 'camera', columns: ['Mã camera', 'Tên camera'], uses: CAMERA_USES,
    emptyArea: 'Chưa gắn camera nào. Bấm biểu tượng camera ở góc trên để gán.',
    emptyCenter: 'Chưa gắn camera nào. Chọn một phòng, sân hoặc xe trên cây để gán camera.',
  },
  face: {
    tab: 'Face terminal', noun: 'thiết bị', columns: ['Mã thiết bị', 'Tên thiết bị'], uses: FACE_USES,
    emptyArea: 'Chưa gắn Face terminal nào. Vào Quản lý thiết bị để chọn khu vực cho thiết bị.',
    emptyCenter: 'Chưa gắn Face terminal nào. Vào Quản lý thiết bị để chọn khu vực cho thiết bị.',
  },
};

function DeviceTable({ kind, devices, areaName, showArea }) {
  const [page, setPage] = useState(1);
  const { noun, columns: [idTitle, nameTitle], uses, emptyArea, emptyCenter } = DEVICES[kind];
  if (!devices.length) return <p className="border-t border-slate-200 px-4 py-6 text-sm text-slate-500 dark:border-ioc-border dark:text-ioc-muted">{showArea ? emptyCenter : emptyArea}</p>;
  const now = Math.min(page, Math.ceil(devices.length / PER_PAGE));
  const start = (now - 1) * PER_PAGE;
  const columns = [['STT', 'w-[8%]'], [idTitle, 'w-[15%]'], ...(showArea ? [['Khu vực', 'w-[20%]']] : []), [nameTitle, 'w-[19%]'], ['Chức năng', 'w-[21%]'], ['Trạng thái', 'w-[17%]']];
  return (
    <>
      <div className="overflow-x-auto border-t border-slate-200 dark:border-ioc-border">
        <table className={TABLE}>
          <thead className={TABLE_HEAD}><tr>{columns.map(([title, width]) => <th key={title} scope="col" className={clsx('whitespace-nowrap', width)}>{title}</th>)}</tr></thead>
          <tbody className={TABLE_BODY}>
            {devices.slice(start, start + PER_PAGE).map((d, i) => (
              <tr key={d.id} className={TABLE_ROW}>
                <td className="tabular-nums text-slate-500 dark:text-ioc-muted">{start + i + 1}</td>
                <td className="whitespace-nowrap"><code className="inline-block rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">{d.id}</code></td>
                {showArea && <td className="font-semibold text-slate-900 dark:text-ioc-text">{areaName(d.areaId)}</td>}
                <td className="text-slate-600 dark:text-ioc-muted">{d.name}</td>
                <td className="text-slate-600 dark:text-ioc-muted">{uses[d.use]}</td>
                <td><Pill tone={CAMERA_TONE[d.status]}>{CAMERA_STATUS[d.status]}</Pill></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pager noun={noun} page={now} total={devices.length} onChange={setPage} />
    </>
  );
}

function DevicePanel({ lists, ...table }) {
  const [kind, setKind] = useState('camera');
  const onKeyDown = (e) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const next = kind === 'camera' ? 'face' : 'camera';
    setKind(next);
    document.getElementById(`area-device-tab-${next}`).focus();
  };
  return (
    <div className="flex flex-1 flex-col border-t border-slate-200 dark:border-ioc-border">
      <div className="px-4 py-2.5">
        <Segments tabs="area-device" label="Thiết bị đang gắn" value={kind} options={Object.entries(DEVICES).map(([key, d]) => [key, `${d.tab} (${lists[key].length})`])} onChange={setKind} onKeyDown={onKeyDown} />
      </div>
      <div id="area-device-panel" role="tabpanel" aria-labelledby={`area-device-tab-${kind}`} className="flex min-w-0 flex-1 flex-col">
        <DeviceTable key={`${table.itemId}/${kind}`} kind={kind} devices={lists[kind]} {...table} />
      </div>
    </div>
  );
}

const narrowHide = (column) => column === 'Loại xe' && 'min-[1280px]:max-[1399px]:hidden';

function ChildTable({ title, noun, columns, rows, empty, onOpen, onEdit, onDelete }) {
  const [page, setPage] = useState(1);
  const now = Math.min(page, Math.max(1, Math.ceil(rows.length / PER_PAGE)));
  const start = (now - 1) * PER_PAGE;
  return (
    <div className="flex flex-1 flex-col border-t border-slate-200 dark:border-ioc-border">
      <h3 className="px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-ioc-muted">{title} ({rows.length})</h3>
      {!rows.length ? <p className="px-4 pb-6 pt-1 text-sm text-slate-500 dark:text-ioc-muted">{empty}</p> : (
        <div className="overflow-x-auto border-t border-slate-200 dark:border-ioc-border">
          <table className={TABLE}>
            <thead className={TABLE_HEAD}><tr>{['STT', ...columns, 'Trạng thái', 'Thao tác'].map((h) => <th key={h} scope="col" className={clsx('whitespace-nowrap', narrowHide(h), h === 'Thao tác' && ACTION_HEAD)}>{h}</th>)}</tr></thead>
            <tbody className={TABLE_BODY}>
              {rows.slice(start, start + PER_PAGE).map(({ item, icon: Icon, tone, cells }, n) => (
                <tr key={item.id} className={TABLE_ROW}>
                  <td className="tabular-nums text-slate-500 dark:text-ioc-muted">{start + n + 1}</td>
                  <td className="min-w-[8.57rem] font-semibold">
                    <NameLink onClick={() => onOpen(item.id)} className="flex items-center gap-2.5">
                      <span className={clsx('grid h-8 w-8 shrink-0 place-items-center rounded-lg', ICON_TONE[tone])}><Icon size={16} aria-hidden /></span>{item.name}
                    </NameLink>
                  </td>
                  {cells.map((text, i) => <td key={columns[i + 1]} className={clsx('whitespace-nowrap tabular-nums text-slate-600 dark:text-ioc-muted', narrowHide(columns[i + 1]))}>{text}</td>)}
                  <td><Pill tone={statusOf(item).badge.tone}>{statusOf(item).badge.label}</Pill></td>
                  <td className={ACTION_CELL}>
                    <span className="flex gap-1.5">
                      <IconButton icon={Pencil} label={`Sửa ${item.name}`} onClick={() => onEdit(item)} />
                      <IconButton icon={Trash2} label={`Xóa ${item.name}`} danger onClick={() => onDelete(item)} />
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > 0 && <div className="mt-auto"><Pager noun={noun} page={now} total={rows.length} onChange={setPage} /></div>}
    </div>
  );
}

function Detail({ db, center, area, onSelect, open }) {
  const areas = db.areas.filter((a) => (area ? a.id === area.id : !center || a.centerId === center.id));
  const ids = new Set(areas.map((a) => a.id));
  const cameras = db.cameras.filter((c) => ids.has(c.areaId));
  const terminals = db.terminals.filter((t) => ids.has(t.areaId));
  const item = area ?? center;
  const isRoot = !item;
  const type = area ? 'area' : 'center';
  const online = (list) => `${list.filter((c) => c.status === 'online').length}/${list.length}`;
  const camerasOf = (...areaIds) => online(cameras.filter((c) => areaIds.includes(c.areaId)));

  return (
    <section className="flex min-w-0 flex-col" aria-label="Chi tiết khu vực">
      <DetailHeader title={item?.name ?? 'Đơn vị quản lý'} {...(!item || item.active ? { tone: ACTIVE.tone, status: ACTIVE.label } : { tone: STOPPED.tone, status: STOPPED.label })} sub={area && center.name}>
        {item && (
          <>
            {area && <IconButton icon={Camera} label={`Gán camera cho ${item.name}`} onClick={() => open({ type: 'camera', item })} />}
            <IconButton icon={Pencil} label={`Sửa ${item.name}`} onClick={() => open({ type, item })} />
            <IconButton icon={Trash2} label={`Xóa ${item.name}`} danger onClick={() => open({ type: 'delete', item })} />
          </>
        )}
      </DetailHeader>

      <dl className="grid grid-cols-2 gap-x-5 gap-y-3 px-4 py-3 lg:grid-cols-4">
        {area ? (
          <>
            <Info label="Loại khu vực">{AREA_KINDS[area.kind]}</Info>
            <Info label="Phần thi">{STAGES[area.stage].name}</Info>
            <Info label="Loại xe">{area.vehicle ? VEHICLES[area.vehicle].name : vehicleText(center.vehicles)}</Info>
            <Info label="Sức chứa">{area.capacity} thí sinh</Info>
          </>
        ) : (
          <>
            {isRoot && <Info label="Cơ sở">{db.centers.length}</Info>}
            {center && <Info label="Loại xe">{vehicleText(center.vehicles)}</Info>}
            <Info label="Phòng, sân, xe">{areas.length}</Info>
            <Info label="Camera trực tuyến">{online(cameras)}</Info>
            <Info label="Kỳ thi đang diễn ra">{runningExams(db).filter((e) => !center || e.centerId === center.id).length}</Info>
          </>
        )}
      </dl>

      {isRoot && (
        <ChildTable title="Danh sách cơ sở" noun="cơ sở" columns={['Tên cơ sở', 'Loại xe', 'Phòng, sân, xe', 'Camera trực tuyến']} empty="Chưa có cơ sở nào. Bấm Thêm cơ sở để bắt đầu."
          rows={db.centers.map((c) => { const inside = db.areas.filter((a) => a.centerId === c.id).map((a) => a.id); return { item: c, icon: Building2, tone: 'sky', cells: [vehicleText(c.vehicles), inside.length, camerasOf(...inside)] }; })}
          onOpen={onSelect} onEdit={(c) => open({ type: 'center', item: c })} onDelete={(c) => open({ type: 'delete', item: c })} />
      )}
      {item && (
        <DevicePanel itemId={item.id} lists={{ camera: cameras, face: terminals }} showArea={!area} areaName={(id) => areas.find((a) => a.id === id).name} />
      )}
    </section>
  );
}

export default function AreasScreen({ page }) {
  const db = useExamData();
  const { state } = useLocation();
  const [selected, setSelected] = useState(state?.focus?.areaId ?? 'CS1');
  const [status, setStatus] = useState('');
  const [dialog, setDialog] = useState(null);

  const nodes = useMemo(() => [{
    id: ROOT, label: 'Đơn vị quản lý', sub: `${db.centers.length} cơ sở`, icon: Landmark, tone: 'root', status: 'active', badge: ACTIVE,
    children: db.centers.map((c) => ({
      id: c.id, label: c.name, sub: vehicleText(c.vehicles), icon: Building2, tone: 'sky', ...statusOf(c),
      children: db.areas.filter((a) => a.centerId === c.id).sort(byStage).map((a) => ({ id: a.id, label: a.name, icon: KIND_ICON[a.kind], tone: KIND_TONE[a.kind], ...statusOf(a) })),
    })),
  }], [db.centers, db.areas]);

  const area = db.areas.find((a) => a.id === selected);
  const center = db.centers.find((c) => c.id === (area?.centerId ?? selected));
    const close = () => setDialog(null);
  const done = (text) => { close(); notify(text); };

  const item = dialog?.item;
  const itemIsArea = Boolean(item?.centerId);
  const lock = dialog?.type === 'delete' && (itemIsArea ? areaLock(db, item.id) : centerLock(db, item.id));
  const saved = (id) => {
    if (!item) setSelected(id);
    const name = (dialog.type === 'area' ? 'khu vực' : 'cơ sở');
    done(item ? `Đã lưu thay đổi của ${name}.` : `Đã thêm ${name} mới.`);
  };
  const remove = () => {
    if (item.id === selected || item.id === area?.centerId) setSelected(item.centerId ?? ROOT);
    (itemIsArea ? deleteArea : deleteCenter)(item);
    done(`Đã xóa ${item.name}.`);
  };
  const stop = () => {
    const { id, ...values } = item;
    (itemIsArea ? saveArea : saveCenter)(id, { ...values, active: false });
    done(`${item.name} đã chuyển sang Ngừng hoạt động.`);
  };
  const download = () => {
    const count = exportAreas(db);
    logExport({ name: 'Danh sách khu vực' }, count, 'khu vực');
    notify(`Đã xuất ${count} khu vực ra Excel.`);
  };
  const noCenter = db.centers.length ? null : 'Thêm cơ sở trước.';

  return (
    <>
      <div className={LIST_PANEL}>
        <ListHeader icon={MapPin} title={`Danh sách khu vực (${db.areas.length})`}>
          <Action icon={FileUp} iconClassName="text-slate-500 dark:text-ioc-muted" reason={noCenter} onClick={() => setDialog({ type: 'import' })}>Import Excel</Action>
          <ExportButton empty={db.areas.length ? null : 'Chưa có khu vực để xuất.'} onClick={download} />
          <Action icon={Building2} onClick={() => setDialog({ type: 'center' })}>Thêm cơ sở</Action>
          <Action icon={Plus} tone="primary" reason={noCenter} onClick={() => setDialog({ type: 'area' })}>Thêm khu vực</Action>
        </ListHeader>
        <div className={SPLIT}>
          <OrgTree className={SPLIT_SIDE} title="Cây sơ đồ khu vực" nodes={nodes} selected={selected} onSelect={setSelected} searchPlaceholder="Tìm khu vực"
            status={status} onStatus={setStatus} statusOptions={[['active', ACTIVE.label], ['stopped', STOPPED.label]]} initialOpen={[ROOT, center?.id]} noun="cơ sở" underRoot />
          <Detail db={db} center={center} area={area} onSelect={setSelected} open={setDialog} />
        </div>
      </div>
      {dialog?.type === 'import' && <ImportAreas onClose={close} onDone={(count) => { setSelected(ROOT); done(`Đã thêm ${count} khu vực từ Excel.`); }} />}
      {dialog?.type === 'camera' && <CameraForm area={item} onClose={close} onSaved={() => done(`Đã lưu camera của ${item.name}.`)} />}
      {dialog?.type === 'center' && <CenterForm center={item} onClose={close} onSaved={saved} />}
      {dialog?.type === 'area' && <AreaForm area={item} centerId={center?.id} onClose={close} onSaved={saved} />}
      {dialog?.type === 'delete' && lock && <DeleteBlocked item={item} reason={lock} onClose={close} onStop={stop} />}
      {dialog?.type === 'delete' && !lock && <ConfirmDelete title={`Xóa ${item.name}?`} onClose={close} onConfirm={remove} label={itemIsArea ? 'Xóa khu vực' : 'Xóa cơ sở'} text={`${itemIsArea ? '' : 'Các khu vực bên trong cũng bị xóa. '}Camera đang gắn sẽ chuyển về chưa gán.`} />}
    </>
  );
}
