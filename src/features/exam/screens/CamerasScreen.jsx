import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Camera, Eye, FileDown, FileUp, Pencil, Plus, Trash2 } from 'lucide-react';
import clsx from 'clsx';
import { EmptyState } from '@/components/ui/EmptyState';
import { SearchFilter, SelectFilter } from '../components/filters';
import { PER_PAGE, Pager } from '../components/Pager';
import { AreaFilter, CenterFilter, SearchForm } from '../components/SearchForm';
import { useSearchView } from '../components/useSearchView';
import { ACTION_CELL, ACTION_HEAD, Action, CAMERA_TONE, IconButton, PANEL, Pill, TABLE_HEAD } from '../components/parts';
import { notify } from '../components/Toast';
import { CAMERA_STATUS, CAMERA_USES } from '../data/mockData';
import { cameraLock, deleteCamera, indexBy, logExport, useExamData } from '../data/examStore';
import { exportCameras } from '../data/cameraSheet';
import { fold } from '../data/sheetTable';
import { examPath } from '../examNavigation';
import { ConfirmDelete } from './AreasScreen';
import CameraDetail from './CameraDetail';
import ImportCameras from './ImportCameras';

const COLUMNS = ['STT', 'Cơ sở', 'Mã camera', 'Tên camera', 'Chức năng', 'Khu vực', 'Server', 'Trạng thái', 'Thao tác'];
const UNASSIGNED = 'none';
const initialView = { centerId: '', areaId: '', use: '', serverId: '', status: '', query: '', page: 1 };
const HOME = examPath('thiet-bi-camera');
const ADD = 'them-moi';

