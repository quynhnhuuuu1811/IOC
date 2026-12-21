// Hằng số và tiện ích của màn Báo cáo (theo reportService + PlatformReportPage bản gốc).
import { Layers, Leaf, Shield, Car, Activity, Server } from 'lucide-react';

export const DOMAINS = [
  { id: 'all', label: 'Tất cả lĩnh vực', icon: Layers }, { id: 'environment', label: 'Môi trường (IoT)', icon: Leaf },
  { id: 'security', label: 'An ninh', icon: Shield }, { id: 'traffic', label: 'Phương tiện & Giao thông', icon: Car },
  { id: 'ai', label: 'Sự kiện AI', icon: Activity }, { id: 'system', label: 'Vận hành hệ thống', icon: Server },
];
export const TIME_MODES = [
  { id: 'day', label: 'Theo ngày', back: 0 }, { id: 'week', label: 'Theo tuần', back: 6 }, { id: 'month', label: 'Theo tháng', back: 29 },
  { id: 'quarter', label: 'Theo quý', back: 89 }, { id: 'year', label: 'Theo năm', back: 364 }, { id: 'custom', label: 'Tùy chọn' },
];
export const SECTIONS = [
  { key: 'showKpi', label: 'Thẻ chỉ số KPI tổng hợp' }, { key: 'showTrendChart', label: 'Biểu đồ xu hướng thời gian' },
  { key: 'showCompositionChart', label: 'Biểu đồ cơ cấu lĩnh vực' }, { key: 'showAreaChart', label: 'Biểu đồ phân bổ khu vực' },
  { key: 'showDetailTable', label: 'Bảng danh sách chi tiết sự kiện' },
];
export const DEFAULT_SECTIONS = { showKpi: true, showTrendChart: true, showCompositionChart: true, showAreaChart: true, showDetailTable: true };
export const SEVERITY = { critical: ['Khẩn cấp', 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'], high: ['Cao', 'bg-rose-100 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300'], medium: ['Trung bình', 'bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-300'], low: ['Thấp', 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'] };
export const STATUS = { new: ['Chờ xử lý', 'bg-sky-50 text-sky-700 dark:bg-sky-950/50 dark:text-sky-300'], in_progress: ['Đang xử lý', 'bg-indigo-50 text-indigo-700 dark:bg-indigo-950/50 dark:text-indigo-300'], dismissed: ['Đã đóng', 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'], resolved: ['Đã hoàn tất', 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'] };
export const PALETTE = ['#0284c7', '#10b981', '#f59e0b', '#6366f1', '#ec4899', '#06b6d4', '#64748b'];

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export function rangeOf(mode) {
  const m = TIME_MODES.find((t) => t.id === mode);
  if (!m || m.back === undefined) return null;
  const to = new Date();
  const from = new Date(); from.setDate(to.getDate() - m.back);
  return { from: iso(from), to: iso(to) };
}

/** Chuẩn hóa một dòng sự kiện báo cáo như bản gốc. */
export const mapEvent = (g, i) => ({
  id: String(g.id ?? i), code: String(g.code || g.id || i), time: g.time || g.timestamp || g.created_at || '',
  zone: g.area_name || g.zone_name || '', areaName: g.area_name || '', zoneName: g.zone_name || '', areaId: g.area_id, zoneId: g.zone_id,
  domain: g.domain || 'other', domainName: g.domain_name || '', cat: g.event_type || '', deviceName: g.device_name || '',
  valueText: g.value || '', resolutionNote: g.resolution_note || '', snapshotUrl: g.snapshot_url ? `/api/v1/events/${encodeURIComponent(g.id)}/snapshot` : '',
  text: [g.device_name, g.value, g.resolution_note].filter(Boolean).join(' · '), sev: g.severity || 'medium', st: g.status || 'new',
});

/**
 * Xuất báo cáo. Dự án không có thư viện Excel/Word/PDF (bản gốc dùng styledExcelExport + API /reports/export),
 * nên xuất CSV (UTF-8 có BOM để Excel mở đúng tiếng Việt) gồm KPI và danh sách sự kiện đang hiển thị.
 */
export function exportCsv({ meta, kpi, rows, templateName }) {
  const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [
    [meta?.report_banner || templateName || 'Báo cáo & Thống kê'], [`Kỳ báo cáo: ${meta?.label ?? ''}`], [`Tạo lúc: ${new Date().toLocaleString('vi-VN')}`], [],
    ['Tổng sự kiện', kpi.total], ['Mức độ nghiêm trọng cao', kpi.critical], ['Đang xử lý', kpi.processing], ['Đã hoàn tất', kpi.resolved], [],
    ['Mã', 'Thời gian', 'Khu vực', 'Lĩnh vực', 'Sự kiện / Chỉ số', 'Mức độ', 'Trạng thái'],
    ...rows.map((r) => [r.code, r.time, r.zone, r.domainName || r.domain, r.cat, SEVERITY[r.sev]?.[0] ?? r.sev, STATUS[r.st]?.[0] ?? r.st]),
  ];
  const csv = `\uFEFF${lines.map((l) => l.map(esc).join(',')).join('\r\n')}`;
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  const a = document.createElement('a');
  a.href = url; a.download = `Bao_cao_${meta?.file_slug || 'IOC'}_${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  URL.revokeObjectURL(url);
}
