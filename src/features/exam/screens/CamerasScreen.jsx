import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Camera } from 'lucide-react';
import { DeviceList } from '../components/DeviceList';
import { DeviceTabs } from '../components/DeviceTabs';
import { SearchFilter, SelectFilter } from '../components/filters';
import { AreaFilter, CenterFilter, SearchForm } from '../components/SearchForm';
import { useSearchView } from '../components/useSearchView';
import { notify } from '../components/Toast';
import { CAMERA_STATUS, CAMERA_USES } from '../data/mockData';
import { cameraLock, deleteCamera, indexBy, logExport, useExamData } from '../data/examStore';
import { exportCameras } from '../data/cameraSheet';
import { fold } from '../data/sheetTable';
import { examPath } from '../examNavigation';
import { ConfirmDelete } from './AreasScreen';
import CameraDetail from './CameraDetail';
import ImportCameras from './ImportCameras';
import TerminalDetail from './TerminalDetail';
import TerminalList from './TerminalList';

const UNASSIGNED = 'none';
const initialView = { centerId: '', areaId: '', use: '', serverId: '', status: '', query: '', page: 1 };
const HOME = examPath('thiet-bi-camera');
const ADD = 'them-moi';

function CameraList({ page, onOpen, onAdd }) {
  const db = useExamData();
  const { state, key } = useLocation();
  // all: mở từ Dashboard, bỏ hết bộ lọc; focus: mở từ thông báo
  const form = useSearchView('cameras', initialView, (state?.all || state?.focus) && { ...initialView, ...state.focus, openedBy: key });
  const { view, draft, edit } = form;
  const [dialog, setDialog] = useState(null); // { type: 'delete' | 'import', row? }

  const all = useMemo(() => {
    const areas = indexBy(db.areas, 'id');
    const centers = indexBy(db.centers, 'id');
    const servers = indexBy(db.servers, 'id');
    return db.cameras.map((device) => {
      const area = areas[device.areaId];
      return { device, area, center: centers[area?.centerId], use: CAMERA_USES[device.use], server: servers[device.serverId]?.name };
    });
  }, [db]);
  const rows = useMemo(() => {
    const words = fold(view.query);
    return all.filter(({ device: c, area }) => (!view.centerId || area?.centerId === view.centerId)
      && (!view.areaId || (view.areaId === UNASSIGNED ? !c.areaId : c.areaId === view.areaId))
      && (!view.use || c.use === view.use) && (!view.serverId || c.serverId === view.serverId) && (!view.status || c.status === view.status)
      && (!words || fold(`${c.id} ${c.name}`).includes(words)));
  }, [all, view]);
  const close = () => setDialog(null);
  const done = (text) => { close(); notify(text); };
  const download = () => {
    exportCameras(rows);
    logExport({ name: page.label }, rows.length, 'camera');
    notify(`Đã xuất ${rows.length} camera ra Excel.`);
  };
  const { type, row } = dialog ?? {};

  return (
    <>
      <DeviceList icon={Camera} noun="camera" names={{ id: 'Mã camera', name: 'Tên camera', server: 'Server' }} rows={rows} page={view.page} onPage={form.goTo}
        lockOf={(id) => cameraLock(db, id)} onOpen={onOpen} onAdd={onAdd} onExport={download}
        onImport={() => setDialog({ type: 'import' })} onDelete={(row) => setDialog({ type: 'delete', row })}>
        <SearchForm form={form}>
          <SearchFilter label="Tên/Mã camera" value={draft.query} onChange={(query) => edit({ query })} placeholder="Tên hoặc mã" />
          <CenterFilter form={form} />
          <AreaFilter form={form} extra={draft.centerId ? [] : [[UNASSIGNED, 'Chưa gán khu vực']]} />
          <SelectFilter label="Chức năng" value={draft.use} onChange={(use) => edit({ use })} options={Object.entries(CAMERA_USES)} />
          <SelectFilter label="Server" value={draft.serverId} onChange={(serverId) => edit({ serverId })} options={db.servers.map((s) => [s.id, s.name])} />
          <SelectFilter label="Trạng thái" value={draft.status} onChange={(status) => edit({ status })} options={Object.entries(CAMERA_STATUS)} />
        </SearchForm>
      </DeviceList>

      {type === 'import' && <ImportCameras onClose={close} onDone={(count) => done(`Đã thêm ${count} camera.`)} />}
      {type === 'delete' && <ConfirmDelete title={`Xóa ${row.device.id}?`} label="Xóa camera" text={row.area ? `Camera sẽ bị gỡ khỏi ${row.area.name}, ${row.center.name}.` : 'Camera này chưa gán vào khu vực nào.'} onClose={close} onConfirm={() => { deleteCamera(row.device); done(`Đã xóa ${row.device.id}.`); }} />}
    </>
  );
}

/** Màn Quản lý thiết bị: tab Camera (mặc định) và tab Face Terminal (?tab=face), giữ tab khi vào trang chi tiết */
export default function CamerasScreen({ page }) {
  const db = useExamData();
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const tab = new URLSearchParams(search).get('tab') === 'face' ? 'face' : 'camera';
  const urlOf = (path = '', key = tab) => `${HOME}${path}${key === 'face' ? '?tab=face' : ''}`;
  const id = decodeURIComponent(pathname.slice(HOME.length + 1));
  const [Screen, Detail, devices] = tab === 'face' ? [TerminalList, TerminalDetail, db.terminals] : [CameraList, CameraDetail, db.cameras];
  return (
    <>
      <h1 className="sr-only">Quản lý thiết bị</h1>
      <DeviceTabs value={tab} onChange={(key) => navigate(urlOf('', key))} />
      {id ? (
        <Detail key={`${tab}/${id}`} device={devices.find((d) => d.id === id)} adding={id === ADD} startEditing={Boolean(state?.editing)}
          onBack={() => (state?.fromList ? navigate(-1) : navigate(urlOf()))} onDone={(text) => { notify(text); navigate(urlOf(), { replace: true }); }} />
      ) : (
        <Screen key={tab} page={page} onAdd={() => navigate(urlOf(`/${ADD}`), { state: { fromList: true } })}
          onOpen={(device, editing) => navigate(urlOf(`/${device.id}`), { state: { fromList: true, editing } })} />
      )}
    </>
  );
}
