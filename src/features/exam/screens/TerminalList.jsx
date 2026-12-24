import { useMemo, useState } from 'react';
import { ScanFace } from 'lucide-react';
import { DeviceList } from '../components/DeviceList';
import { SearchFilter, SelectFilter } from '../components/filters';
import { AreaFilter, CenterFilter, SearchForm } from '../components/SearchForm';
import { useSearchView } from '../components/useSearchView';
import { notify } from '../components/Toast';
import { CAMERA_STATUS, FACE_USES } from '../data/mockData';
import { deleteTerminal, indexBy, logExport, terminalLock, useExamData } from '../data/examStore';
import { exportTerminals } from '../data/terminalSheet';
import { fold } from '../data/sheetTable';
import { ConfirmDelete } from './AreasScreen';
import ImportTerminals from './ImportTerminals';

const NOUN = 'Face Terminal';
const UNASSIGNED = 'none';
const initialView = { centerId: '', areaId: '', status: '', query: '', page: 1 };

/** Tab Face Terminal của màn Quản lý thiết bị */
export default function TerminalList({ page, onOpen, onAdd }) {
  const db = useExamData();
  const form = useSearchView('terminals', initialView);
  const { view, draft, edit } = form;
  const [dialog, setDialog] = useState(null); // { type: 'delete' | 'import', row? }
  const rows = useMemo(() => {
    const areas = indexBy(db.areas, 'id');
    const centers = indexBy(db.centers, 'id');
    const words = fold(view.query);
    return db.terminals.map((device) => {
      const area = areas[device.areaId];
      return { device, area, center: centers[area?.centerId], use: FACE_USES[device.use], server: device.host };
    }).filter(({ device: d, area }) => (!view.centerId || area?.centerId === view.centerId)
      && (!view.areaId || (view.areaId === UNASSIGNED ? !d.areaId : d.areaId === view.areaId))
      && (!view.status || d.status === view.status)
      && (!words || fold(`${d.id} ${d.name}`).includes(words)));
  }, [db, view]);
  const close = () => setDialog(null);
  const done = (text) => { close(); notify(text); };
  const download = () => {
    exportTerminals(rows);
    logExport({ name: page.label }, rows.length, NOUN);
    notify(`Đã xuất ${rows.length} ${NOUN} ra Excel.`);
  };
  const { type, row } = dialog ?? {};
  return (
    <>
      <DeviceList icon={ScanFace} noun={NOUN} names={{ id: 'Mã thiết bị', name: 'Tên thiết bị', server: 'Địa chỉ máy chủ' }} rows={rows} page={view.page} onPage={form.goTo}
        lockOf={(id) => terminalLock(db, id)} onOpen={onOpen} onAdd={onAdd} onExport={download}
        onImport={() => setDialog({ type: 'import' })} onDelete={(r) => setDialog({ type: 'delete', row: r })}>
        <SearchForm form={form}>
          <SearchFilter label="Tên/Mã thiết bị" value={draft.query} onChange={(query) => edit({ query })} placeholder="Tên hoặc mã" />
          <CenterFilter form={form} />
          <AreaFilter form={form} extra={draft.centerId ? [] : [[UNASSIGNED, 'Chưa gán khu vực']]} />
          <SelectFilter label="Trạng thái" value={draft.status} onChange={(status) => edit({ status })} options={Object.entries(CAMERA_STATUS)} />
        </SearchForm>
      </DeviceList>

      {type === 'import' && <ImportTerminals onClose={close} onDone={(count) => done(`Đã thêm ${count} ${NOUN}.`)} />}
      {type === 'delete' && <ConfirmDelete title={`Xóa ${row.device.id}?`} label={`Xóa ${NOUN}`} text={row.area ? `Thiết bị sẽ bị gỡ khỏi ${row.area.name}, ${row.center.name}.` : 'Thiết bị này chưa gán vào khu vực nào.'} onClose={close} onConfirm={() => { deleteTerminal(row.device); done(`Đã xóa ${row.device.id}.`); }} />}
    </>
  );
}
