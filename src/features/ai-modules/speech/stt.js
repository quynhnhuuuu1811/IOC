// Dịch vụ chuyển giọng nói (bản gốc gọi /stt-api/api/v1/stt/...; ở đây đi qua /api/v1/stt/... để MSW trả lời).
export const STT = {
  analytics: '/stt/analytics',
  histories: '/stt/audio-histories',
  history: (id) => `/stt/audio-histories/${encodeURIComponent(id)}`,
  sync: '/stt/audio-histories/sync-voicehub',
  checklists: '/stt/checklists',
  barems: '/stt/barems',
};

export const STATUS_LABEL = {
  uploading: 'Đang tải lên', pending: 'Đang chờ', processing: 'Đang xử lý', voicehub_queued: 'Đang chờ', completed: 'Hoàn tất',
  failed: 'Lỗi', error: 'Lỗi', sync_failed: 'Lỗi đồng bộ', sync_error: 'Lỗi đồng bộ', transcribed: 'Đã có transcript', analyzed: 'Đã phân tích',
};
export const STATUS_COLOR = {
  completed: '#0f8540', processing: '#7c3aed', voicehub_queued: '#d97706', transcribed: '#0891b2', analyzed: '#4f46e5',
  failed: '#dc2626', error: '#dc2626', sync_failed: '#dc2626', pending: '#64748b', uploading: '#ea580c',
};
export const isFailed = (s) => ['failed', 'error', 'sync_failed', 'sync_error'].includes(s);
export const statusPill = (s) => (s === 'completed' ? 'emerald' : isFailed(s) ? 'rose' : 'sky');

export const fmtDuration = (sec) => {
  const n = Math.round(Number(sec) || 0);
  if (!n) return '—';
  const h = Math.floor(n / 3600); const m = Math.floor((n % 3600) / 60); const s = n % 60;
  const p = (x) => String(x).padStart(2, '0');
  return h ? `${p(h)}:${p(m)}:${p(s)}` : `${p(m)}:${p(s)}`;
};
export const SENTIMENT = { positive: 'Tích cực', negative: 'Tiêu cực', neutral: 'Trung tính' };
