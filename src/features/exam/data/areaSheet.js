import { AREA_KINDS, STAGES, VEHICLES, stageOf } from './mockData';
import { areaErrors } from './examStore';
import { downloadTemplate, fileName, findRepeats, fold, issuesOf, readTable, tidy } from './sheetTable';
import { downloadWorkbook } from './xlsx';

/** Danh sách phòng, sân, xe dưới dạng Excel. Nhập chỉ thêm khu vực mới, không sửa khu vực đã có. */

const FIELDS = [
  { key: 'center', title: 'Cơ sở', names: ['co so', 'ten co so'], need: true, sample: 'Cơ sở 1', note: 'Trùng tên cơ sở đã có trên hệ thống' },
  { key: 'kind', title: 'Loại khu vực', names: ['loai khu vuc', 'loai'], need: true, sample: 'Phòng', note: 'Phòng, Sân hoặc Xe' },
  { key: 'name', title: 'Tên khu vực', names: ['ten khu vuc', 'khu vuc'], need: true, sample: 'Phòng lý thuyết 03', note: 'Không trùng trong cùng cơ sở' },
  { key: 'capacity', title: 'Sức chứa', names: ['suc chua', 'suc chua thi sinh'], need: true, sample: '20', note: 'Số thí sinh, lớn hơn 0', format: 'int' },
  { key: 'vehicle', title: 'Loại xe', names: ['loai xe'], sample: 'Ô tô', note: 'Chỉ cần cho sân ở cơ sở có cả ô tô và xe máy' },
];

const vehicleName = (area) => (area.vehicle ? VEHICLES[area.vehicle].name : '');
const keyOf = (names, text) => Object.keys(names).find((k) => fold(names[k]) === fold(text));
const VEHICLE_NAMES = Object.fromEntries(Object.entries(VEHICLES).map(([k, v]) => [k, v.name]));

export function exportAreas(db) {
  const rows = db.centers.flatMap((c) => db.areas.filter((a) => a.centerId === c.id).map((a) => {
    const cameras = db.cameras.filter((x) => x.areaId === a.id).map((x) => x.id).join(', ');
    return [c.name, AREA_KINDS[a.kind], a.name, a.capacity, vehicleName(a), STAGES[a.stage].name, cameras, a.active ? 'Đang hoạt động' : 'Ngừng hoạt động'];
  }));
  downloadWorkbook(fileName('Danh sach khu vuc'), [{ name: 'Khu vực', columns: [...FIELDS.map((f) => f.title), 'Phần thi', 'Camera', 'Trạng thái'], rows, formats: FIELDS.map((f) => f.format) }]);
  return rows.length;
}

export const downloadAreaTemplate = (db) => downloadTemplate(fileName('Mau nhap khu vuc'), 'Khu vực', FIELDS.map((f) => ({ ...f, list: { center: db.centers.map((c) => c.name), kind: Object.values(AREA_KINDS), vehicle: Object.values(VEHICLE_NAMES) }[f.key] })));

/** Trả về { rows: [{ line, text, area, issues }], issues }: text là nội dung trong file để hiện lại, area là khu vực sẽ được thêm */
export async function readAreas(file, db) {
  const table = await readTable(file, FIELDS, 'khu vực');
  const repeated = findRepeats();
  return {
    ...table,
    rows: table.rows.map((row) => {
      const text = Object.fromEntries(FIELDS.map((f) => [f.key, tidy(row.cells[f.key])]));
      const center = db.centers.find((c) => fold(c.name) === fold(text.center));
      const kind = keyOf(AREA_KINDS, text.kind);
      const typed = text.vehicle ? keyOf(VEHICLE_NAMES, text.vehicle) : null;
      const vehicle = kind === 'xe' ? 'oto' : kind === 'san' ? typed ?? (center?.vehicles.length === 1 ? center.vehicles[0] : null) : null;
      const area = { centerId: center?.id, name: text.name, kind, stage: kind && stageOf(kind, vehicle), vehicle, capacity: Number(text.capacity), active: true };
      const twice = center && repeated('name', text.name && `${center.id}|${text.name.toLowerCase()}`, row.line);
      const errors = {
        ...(twice && { name: twice }), ...areaErrors(db, area),
        ...(!center && { center: `Cơ sở "${text.center}" chưa có trên hệ thống.` }),
        ...(!kind && { kind: 'Loại khu vực phải là Phòng, Sân hoặc Xe.' }),
        ...(typed === undefined ? { vehicle: 'Loại xe phải là Ô tô hoặc Xe máy.' } : center && kind === 'san' && !vehicle && { vehicle: `${center.name} có cả ô tô và xe máy, cần ghi loại xe của sân.` }),
      };
      return { line: row.line, text, area, issues: issuesOf(FIELDS, row, text.name, errors) };
    }),
  };
}
