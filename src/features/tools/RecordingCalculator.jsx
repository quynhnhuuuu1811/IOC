// Tab "Tính dung lượng ghi hình" (bản gốc: Tools — tab=recording).
import { useMemo, useState } from 'react';
import { Activity, Camera, HardDrive, Info, SlidersHorizontal } from 'lucide-react';
import { Input, Select } from './ui';
import { CAMERA_PROFILES, CODECS, CUSTOM, INITIAL_FORM, MODE, MOTION_SUGGESTIONS, RESOLUTIONS, calculate, fmt, updateForm } from './calc';

const CARD = 'bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs';
const H2 = 'flex items-center gap-2 text-base font-bold text-slate-800 dark:text-slate-100 m-0';
const STAT = 'relative overflow-hidden p-3.5 bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-xl shadow-xs';
const STAT_LABEL = 'flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 dark:text-slate-400 uppercase';

export function Field({ label, className = '', children }) {
  return (
    <label className={`flex flex-col gap-1.5 ${className}`}>
      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">{label}</span>
      {children}
    </label>
  );
}

const modeBtn = (on) => `px-3 py-1.5 rounded-lg text-xs font-bold transition-all border-none cursor-pointer ${on ? 'bg-blue-600 text-white shadow-xs' : 'bg-transparent text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'}`;

// t("generated.Tools.value0Value1") = "{{value0}}-{{value1}}", value1 = "Ngày"
const daysText = (v, d) => `${fmt(v, d)}-Ngày`;

