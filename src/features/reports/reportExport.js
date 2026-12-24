// Xuất báo cáo như reportService.exportReport bản gốc: gọi /reports/export và tải tệp về.
// Bản mirror không có API xuất thật (mock trả JSON) nên khi đó tạo CSV (UTF-8 có BOM) từ dữ liệu đang hiển thị.

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Khoảng ngày theo chế độ thời gian (jh trong dateUtils bản gốc). */
export function rangeOf(mode, from, to) {
  if (mode === 'custom') return { from, to };
  const end = new Date();
  const start = new Date();
  if (mode === 'week') start.setDate(end.getDate() - 6);
  else if (mode === 'month') start.setDate(end.getDate() - 29);
  return { from: iso(start), to: iso(end) };
}

function download(blob, name) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  URL.revokeObjectURL(url);
}

export async function exportReport({ format = 'xlsx', timeMode, fromDate, toDate, reportType, province, data }) {
  const r = rangeOf(timeMode, fromDate, toDate);
  const qs = new URLSearchParams({ format, time_range: timeMode, report_type: reportType, province });
  if (r.from) qs.set('from_date', r.from);
  if (r.to) qs.set('to_date', r.to);
  const day = new Date().toISOString().slice(0, 10);
  const res = await fetch(`/api/v1/reports/export?${qs}`);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  if (!res.headers.get('content-type')?.includes('json')) {
    download(await res.blob(), `Bao_cao_${day}.${format}`);
    return;
  }
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    ['Báo cáo'], [`Khung thời gian: ${r.from || ''} - ${r.to || ''}`], [],
    ['Tổng số camera', data.total], ['Trực tuyến', data.online], ['Sự kiện hôm nay', data.events], ['Cảnh báo quan trọng', data.critical], [],
    ['Sự kiện theo loại AI', 'Số lượng'], ...data.byType.map((x) => [x.name, x.count]), [],
    ['Hiệu suất mô-đun AI', 'Camera bật', 'Tổng camera', 'Sự kiện hôm nay'],
    ...data.modules.map((m) => [m.name, m.enabled_cameras ?? 0, m.total_cameras ?? 0, m.events_today ?? 0]), [],
    ['Tỉnh', 'Camera', 'Trực tuyến', 'Sự kiện hôm nay'], ...data.provinces.map((p) => [p.name, p.camera_count, p.online_cameras, p.events_today]),
  ];
  const csv = `\uFEFF${lines.map((l) => l.map(esc).join(',')).join('\r\n')}`;
  download(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `Bao_cao_${day}.csv`);
}
