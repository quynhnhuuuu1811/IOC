// Tab "Giám sát đường truyền" (bản gốc: Tools — tab=mtx-ingress). Tự làm mới 10s như bản gốc.
import { Activity, BarChart3, Camera, Info, Loader, AlertTriangle } from 'lucide-react';
import { useApi, unwrap } from '@/lib/api';
import { TableWrap, TBody, THead, Td, Th, Tr } from './ui';
import { fmt } from './calc';

const STATUS_LABEL = {
  ok: 'Đang đo', warming: 'Đang lấy mẫu', active_no_counter: 'Có luồng', sleeping: 'Đang nghỉ',
  missing_assignment: 'Chưa gán node', ambiguous_assignment: 'Trùng gán node', missing_slot: 'Thiếu khe luồng (slot)',
  path_not_found: 'Không tìm thấy đường dẫn (path)', not_ready: 'Chưa sẵn sàng', node_unreachable: 'Không kết nối được Node',
};
const tone = (s) => (s === 'ok' || s === 'warming' || s === 'active_no_counter' ? 'ok' : s === 'sleeping' ? 'warn' : 'error');
const TONE_CLS = {
  ok: ' text-emerald-600 dark:text-emerald-400 border',
  warn: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20',
  error: 'bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/20',
};

const STAT = 'relative overflow-hidden p-3.5 bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs';
const STAT_LABEL = 'flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider';
const STAT_VALUE = 'block mt-2 text-xl font-extrabold text-slate-800 dark:text-slate-100';

export default function IngressMonitor() {
  const q = useApi('/cameras/monitor/mtx-ingress', undefined, { refetchInterval: 10000 });
  const d = unwrap(q.data) ?? {};
  const u = {
    total_cameras: d.total_cameras ?? d.total ?? 0, measurable_count: d.measurable_count || 0, active_count: d.active_count || 0,
    sleeping_count: d.sleeping_count || 0, problem_count: d.problem_count || 0, total_ingress_mbps: d.total_ingress_mbps || 0,
    polled_at: d.polled_at || null, items: Array.isArray(d.items) ? d.items : [],
  };
  const error = q.error ? q.error.message || 'Chưa có dữ liệu' : null;

  return (
    <section className="grid grid-cols-[minmax(0,0.95fr)_minmax(340px,1.05fr)] gap-4 items-start max-xl:grid-cols-1">
      <div className="flex flex-col gap-4">
        <article className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex justify-between items-center gap-4 mb-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-800 dark:text-slate-100 m-0">
              <Activity size={18} className="text-blue-600 dark:text-blue-400" /><span>Giám sát đường truyền MediaMTX</span>
            </h2>
            {q.isFetching && (
              <span className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1.5"><Loader size={14} className="animate-spin text-[#0065a8]" /> Đang cập nhật...</span>
            )}
          </div>
          {error && (
            <div className="flex items-start gap-2.5 p-3 mb-4 rounded-xl border border-red-500/25 bg-red-500/10 text-red-600 dark:text-red-400 text-xs">
              <AlertTriangle size={16} className="shrink-0 mt-0.5" /><span>{error}</span>
            </div>
          )}
          <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
            <article className={STAT}>
              <span className={STAT_LABEL}><BarChart3 size={14} className="text-blue-600 dark:text-blue-400" /> Tổng bitrate về server</span>
              <strong className={STAT_VALUE}>{u.active_count > 0 ? `${fmt(u.total_ingress_mbps, 2)} Mbps` : '—'}</strong>
            </article>
            <article className={STAT}>
              <span className={STAT_LABEL}><Camera size={14} className="text-blue-600 dark:text-blue-400" /> Đang có luồng</span>
              <strong className={STAT_VALUE}>{u.active_count} / {u.total_cameras}</strong>
            </article>
            <article className={STAT}>
              <span className={STAT_LABEL}><Activity size={14} className="text-blue-600 dark:text-blue-400" /> Đo được bitrate</span>
              <strong className={STAT_VALUE}>{u.measurable_count} camera</strong>
            </article>
            <article className={STAT}>
              <span className={STAT_LABEL}><Info size={14} className="text-blue-600 dark:text-blue-400" /> Đang nghỉ (On-demand)</span>
              <strong className={STAT_VALUE}>{u.sleeping_count} camera</strong>
            </article>
          </div>
          <div className="flex flex-wrap gap-4 text-xs text-slate-500 dark:text-slate-400 mt-4">
            <span>Vấn đề: {u.problem_count}</span>
            <span>Lần lấy mẫu cuối: {u.polled_at ? new Date(u.polled_at * 1000).toLocaleTimeString() : '—'}</span>
          </div>
          {u.sleeping_count > 0 && (
            <div className="flex gap-2.5 p-3 rounded-xl border border-amber-500/20 bg-amber-500/5 mt-4">
              <Info size={16} className="text-amber-500 shrink-0 mt-0.5" />
              <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">Một số camera đang để chế độ theo yêu cầu (on-demand). Khi máy chủ chưa thực sự kéo luồng thì sẽ không có bitrate thời gian thực để hiển thị.</div>
            </div>
          )}
        </article>
      </div>

      <aside className="flex flex-col gap-4">
        <article className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex justify-between items-center gap-4 mb-3">
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 m-0">Chi tiết luồng kết nối Camera</h3>
          </div>
          <TableWrap className="max-h-[500px]">
            <THead>
              <Th>Camera</Th><Th>Node</Th><Th>Bitrate về server</Th><Th>Sẵn sàng</Th><Th>Kết nối đang xem</Th><Th>Trạng thái</Th><Th>Ghi chú</Th>
            </THead>
            <TBody>
              {u.items.length === 0 ? (
                <tr><Td colSpan={7} className="text-center py-6 text-slate-500 dark:text-slate-400">Chưa có dữ liệu</Td></tr>
              ) : u.items.map((s) => (
                <Tr key={`${s.camera_code}-${s.organization_id}`}>
                  <Td className="font-semibold">{s.camera_name || s.camera_code}</Td>
                  <Td>{s.node_code || '—'}</Td>
                  <Td className="font-bold">{s.state === 'active' ? `${fmt(s.bitrate_mbps || 0, 2)} Mbps` : '—'}</Td>
                  <Td>{s.ready ? 'Đúng' : 'KHÔNG'}</Td>
                  <Td>{s.readers ?? 0}</Td>
                  <Td>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-bold uppercase tracking-wider ${TONE_CLS[tone(s.status)]}`}>
                      {STATUS_LABEL[s.status] || s.status || '—'}
                    </span>
                  </Td>
                  <Td className="max-w-[180px] truncate text-slate-500 dark:text-slate-400" title={s.message}>{s.message || '—'}</Td>
                </Tr>
              ))}
            </TBody>
          </TableWrap>
        </article>
      </aside>
    </section>
  );
}