export default function RecordingCalculator() {
  const [n, setForm] = useState(INITIAL_FORM);
  const set = (k, v) => setForm((p) => updateForm(p, k, v));
  const need = n.mode === MODE.needStorage;

  const res = useMemo(() => calculate(n), [n]);
  const h264 = useMemo(() => calculate(n, { codec: 'h264' }), [n]);
  const h265 = useMemo(() => calculate(n, { codec: 'h265' }), [n]);
  const saving = Math.max(0, h264.requiredStorageTb - h265.requiredStorageTb);
  const gain = Math.max(0, h265.estimatedRetentionDays - h264.estimatedRetentionDays);

  const profileOpts = Object.entries(CAMERA_PROFILES).map(([value, p]) => ({ value, label: `${p.label} (${p.resolution})` }));
  const resOpts = Object.entries(RESOLUTIONS).map(([value, r]) => ({ value, label: r.label }));
  const codecOpts = Object.entries(CODECS).map(([value, c]) => ({ value, label: c.label }));
  const modeOpts = [{ value: 'continuous', label: 'Liên tục' }, { value: 'motion', label: 'Theo chuyển động' }, { value: 'scheduled', label: 'Theo lịch' }];
  const motionOpts = [...MOTION_SUGGESTIONS.map((s) => ({ value: String(s.value), label: s.label })), { value: CUSTOM, label: 'Tự nhập' }];

  return (
    <section className="grid grid-cols-[minmax(0,0.95fr)_minmax(340px,1.05fr)] gap-4 items-start max-xl:grid-cols-1">
      <div className="flex flex-col gap-4">
        <article className={CARD}>
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
            <h2 className={H2}><SlidersHorizontal size={18} className="text-blue-600 dark:text-blue-400" /><span>Thông số kỹ thuật Camera &amp; Luồng stream</span></h2>
            <div className="flex items-center gap-1.5 p-1 bg-slate-100 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700">
              <button type="button" onClick={() => set('mode', MODE.needStorage)} className={modeBtn(need)}>Cần bao nhiêu lưu trữ</button>
              <button type="button" onClick={() => set('mode', MODE.estimateRetention)} className={modeBtn(!need)}>Ước tính thời gian lưu</button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
            <Field label="Profile camera"><Select value={n.cameraProfile} onChange={(v) => set('cameraProfile', v)} options={profileOpts} /></Field>
            <Field label="Số lượng camera"><Input type="number" min={1} max={100000} value={n.cameraCount} onChange={(e) => set('cameraCount', e.target.value)} /></Field>
            <Field label="Độ phân giải"><Select value={n.resolution} onChange={(v) => set('resolution', v)} options={resOpts} /></Field>
            <Field label="FPS"><Input type="number" min={1} max={60} value={n.fps} onChange={(e) => set('fps', e.target.value)} /></Field>
            <Field label="Codec"><Select value={n.codec} onChange={(v) => set('codec', v)} options={codecOpts} /></Field>
            <Field label="Tốc độ bit (Kbps)"><Input type="number" min={32} max={16384} value={n.bitRateKbps} onChange={(e) => set('bitRateKbps', e.target.value)} /></Field>
          </div>
        </article>

        <article className={CARD}>
          <div className="flex justify-between items-center gap-4 mb-4">
            <h2 className={H2}><Camera size={18} className="text-blue-600 dark:text-blue-400" /><span>Chế độ ghi hình &amp; Kế hoạch lưu trữ</span></h2>
          </div>
          <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
            <Field label="Chế độ ghi hình"><Select value={n.recordingMode} onChange={(v) => set('recordingMode', v)} options={modeOpts} /></Field>
            {n.recordingMode === 'motion' && (
              <Field label="Gợi ý chuyển động"><Select value={n.motionPreset} onChange={(v) => set('motionPreset', v)} options={motionOpts} /></Field>
            )}
            {n.recordingMode === 'motion' && n.motionPreset === CUSTOM && (
              <Field label="Tỷ lệ chuyển động %"><Input type="number" min={1} max={100} value={n.motionPercent} onChange={(e) => set('motionPercent', e.target.value)} /></Field>
            )}
            {n.recordingMode === 'scheduled' && (
              <Field label="Số giờ ghi hình / ngày"><Input type="number" min={1} max={24} step={0.5} value={n.scheduledHoursPerDay} onChange={(e) => set('scheduledHoursPerDay', e.target.value)} /></Field>
            )}
            {need ? (
              <Field label="Số ngày muốn lưu"><Input type="number" min={1} max={3650} value={n.targetDays} onChange={(e) => set('targetDays', e.target.value)} /></Field>
            ) : (
              <Field label="Dung lượng hiện có (TB)"><Input type="number" step={0.1} min={0.1} max={100000} value={n.availableStorageTb} onChange={(e) => set('availableStorageTb', e.target.value)} /></Field>
            )}
          </div>
        </article>
      </div>

      <aside className="flex flex-col gap-4">
        <article className="bg-white dark:bg-[#0f172a] border border-blue-200 dark:border-blue-900/60 rounded-2xl p-5 shadow-xs relative overflow-hidden">
          <div className="flex items-center justify-between gap-3 mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Kết quả ước tính dung lượng</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center border dark:border-blue-800 shrink-0"><HardDrive size={18} /></div>
          </div>
          <strong className="block text-3xl font-black tracking-tight my-2 text-slate-900 dark:text-slate-100">
            {need ? `${fmt(res.requiredStorageTb, 1)} TB` : daysText(res.estimatedRetentionDays, 1)}
          </strong>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed m-0">{need ? 'Dung lượng cần thiết' : 'Ước tính thời gian lưu'}</p>
        </article>

        <div className="grid grid-cols-3 gap-3">
          <article className={STAT}>
            <span className={STAT_LABEL}><Activity size={13} className="text-blue-600 dark:text-blue-400" /> Băng thông tổng</span>
            <strong className="block mt-1.5 text-base font-extrabold text-slate-800 dark:text-slate-100">{fmt(res.totalBandwidthMbps, 1)} Mb/giây</strong>
          </article>
          <article className={STAT}>
            <span className={STAT_LABEL}><HardDrive size={13} className="text-blue-600 dark:text-blue-400" /> Dung lượng / ngày</span>
            <strong className="block mt-1.5 text-base font-extrabold text-slate-800 dark:text-slate-100">{fmt(res.dailyStorageTbWithReserve, 2)} TB</strong>
          </article>
          <article className={STAT}>
            <span className={STAT_LABEL}><Camera size={13} className="text-blue-600 dark:text-blue-400" /> Số lượng camera</span>
            <strong className="block mt-1.5 text-base font-extrabold text-slate-800 dark:text-slate-100">{res.cameraCount}</strong>
          </article>
        </div>

        <article className={CARD}>
          <div className="flex justify-between gap-4 mb-3"><h3 className="text-sm font-bold text-slate-800 dark:text-slate-100 m-0">So sánh codec</h3></div>
          <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
            <span className="block text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Chênh lệch ước tính</span>
            <strong className="block text-sm font-bold text-slate-800 dark:text-slate-100">
              {need ? `H.265 tiết kiệm khoảng ${fmt(saving)} TB` : `H.265 tăng khoảng ${fmt(gain)} ngày`}
            </strong>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 m-0">Nếu đổi chuẩn nén (codec) thì kết quả dự tính dung lượng có thể thay đổi rõ rệt.</p>
          </div>
          <div className="grid grid-cols-2 gap-3 mt-3">
            {[['h264', h264], ['h265', h265]].map(([k, r]) => (
              <article key={k} className={`p-3 bg-white dark:bg-[#0f172a] border rounded-xl shadow-xs transition-all ${n.codec === k ? 'border-[#0065a8] dark:border-blue-500 dark:bg-blue-900/10' : 'border-slate-200 dark:border-slate-800'}`}>
                <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase">{CODECS[k].label}</span>
                <strong className="block text-base font-extrabold text-slate-800 dark:text-slate-100 my-1">{need ? `${fmt(r.requiredStorageTb)} TB` : daysText(r.estimatedRetentionDays)}</strong>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 m-0">{fmt(r.dailyStorageTbWithReserve, 2)} TB / ngày</p>
              </article>
            ))}
          </div>
          <div className="flex gap-2.5 p-3 rounded-xl border border-amber-500/20 bg-amber-500/5 mt-3">
            <Info size={16} className="text-amber-500 shrink-0 mt-0.5" />
            <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong className="block font-bold text-slate-800 dark:text-slate-100">Kết quả chỉ mang tính tham khảo</strong>
              <p className="m-0 mt-0.5">Dùng để dự tính sơ bộ. Dung lượng thực tế còn phụ thuộc cảnh quay, mức độ chuyển động, codec, FPS và cấu hình chất lượng camera.</p>
            </div>
          </div>
        </article>
      </aside>
    </section>
  );
}