function List({ page }) {
  const db = useExamData();
  const navigate = useNavigate();
  const { state, key } = useLocation();
  // all: mở từ Dashboard, bỏ hết bộ lọc; focus: mở từ thông báo
  const form = useSearchView('cameras', initialView, (state?.all || state?.focus) && { ...initialView, ...state.focus, openedBy: key });
  const { view, draft, edit } = form;
  const [dialog, setDialog] = useState(null); // { type: 'delete' | 'import', row? }

  const all = useMemo(() => {
    const areas = indexBy(db.areas, 'id');
    const centers = indexBy(db.centers, 'id');
    const servers = indexBy(db.servers, 'id');
    return db.cameras.map((camera) => {
      const area = areas[camera.areaId];
      return { camera, area, center: centers[area?.centerId], server: servers[camera.serverId] };
    });
  }, [db]);
  const rows = useMemo(() => {
    const words = fold(view.query);
    return all.filter(({ camera: c, area }) => (!view.centerId || area?.centerId === view.centerId)
      && (!view.areaId || (view.areaId === UNASSIGNED ? !c.areaId : c.areaId === view.areaId))
      && (!view.use || c.use === view.use) && (!view.serverId || c.serverId === view.serverId) && (!view.status || c.status === view.status)
      && (!words || fold(`${c.id} ${c.name}`).includes(words)));
  }, [all, view]);
  const now = Math.min(view.page, Math.max(1, Math.ceil(rows.length / PER_PAGE)));
  const first = (now - 1) * PER_PAGE;
  const close = () => setDialog(null);
  const done = (text) => { close(); notify(text); };
  const download = () => {
    exportCameras(rows);
    logExport({ name: page.label }, rows.length, 'camera');
    notify(`Đã xuất ${rows.length} camera ra Excel.`);
  };
  const { type, row } = dialog ?? {};
  const open = (camera, editing) => navigate(`${HOME}/${camera.id}`, { state: { fromList: true, editing } });

  return (
    <>
      <SearchForm form={form}>
        <SearchFilter label="Tên/Mã camera" value={draft.query} onChange={(query) => edit({ query })} placeholder="Tên hoặc mã" />
        <CenterFilter form={form} />
        <AreaFilter form={form} extra={draft.centerId ? [] : [[UNASSIGNED, 'Chưa gán khu vực']]} />
        <SelectFilter label="Chức năng" value={draft.use} onChange={(use) => edit({ use })} options={Object.entries(CAMERA_USES)} />
        <SelectFilter label="Server" value={draft.serverId} onChange={(serverId) => edit({ serverId })} options={db.servers.map((s) => [s.id, s.name])} />
        <SelectFilter label="Trạng thái" value={draft.status} onChange={(status) => edit({ status })} options={Object.entries(CAMERA_STATUS)} />
      </SearchForm>
      <section className={clsx(PANEL, 'min-w-0 overflow-hidden')} aria-label="Danh sách camera">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-ioc-border sm:px-5">
          <h2 className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-ioc-text">
            <Camera size={16} className="text-[#0284c7] dark:text-ioc-accent" aria-hidden />
            <span>Danh sách camera ({rows.length})</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            <Action icon={FileUp} iconClassName="text-slate-500 dark:text-ioc-muted" onClick={() => setDialog({ type: 'import' })}>Import Excel</Action>
            <Action icon={FileDown} iconClassName="text-[#0284c7] dark:text-ioc-accent" reason={rows.length ? null : 'Chưa có camera để xuất.'} onClick={download}>Xuất Excel</Action>
            <Action icon={Plus} tone="primary" onClick={() => navigate(`${HOME}/${ADD}`, { state: { fromList: true } })}>Thêm mới</Action>
          </div>
        </header>
        {!rows.length ? <EmptyState icon={Camera} title="Không có camera nào" description="Bỏ bớt bộ lọc hoặc thêm camera mới." /> : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead className={TABLE_HEAD}><tr>{COLUMNS.map((h) => <th key={h} scope="col" className={clsx('whitespace-nowrap px-3 py-2.5 first:pl-4 last:pr-4', h === 'Thao tác' && ACTION_HEAD)}>{h}</th>)}</tr></thead>
                <tbody className="divide-y divide-slate-200/80 dark:divide-ioc-border">
                  {rows.slice(first, first + PER_PAGE).map((r, i) => {
                    const { camera: c, area, center, server } = r;
                    return (
                      <tr key={c.id} className="group transition-colors hover:bg-slate-50/90 dark:hover:bg-ioc-panel2 [&>*]:px-3 [&>*]:py-2.5 [&>*:first-child]:pl-4 [&>*:last-child]:pr-4">
                        <td className="tabular-nums text-slate-500 dark:text-ioc-muted">{first + i + 1}</td>
                        <td className={clsx('whitespace-nowrap', center ? 'font-medium text-slate-800 dark:text-ioc-text' : 'text-slate-500 dark:text-ioc-muted')}>{center?.name ?? 'Chưa gán'}</td>
                        <td className="whitespace-nowrap"><code className="inline-block rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">{c.id}</code></td>
                        <td className="min-w-[120px] font-semibold text-slate-900 dark:text-ioc-text">{c.name}</td>
                        <td className="min-w-[140px] text-slate-700 dark:text-ioc-muted">{CAMERA_USES[c.use]}</td>
                        <td className={clsx('min-w-[140px]', area ? 'font-medium text-slate-800 dark:text-ioc-text' : 'text-slate-500 dark:text-ioc-muted')}>{area?.name ?? 'Chưa gán'}</td>
                        <td className="whitespace-nowrap text-slate-700 dark:text-ioc-muted">{server?.name ?? 'Chưa có'}</td>
                        <td><Pill tone={CAMERA_TONE[c.status]}>{CAMERA_STATUS[c.status]}</Pill></td>
                        <td className={ACTION_CELL}><span className="flex gap-1.5">
                          <IconButton icon={Eye} label={`Xem chi tiết ${c.id}`} onClick={() => open(c)} />
                          <IconButton icon={Pencil} label={`Sửa ${c.id}`} onClick={() => open(c, true)} />
                          <IconButton icon={Trash2} label={`Xóa ${c.id}`} danger reason={cameraLock(db, c.id)} onClick={() => setDialog({ type: 'delete', row: r })} />
                        </span></td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <Pager noun="camera" page={now} total={rows.length} onChange={form.goTo} />
          </>
        )}
      </section>

      {type === 'import' && <ImportCameras onClose={close} onDone={(count) => done(`Đã thêm ${count} camera.`)} />}
      {type === 'delete' && <ConfirmDelete title={`Xóa ${row.camera.id}?`} label="Xóa camera" text={row.area ? `Camera sẽ bị gỡ khỏi ${row.area.name}, ${row.center.name}.` : 'Camera này chưa gán vào khu vực nào.'} onClose={close} onConfirm={() => { deleteCamera(row.camera); done(`Đã xóa ${row.camera.id}.`); }} />}
    </>
  );
}

export default function CamerasScreen({ page }) {
  const db = useExamData();
  const { pathname, state } = useLocation();
  const navigate = useNavigate();
  const id = decodeURIComponent(pathname.slice(HOME.length + 1));
  if (!id) return <List page={page} />;
  const camera = db.cameras.find((c) => c.id === id);
  return (
    <CameraDetail key={id} camera={camera} adding={id === ADD} startEditing={Boolean(state?.editing)}
      onBack={() => (state?.fromList ? navigate(-1) : navigate(HOME))} onDone={(text) => { notify(text); navigate(HOME, { replace: true }); }} />
  );
}
