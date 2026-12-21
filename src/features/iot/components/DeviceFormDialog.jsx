import { useEffect, useMemo, useState } from 'react';
import { Radio, Wand2 } from 'lucide-react';
import { Btn, Dialog, FormField, Sel, TextInput } from './ui';
import { DEVICE_TYPES, METRICS, metricOf } from '../iotMeta';

const EMPTY = {
  device_name: '', device_code: '', device_type: 'temperature_sensor', status: 'ONLINE', ip_address: '', mac_address: '',
  location: '', site_id: '', area_id: '', zone_id: '', latitude: '', longitude: '',
  metric: 'TEMP', unit: '°C', min_value: '10', max_value: '40', breach_mode: 'OUT_OF_RANGE',
};

const slugify = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
  .toUpperCase().replace(/[^A-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 64);

/** Thêm / sửa thiết bị IoT (phần thông tin chính của form bản gốc). */
export function DeviceFormDialog({ open, device, hierarchy, onClose, onSubmit, saving, error }) {
  const [f, setF] = useState(EMPTY);
  const [errs, setErrs] = useState({});

  useEffect(() => {
    if (!open) return;
    setErrs({});
    if (!device) { setF(EMPTY); return; }
    const m = device.meta || {};
    setF({
      ...EMPTY, device_name: device.device_name, device_code: device.device_code, device_type: device.device_type, status: device.status || 'ONLINE',
      ip_address: device.ip_address, mac_address: device.mac_address, location: device.location,
      site_id: device.site_id ?? '', area_id: device.area_id ?? '', zone_id: device.zone_id ?? '',
      latitude: device.latitude ?? '', longitude: device.longitude ?? '',
      metric: m.metric ?? '', unit: m.unit ?? '', min_value: m.min_value ?? '', max_value: m.max_value ?? '', breach_mode: m.breach_mode ?? 'OUT_OF_RANGE',
    });
  }, [open, device]);

  const set = (k, v) => { setF((p) => ({ ...p, [k]: v })); if (errs[k]) setErrs((e) => ({ ...e, [k]: null })); };
  const setType = (t) => {
    const metric = DEVICE_TYPES.find((d) => d.value === t)?.metric;
    const m = metricOf(metric);
    setF((p) => ({ ...p, device_type: t, ...(m ? { metric: m.value, unit: m.unit, max_value: m.max, min_value: m.min } : { metric: '', unit: '', max_value: '', min_value: '' }) }));
  };
  const setMetric = (v) => { const m = metricOf(v); setF((p) => ({ ...p, metric: v, unit: m?.unit ?? p.unit, max_value: m?.max ?? '', min_value: m?.min ?? '' })); };

  const areas = useMemo(() => hierarchy.areas.filter((a) => !f.site_id || String(a.site_id) === String(f.site_id)), [hierarchy, f.site_id]);
  const zones = useMemo(() => hierarchy.zones.filter((z) => !f.area_id || String(z.area_id) === String(f.area_id)), [hierarchy, f.area_id]);
  const isSensor = !!DEVICE_TYPES.find((d) => d.value === f.device_type)?.metric;

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (!f.device_name.trim()) next.device_name = 'Vui lòng nhập tên thiết bị';
    else if (f.device_name.length > 255) next.device_name = `Tên thiết bị không được vượt quá 255 ký tự (hiện tại ${f.device_name.length}/255).`;
    if (!f.device_code.trim()) next.device_code = 'Vui lòng nhập mã thiết bị';
    else if (f.device_code.length > 64) next.device_code = `Mã thiết bị không được vượt quá 64 ký tự (hiện tại ${f.device_code.length}/64).`;
    if (f.min_value !== '' && f.max_value !== '' && Number(f.min_value) > Number(f.max_value)) next.min_value = 'Ngưỡng cảnh báo tối thiểu (Min) không được lớn hơn ngưỡng tối đa (Max)';
    setErrs(next);
    if (Object.keys(next).length) return;
    onSubmit({ ...f, device_name: f.device_name.trim(), device_code: f.device_code.trim(), site_id: f.site_id ? Number(f.site_id) : '', area_id: f.area_id ? Number(f.area_id) : '', zone_id: f.zone_id ? Number(f.zone_id) : '' });
  };

  return (
    <Dialog open={open} onClose={onClose} size="lg"
      title={device ? 'Chỉnh sửa thiết bị IoT' : 'Thêm thiết bị IoT'}
      icon={<div className="flex h-8 w-8 items-center justify-center rounded-lg border border-blue-200/60 bg-blue-50 text-blue-600 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-400"><Radio className="h-4 w-4" /></div>}
      footer={<><Btn variant="secondary" onClick={onClose}>Hủy</Btn><Btn type="submit" form="iot-device-form" loading={saving}>{device ? 'Lưu thay đổi' : 'Thêm mới'}</Btn></>}>
      <form id="iot-device-form" onSubmit={submit} className="flex flex-col gap-4">
        {error && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">{error}</div>}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Tên thiết bị" required error={errs.device_name}>
            <TextInput placeholder="Nhập tên thiết bị..." value={f.device_name} error={errs.device_name} onChange={(e) => set('device_name', e.target.value)} />
          </FormField>
          <FormField label="Mã thiết bị" required error={errs.device_code}>
            <div className="relative flex items-center">
              <TextInput placeholder="VD: IOT-101" value={f.device_code} error={errs.device_code} className="pr-9" onChange={(e) => set('device_code', e.target.value)} />
              <button type="button" title="Tạo slug từ tên" onClick={() => f.device_name && set('device_code', slugify(f.device_name))}
                className="absolute right-2 cursor-pointer rounded-md p-1 text-blue-600 transition-colors hover:bg-blue-50 hover:text-blue-700 dark:text-blue-400 dark:hover:bg-blue-950/60"><Wand2 size={15} /></button>
            </div>
          </FormField>
        </div>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField label="Loại thiết bị"><Sel size="sm" value={f.device_type} onChange={setType} options={DEVICE_TYPES} /></FormField>
          <FormField label="Trạng thái"><Sel size="sm" value={f.status} onChange={(v) => set('status', v)} options={[{ value: 'ONLINE', label: 'Đang hoạt động' }, { value: 'OFFLINE', label: 'Mất kết nối' }, { value: 'DEGRADED', label: 'Cảnh báo' }]} /></FormField>
          <FormField label="Địa chỉ IP"><TextInput placeholder="Nhập địa chỉ IP..." value={f.ip_address} onChange={(e) => set('ip_address', e.target.value)} /></FormField>
          <FormField label="Địa chỉ MAC"><TextInput placeholder="Nhập địa chỉ MAC..." value={f.mac_address} onChange={(e) => set('mac_address', e.target.value)} /></FormField>
        </div>

        {isSensor && (
          <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-4 dark:border-slate-700/80 dark:bg-slate-800/40">
            <p className="text-xs font-bold text-slate-700 dark:text-slate-200">Cấu hình thông số đo & ngưỡng cảnh báo</p>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FormField label="Thông số đo"><Sel size="sm" value={f.metric} onChange={setMetric} options={METRICS.map((m) => ({ value: m.value, label: m.label }))} /></FormField>
              <FormField label="Đơn vị tính"><TextInput placeholder="µg/m³, dB, mg/L, m³/ngày..." value={f.unit} onChange={(e) => set('unit', e.target.value)} /></FormField>
              <FormField label="Ngưỡng cảnh báo tối thiểu (Min)" error={errs.min_value}><TextInput type="number" step="any" placeholder="Nhập ngưỡng tối thiểu..." value={f.min_value} onChange={(e) => set('min_value', e.target.value)} /></FormField>
              <FormField label="Ngưỡng cảnh báo tối đa (Max)"><TextInput type="number" step="any" placeholder="Nhập ngưỡng tối đa..." value={f.max_value} onChange={(e) => set('max_value', e.target.value)} /></FormField>
            </div>
            <FormField label="Quy tắc kích hoạt cảnh báo">
              <Sel size="sm" value={f.breach_mode} onChange={(v) => set('breach_mode', v)} options={[
                { value: 'OUT_OF_RANGE', label: 'Cảnh báo ngoài dải an toàn (≤ Min hoặc ≥ Max - Chạm ngưỡng là cảnh báo)' },
                { value: 'IN_RANGE', label: 'Cảnh báo trong dải [Min ~ Max] (Chạm hoặc vào dải [Min ~ Max] là cảnh báo)' },
              ]} />
            </FormField>
          </div>
        )}

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <FormField label="Chi nhánh / KCN"><Sel size="sm" value={f.site_id} onChange={(v) => setF((p) => ({ ...p, site_id: v, area_id: '', zone_id: '' }))} options={[{ value: '', label: '—' }, ...hierarchy.sites.map((s) => ({ value: s.id, label: s.name }))]} /></FormField>
          <FormField label="Khu vực"><Sel size="sm" value={f.area_id} onChange={(v) => setF((p) => ({ ...p, area_id: v, zone_id: '' }))} options={[{ value: '', label: '—' }, ...areas.map((a) => ({ value: a.id, label: a.name }))]} /></FormField>
          <FormField label="Phân vùng (Zone)"><Sel size="sm" value={f.zone_id} onChange={(v) => set('zone_id', v)} options={[{ value: '', label: '—' }, ...zones.map((z) => ({ value: z.id, label: z.name }))]} /></FormField>
        </div>
        <FormField label="Vị trí lắp đặt"><TextInput placeholder="Nhập vị trí lắp đặt..." value={f.location} onChange={(e) => set('location', e.target.value)} /></FormField>
        <div>
          <p className="mb-2 text-xs font-bold text-slate-700 dark:text-slate-200">Tọa độ Bản đồ GIS & Sơ đồ mặt bằng (Tùy chọn)</p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField label="GPS Vĩ độ (Lat)"><TextInput type="number" step="any" value={f.latitude} onChange={(e) => set('latitude', e.target.value)} /></FormField>
            <FormField label="GPS Kinh độ (Lng)"><TextInput type="number" step="any" value={f.longitude} onChange={(e) => set('longitude', e.target.value)} /></FormField>
          </div>
        </div>
      </form>
    </Dialog>
  );
}
