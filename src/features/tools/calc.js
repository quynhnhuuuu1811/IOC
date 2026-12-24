// Công thức tính dung lượng ghi hình — chép nguyên từ chunk gốc Tools.
export const CAMERA_PROFILES = {
  basic2mp: { label: '2MP Cơ bản', resolution: '1080p', defaultFps: 15, referenceBitrateKbps: 4096 },
  standard4mp: { label: '4MP Tiêu chuẩn', resolution: '1440p', defaultFps: 15, referenceBitrateKbps: 6144 },
  detail4k: { label: '4K Chi tiết', resolution: '2160p', defaultFps: 20, referenceBitrateKbps: 12288 },
  lpr: { label: 'LPR / Chuyển động cao', resolution: '1440p', defaultFps: 25, referenceBitrateKbps: 8192 },
  fisheye: { label: 'Fisheye / Góc rộng', resolution: '2160p', defaultFps: 15, referenceBitrateKbps: 10240 },
};
export const RESOLUTIONS = {
  '1080p': { label: '1080p / 2MP', factor: 1 },
  '1440p': { label: '1440p / 4MP', factor: 1.45 },
  '2160p': { label: '2160p / 4K', factor: 2.6 },
};
export const CODECS = { h264: { label: 'H.264', factor: 1 }, h265: { label: 'H.265', factor: 0.75 } };
export const ENCODING_LABELS = { H264: 'H.264', H265: 'H.265', MPEG4: 'MPEG-4', JPEG: 'MJPEG' };
const BITRATE_TYPES = { cbr: { label: 'CBR', factor: 1 }, vbr: { label: 'VBR', factor: 0.85 } };
const STANDARDS = {
  nxMeta: { archiveOverheadFactor: 1.08, storageReservePercent: 10 },
  basic: { archiveOverheadFactor: 1, storageReservePercent: 0 },
};
export const MODE = { needStorage: 'need-storage', estimateRetention: 'estimate-retention' };
export const CUSTOM = 'custom';
export const MOTION_SUGGESTIONS = [
  { value: 100, label: '100% - Ghi hình liên tục' },
  { value: 90, label: '90% - Giao thông / lưu lượng cao' },
  { value: 70, label: '70% - Khu thương mại đông' },
  { value: 50, label: '50% - Khu thương mại vừa' },
  { value: 30, label: '30% - Văn phòng trong nhà' },
  { value: 20, label: '20% - Kho / hành lang' },
  { value: 10, label: '10% - Ít hoạt động' },
];

export const INITIAL_FORM = {
  mode: MODE.needStorage, cameraProfile: 'standard4mp', resolution: '1440p', codec: 'h264', bitrateType: 'vbr', bitRateKbps: 6144,
  planningProfile: 'balanced', calculationStandard: 'nxMeta', cameraCount: 16, fps: 15, recordingMode: 'continuous',
  scheduledHoursPerDay: 12, motionHoursPerDay: 7.2, motionPercent: 30, motionPreset: '30', targetDays: 30, availableStorageTb: 16,
};

const clamp = (v, lo, hi) => Math.min(Math.max(v, lo), hi);
export const fmt = (v, d = 1) => new Intl.NumberFormat('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }).format(Number.isFinite(v) ? v : 0);
const motionPct = (v) => { const n = Number(v); return Number.isFinite(n) ? Math.round(clamp(n, 1, 100)) : 1; };

function suggestBitrate(profileKey, resolution, fps) {
  const p = CAMERA_PROFILES[profileKey];
  const base = RESOLUTIONS[p.resolution] || RESOLUTIONS['1440p'];
  const r = RESOLUTIONS[resolution] || base;
  const f = clamp(Number(fps) || p.defaultFps, 1, 60);
  const k = p.referenceBitrateKbps * (r.factor / base.factor) * (f / p.defaultFps);
  return clamp(Math.round(k / 32) * 32, 32, 16384);
}
const presetFor = (pct) => { const s = MOTION_SUGGESTIONS.find((m) => m.value === pct); return s ? String(s.value) : CUSTOM; };

/** Cập nhật một trường của form kèm các trường phụ thuộc (giống hàm b() bản gốc). */
export function updateForm(prev, key, value) {
  const next = { ...prev, [key]: value };
  if (key === 'cameraProfile') {
    const p = CAMERA_PROFILES[value];
    next.resolution = p.resolution; next.fps = p.defaultFps; next.bitRateKbps = suggestBitrate(value, p.resolution, p.defaultFps);
  }
  if (key === 'resolution' || key === 'fps') next.bitRateKbps = suggestBitrate(next.cameraProfile, next.resolution, next.fps);
  if (key === 'motionPreset' && value !== CUSTOM) {
    const pct = motionPct(value);
    next.motionPercent = pct; next.motionHoursPerDay = Number((24 * (pct / 100)).toFixed(1));
  }
  if (key === 'motionPercent') {
    const pct = motionPct(value);
    next.motionPercent = pct; next.motionPreset = presetFor(pct); next.motionHoursPerDay = Number((24 * (pct / 100)).toFixed(1));
  }
  return next;
}

export function calculate(form, over = {}) {
  const v = { ...form, ...over };
  const profile = CAMERA_PROFILES[v.cameraProfile];
  const codec = CODECS[v.codec];
  const cameraCount = clamp(Number(v.cameraCount) || 0, 0, 1e5);
  const fps = clamp(Number(v.fps) || profile.defaultFps, 1, 60);
  const scheduled = clamp(Number(v.scheduledHoursPerDay) || 0, 1, 24);
  const motion = clamp(Number(v.motionHoursPerDay) || 0, 0.1, 24);
  const targetDays = clamp(Number(v.targetDays) || 0, 1, 3650);
  const available = clamp(Number(v.availableStorageTb) || 0, 0.1, 1e5);
  const brType = BITRATE_TYPES[v.bitrateType] || BITRATE_TYPES.cbr;
  const kbps = clamp(Number(v.bitRateKbps) || profile.referenceBitrateKbps, 32, 16384);
  const std = STANDARDS[v.calculationStandard] || STANDARDS.nxMeta;
  const perCam = (kbps / 1024) * codec.factor * brType.factor;
  let factor = 1;
  if (v.recordingMode === 'scheduled') factor = scheduled / 24;
  if (v.recordingMode === 'motion') factor = motion / 24;
  factor = clamp(factor, 0.03, 1);
  const totalBandwidthMbps = cameraCount * perCam * factor;
  const daily = ((totalBandwidthMbps * 3600 * 24) / (8 * 1024 * 1024)) * std.archiveOverheadFactor;
  const dailyStorageTbWithReserve = daily * (1 + std.storageReservePercent / 100);
  return {
    cameraCount, fps, totalBandwidthMbps, dailyStorageTbWithReserve,
    requiredStorageTb: dailyStorageTbWithReserve * targetDays,
    estimatedRetentionDays: available > 0 ? available / (dailyStorageTbWithReserve || 1) : 0,
  };
}
