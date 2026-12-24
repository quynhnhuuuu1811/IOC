// Sub-tab "Kênh nhận (Email/Telegram)" — Cấu hình cá nhân (bản gốc: hàm al trong chunk Alerts).
import { useEffect, useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import {
  AlertCircle, Bell, Bot, Check, CheckCircle2, CirclePlay, Clock, Copy, Eye, EyeOff, FileMusic, FileText, Image, Info, Mail,
  Moon, RefreshCw, Save, Send, Shield, SlidersHorizontal, Upload, Users, Volume2,
} from 'lucide-react';
import { api, listOf, useApi } from '@/lib/api';
import { Button, Dialog, Table, TBody, THead, Th, toast, useCopy } from '../../components/ui';
import { useOrgId } from '../../data';
import MessagePreview from './MessagePreview';
import { PeerSwitch, SlotEditor } from './ui';
import { SCHEDULE_TYPES, SEVERITIES, SOUND_PRESETS, normalizeSound, newSlot, playSoundPreview, scheduleLabel } from './constants';

const clone = (o) => (o ? JSON.parse(JSON.stringify(o)) : o);
const CARD = 'flex flex-col gap-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4';
const SECTION = 'bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4 sm:p-5 flex flex-col';
const FIELD_INPUT = 'w-full px-3 py-2 text-xs bg-white dark:bg-[#0f172a] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-all';
const SMALL_BTN = 'inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all cursor-pointer';
const CHECK = 'w-3.5 h-3.5 rounded text-[var(--color-primary,#0284c7)] focus:ring-[var(--color-primary,#0284c7)] cursor-pointer';
const TEMPLATE_FIELDS = [
  ['show_severity', 'Mức độ nghiêm trọng (Icon & Tag)'], ['show_time', 'Thời gian phát hiện (Giờ VN)'], ['show_module', 'Chức năng AI / Cảm biến'],
  ['show_camera', 'Camera'], ['show_zone', 'Vị trí / Khu vực'], ['show_message', 'Nội dung mô tả chi tiết'],
];
const DIFF_LABELS = {
  telegram_enabled: 'Telegram', zalo_enabled: 'Zalo Bot', web_enabled: 'Web / Bell', include_snapshot: 'Ảnh đính kèm', smtp_enabled: 'SMTP',
  alert_sound_preset: 'Âm thanh cảnh báo', alert_sound_duration_seconds: 'Âm thanh cảnh báo', severity_filter: 'Mức độ cảnh báo', template: 'Mẫu thông báo',
  quiet_hours_config: 'Khung giờ', sla_config: 'SLA', telegram_bot_token: 'Token Bot Telegram', telegram_chat_id: 'Telegram Chat / Nhóm',
  zalo_bot_token: 'Token/Secret Bot Zalo', zalo_chat_id: 'Zalo Chat / Nhóm', smtp_host: 'SMTP', smtp_port: 'SMTP', smtp_user: 'SMTP', smtp_password: 'SMTP', smtp_from: 'SMTP', smtp_default_recipients: 'SMTP',
};

function normalize(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const qh = raw.quiet_hours_config || raw.template?.quiet_hours_config || {};
  return {
    ...raw,
    alert_sound_preset: normalizeSound(raw.alert_sound_preset),
    alert_sound_duration_seconds: Number(raw.alert_sound_duration_seconds) >= 1 ? Number(raw.alert_sound_duration_seconds) : 2,
    quiet_hours_config: { enabled: !!qh.enabled, emergency_bypass: qh.emergency_bypass !== false, slots: Array.isArray(qh.slots) ? qh.slots : [], type_schedules: qh.type_schedules || {} },
    sla_config: { sla_critical_high_minutes: 5, sla_medium_low_minutes: 15, auto_close_enabled: false, auto_close_minutes: 1440, ...(raw.sla_config || {}) },
  };
}

/** Hộp thoại "Quản lý tệp âm thanh cảnh báo" (AlertSoundsModal) */
function SoundsModal({ open, onClose, sounds, onReload, onUpload }) {
  return (
    <Dialog open={open} onClose={onClose} title="Quản lý tệp âm thanh cảnh báo" icon={<Volume2 size={18} />} size="lg"
      footer={(
        <div className="flex items-center justify-between w-full">
          <span className="text-[11px] text-slate-500">{sounds.length} tệp âm thanh tùy chỉnh</span>
          <Button variant="secondary" size="sm" onClick={onClose}>Đóng</Button>
        </div>
      )}>
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between gap-2 p-2.5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-xl">
          <label className="inline-flex items-center justify-center gap-2 h-8 px-3.5 rounded-lg text-sm font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer shadow-sm">
            <Upload size={15} /><span>Tải tệp âm thanh</span>
            <input type="file" accept="audio/*,.mp3,.wav,.ogg,.aac,.m4a" className="hidden" onChange={onUpload} />
          </label>
          <Button variant="secondary" size="sm" onClick={onReload}><RefreshCw size={14} /><span>Tải lại</span></Button>
        </div>
        <Table>
          <THead><Th className="w-12">#</Th><Th>Tên âm thanh</Th><Th>Dung lượng</Th><Th>Ngày tải</Th><Th align="right">Hành động</Th></THead>
          <TBody>
            {sounds.length === 0 ? (
              <tr><td colSpan={5} className="px-4 py-8 text-center text-sm text-slate-400">
                <FileMusic size={26} className="mx-auto mb-1.5 text-slate-300" />Chưa có tệp âm thanh nào được tải lên.
              </td></tr>
            ) : sounds.map((s, i) => (
              <tr key={s.filename || i} className="border-b border-slate-200/80 dark:border-slate-800">
                <td className="px-4 py-3 text-sm">{i + 1}</td>
                <td className="px-4 py-3 text-sm font-semibold">{s.name || s.original_name || s.filename}</td>
                <td className="px-4 py-3 text-xs">{s.size ? `${(s.size / 1024).toFixed(1)} KB` : '—'}</td>
                <td className="px-4 py-3 text-xs">{s.created_at ? new Date(s.created_at).toLocaleString('vi-VN') : '—'}</td>
                <td className="px-4 py-3 text-right"><Button variant="secondary" size="sm" iconOnly onClick={() => playSoundPreview(s.url, 2)}><CirclePlay size={13} /></Button></td>
              </tr>
            ))}
          </TBody>
        </Table>
      </div>
    </Dialog>
  );
}

export default function PreferencesPanel() {
  const orgId = useOrgId();
  const prefQ = useApi('/alerts/preferences', { org_id: orgId });
  const soundsQ = useApi('/alerts/sound/list', { organization_id: orgId });
  const sounds = listOf(soundsQ.data);
  const [pref, setPref] = useState(null);
  const [saved, setSaved] = useState(null);
  const [saving, setSaving] = useState(false);
  const [savedOk, setSavedOk] = useState(false);
  const [soundOn, setSoundOn] = useState(true);
  const [scheduleTab, setScheduleTab] = useState('global');
  const [showPw, setShowPw] = useState(false);
  const [smtpTo, setSmtpTo] = useState('');
  const [soundsOpen, setSoundsOpen] = useState(false);
  const [copied, copy] = useCopy();
  const loadedFor = useRef(null);

  useEffect(() => {
    if (prefQ.data && loadedFor.current !== prefQ.dataUpdatedAt) {
      loadedFor.current = prefQ.dataUpdatedAt;
      const n = normalize(prefQ.data);
      setPref(n); setSaved(clone(n));
    }
  }, [prefQ.data, prefQ.dataUpdatedAt]);

  const set = (patch) => setPref((p) => (p ? { ...p, ...(typeof patch === 'function' ? patch(p) : patch) } : p));
  const setTpl = (k, v) => set((p) => ({ template: { ...(p.template || {}), [k]: v } }));
  const setQh = (patch) => set((p) => ({ quiet_hours_config: { ...p.quiet_hours_config, ...patch } }));
  const setSla = (patch) => set((p) => ({ sla_config: { ...p.sla_config, ...patch } }));

  const diff = useMemo(() => {
    if (!pref || !saved) return [];
    const labels = new Set();
    for (const k of Object.keys(DIFF_LABELS)) if (JSON.stringify(pref[k] ?? null) !== JSON.stringify(saved[k] ?? null)) labels.add(DIFF_LABELS[k]);
    return [...labels];
  }, [pref, saved]);
  const dirty = diff.length;

  const reload = () => { loadedFor.current = null; prefQ.refetch(); soundsQ.refetch(); };
  const save = async () => {
    if (!pref) return;
    setSaving(true);
    try {
      const body = { ...pref, organization_id: orgId, quiet_hours_start: pref.quiet_hours_config?.slots?.[0]?.start_time || null, quiet_hours_end: pref.quiet_hours_config?.slots?.[0]?.end_time || null };
      await api.put('/alerts/preferences', body);
      setSaved(clone(pref));
      setSavedOk(true); setTimeout(() => setSavedOk(false), 3000);
      toast('Lưu cấu hình thông báo thành công.');
    } catch (e) {
      toast(e?.message || 'Lưu cấu hình thông báo thất bại', 'error');
    } finally { setSaving(false); }
  };
  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    toast(next ? 'Đã bật âm thanh cảnh báo cho đơn vị' : 'Đã tắt âm thanh cảnh báo cho đơn vị');
  };
  const upload = (e) => {
    if (e.target.files?.[0]) toast('Bản mirror không hỗ trợ tải tệp âm thanh', 'warning');
    e.target.value = '';
  };
  const setQuietEnabled = (on) => setQh({ enabled: on, slots: pref.quiet_hours_config.slots.length ? pref.quiet_hours_config.slots : [newSlot('quiet')] });
  const setTypeMode = (id, mode) => set((p) => {
    const ts = { ...(p.quiet_hours_config.type_schedules || {}) };
    if (mode === 'inherit') delete ts[id];
    else if (mode === 'always') ts[id] = { mode: 'always', slots: [] };
    else ts[id] = { mode: 'custom', slots: ts[id]?.slots?.length ? ts[id].slots : [newSlot('active')] };
    return { quiet_hours_config: { ...p.quiet_hours_config, type_schedules: ts } };
  });
  const perTypeCount = pref ? SCHEDULE_TYPES.filter((t) => ['always', 'custom'].includes(String(pref.quiet_hours_config?.type_schedules?.[t.id]?.mode || '').toLowerCase())).length : 0;

  const dirtyBadge = (lgClass) => (
    <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-500/15 text-amber-600 dark:text-amber-400 border border-amber-500/30 animate-pulse shadow-2xs cursor-help select-none" title={diff.join(', ')}>
      <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
      <span className="font-bold">{dirty} Có thay đổi chưa lưu</span>
      <span className={clsx(lgClass, 'text-[11px] text-amber-700/80 dark:text-amber-300/80 font-normal')}>({diff.slice(0, 2).join(', ')}{diff.length > 2 ? ` +${diff.length - 2}` : ''})</span>
    </div>
  );
  const actionButtons = (
    <>
      <Button variant="secondary" size="sm" onClick={reload} disabled={prefQ.isFetching}><RefreshCw size={13} /><span>Tải lại</span></Button>
      <Button variant="primary" size="sm" onClick={save} loading={saving} disabled={prefQ.isLoading || !pref} className={dirty > 0 ? 'ring-2 ring-blue-500/40 shadow-xs font-bold' : ''}>
        <Save size={13} /><span>Lưu</span>
        {dirty > 0 && <span className="ml-1 px-1.5 py-0.5 bg-white/25 text-white rounded-full text-[10px] font-bold">{dirty}</span>}
      </Button>
    </>
  );

  const channelCard = (on, { icon: Icon, title, sub, badge, onCls, iconOnCls, checkCls, onChange }) => (
    <label className={`flex items-center justify-between p-3 rounded-xl border transition-all select-none cursor-pointer ${on ? onCls : 'bg-slate-50 dark:bg-slate-800/40 border-slate-200 dark:border-slate-700/80 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
      <div className="flex items-center gap-2.5">
        <div className={`p-1.5 rounded-lg ${on ? iconOnCls : 'bg-slate-200 dark:bg-slate-700 text-slate-500'}`}><Icon size={16} /></div>
        <div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100">{title}</span>
            {badge && <span className={`text-[9px] px-1.5 py-0.5 rounded font-medium ${on ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20' : 'bg-slate-500/10 text-slate-500 border border-slate-500/20'}`}>{on ? 'Hoạt động' : 'Tạm dừng'}</span>}
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">{sub}</div>
        </div>
      </div>
      <input type="checkbox" className={`w-4 h-4 rounded ${checkCls} cursor-pointer`} checked={on} onChange={(e) => onChange(e.target.checked)} />
    </label>
  );

  const n = pref;
  return (
    <div className="flex flex-col gap-4">
      <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col gap-5 shadow-2xs">
        <div className="flex items-center justify-between border-b border-slate-200 dark:border-slate-800 pb-3.5">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 m-0 flex items-center gap-2">
            <Shield size={16} className="text-blue-600 dark:text-blue-400" /><span>Cấu hình cá nhân</span>
          </h3>
          <div className="flex items-center gap-2.5">
            {dirty > 0 ? dirtyBadge('hidden md:inline-block') : n && (
              <span className="text-[11px] text-slate-400 dark:text-slate-500 font-medium hidden sm:inline-flex items-center gap-1 select-none">
                <Check size={12} className="text-emerald-500" /><span>Đã lưu tất cả</span>
              </span>
            )}
            {actionButtons}
          </div>
        </div>

        {prefQ.isError && (
          <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-2">
            <AlertCircle size={15} className="shrink-0" /><span>Không thể tải cấu hình thông báo</span>
          </div>
        )}
        {savedOk && (
          <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl text-emerald-600 dark:text-emerald-400 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 size={15} className="shrink-0" /><span>Lưu thành công</span>
          </div>
        )}
        {!n && !prefQ.isLoading && <div className="text-xs text-slate-500 dark:text-slate-400 italic py-4 text-center">Không có dữ liệu khả dụng</div>}

        {n && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 flex flex-col gap-5">
              {/* Phương tiện nhận thông báo + âm thanh + snapshot */}
              <div className="flex flex-col gap-2.5">
                <label className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5"><Send size={14} className="text-blue-500" /><span>Phương tiện nhận thông báo</span></label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {channelCard(!!n.telegram_enabled, { icon: Send, title: 'Telegram', sub: 'Bot Direct', badge: true, onCls: 'bg-sky-500/10 border-sky-500/40 shadow-2xs', iconOnCls: 'bg-sky-500/20 text-sky-600 dark:text-sky-400', checkCls: 'text-sky-600 focus:ring-sky-500', onChange: (v) => set({ telegram_enabled: v }) })}
                  {channelCard(!!n.zalo_enabled, { icon: Bot, title: 'Zalo Bot', sub: 'Platform API', badge: true, onCls: 'bg-blue-500/10 border-blue-500/40 shadow-2xs', iconOnCls: 'bg-blue-500/20 text-blue-600 dark:text-blue-400', checkCls: 'text-[var(--color-primary,#0284c7)] focus:ring-[var(--color-primary,#0284c7)]', onChange: (v) => set({ zalo_enabled: v }) })}
                  {channelCard(n.web_enabled !== false, { icon: Bell, title: 'Web / Bell', sub: 'App Feed', onCls: 'bg-emerald-500/10 border-emerald-500/40 shadow-2xs', iconOnCls: 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-400', checkCls: 'text-emerald-600 focus:ring-emerald-500', onChange: (v) => set({ web_enabled: v }) })}
                </div>

                <div className="flex flex-col gap-3 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="p-2 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400"><Volume2 size={16} /></div>
                      <span className="text-xs font-bold text-slate-900 dark:text-slate-100">Âm thanh cảnh báo</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <select disabled={!soundOn} value={n.alert_sound_preset} onChange={(e) => set({ alert_sound_preset: normalizeSound(e.target.value) })}
                        className="px-2.5 py-1.5 text-xs font-medium rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer">
                        <optgroup label="Âm thanh chuẩn hệ thống">
                          {SOUND_PRESETS.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}
                        </optgroup>
                        {sounds.length > 0 && (
                          <optgroup label="Âm thanh tùy chỉnh đã tải lên">
                            {sounds.map((s) => <option key={s.filename} value={s.url}>[Tùy chỉnh] {s.name || s.original_name || s.filename}</option>)}
                          </optgroup>
                        )}
                      </select>
                      <button type="button" disabled={!soundOn} onClick={() => setSoundsOpen(true)} className={`${SMALL_BTN} disabled:opacity-50`} title="Quản lý danh sách âm thanh đã tải lên (Sửa tên, Xóa, Nghe thử)">
                        <SlidersHorizontal size={13} /><span>Quản lý âm thanh</span>
                        {sounds.length > 0 && <span className="ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] bg-blue-100 dark:bg-blue-950 text-blue-600 dark:text-blue-300 font-bold">{sounds.length}</span>}
                      </button>
                      <label className={`${SMALL_BTN} ${!soundOn ? 'opacity-50 pointer-events-none' : ''}`}>
                        <Upload size={13} /><span>Tải tệp âm thanh</span>
                        <input type="file" accept="audio/*,.mp3,.wav,.ogg,.aac,.m4a" disabled={!soundOn} onChange={upload} className="hidden" />
                      </label>
                      <button type="button" disabled={!soundOn} onClick={() => playSoundPreview(n.alert_sound_preset, n.alert_sound_duration_seconds)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-blue-500/30 bg-blue-500/10 text-blue-600 dark:text-blue-400 hover:bg-blue-500/20 transition-all cursor-pointer disabled:opacity-50">
                        <CirclePlay size={13} /><span>{`Nghe thử (${n.alert_sound_duration_seconds}s)`}</span>
                      </button>
                      <button type="button" onClick={toggleSound}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${soundOn ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20' : 'bg-slate-500/10 text-slate-400 border-slate-500/20'}`}>
                        {soundOn ? 'Bật' : 'Tắt'}
                      </button>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-200/80 dark:border-slate-700/60">
                    <div className="flex items-center gap-2">
                      <Clock size={14} className="text-slate-400" />
                      <span className="text-xs font-medium text-slate-700 dark:text-slate-300">Số giây chạy cảnh báo:</span>
                      <div className="flex items-center gap-1">
                        <input type="number" min={1} max={60} disabled={!soundOn} value={n.alert_sound_duration_seconds}
                          onChange={(e) => set({ alert_sound_duration_seconds: e.target.value === '' ? '' : Math.max(1, Math.min(Number(e.target.value) || 2, 60)) })}
                          onBlur={() => set((p) => ({ alert_sound_duration_seconds: Math.max(1, Math.min(Number(p.alert_sound_duration_seconds) || 2, 60)) }))}
                          className="w-16 px-2 py-1 text-xs font-semibold rounded-lg bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-600 text-slate-900 dark:text-slate-100 text-center focus:outline-none focus:ring-1 focus:ring-blue-500" />
                        <span className="text-xs text-slate-500">giây</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1">
                      {[1, 2, 5, 10, 15, 30].map((s) => (
                        <button key={s} type="button" disabled={!soundOn} onClick={() => set({ alert_sound_duration_seconds: s })}
                          className={`px-2 py-1 rounded text-[11px] font-semibold border transition-colors ${Number(n.alert_sound_duration_seconds) === s ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-blue-400'} disabled:opacity-50`}>
                          {s}s
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="mt-1 p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className={`p-1.5 rounded-lg ${n.include_snapshot !== false ? 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400' : 'bg-slate-200 dark:bg-slate-700 text-slate-500'}`}><Image size={16} /></div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">Gửi kèm hình ảnh Snapshot</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        {n.include_snapshot !== false ? 'Đính kèm ảnh hiện trường sắc nét từ camera AI khi phát hiện sự kiện' : 'Chỉ gửi tin nhắn văn bản ngắn gọn (tiết kiệm băng thông)'}
                      </div>
                    </div>
                  </div>
                  <PeerSwitch checked={n.include_snapshot !== false} onChange={(v) => set({ include_snapshot: v })} />
                </div>
              </div>

              {/* SMTP */}
              <div className={CARD}>
                <div className="flex items-center justify-between gap-3">
                  <label className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5"><Mail size={14} className="text-amber-600 dark:text-amber-400" /><span>Cấu hình Máy chủ Email (SMTP)</span></label>
                  <PeerSwitch checked={!!n.smtp_enabled} onChange={(v) => set({ smtp_enabled: v })} onClass="peer-checked:bg-amber-500" />
                </div>
                {n.smtp_enabled && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[['smtp_host', 'Máy chủ SMTP (Host)', 'text', 'smtp.office365.com', true], ['smtp_port', 'Cổng SMTP (Port)', 'number', '', true], ['smtp_user', 'Tài khoản gửi (Username)', 'text', '', true]].map(([k, label, type, ph, req]) => (
                      <label key={k} className="flex flex-col gap-1 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        <span className="inline-flex items-center justify-start gap-1"><span>{label}</span>{req && <span className="text-red-500 ml-1">*</span>}</span>
                        <input type={type} className="px-2.5 py-2 rounded-lg border bg-white dark:bg-slate-900 text-xs border-slate-200 dark:border-slate-600" value={n[k] ?? (k === 'smtp_port' ? 587 : '')} placeholder={ph} autoComplete="off"
                          onChange={(e) => set({ [k]: type === 'number' ? (e.target.value === '' ? '' : Number(e.target.value)) : e.target.value })} />
                      </label>
                    ))}
                    <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      <span className="inline-flex items-center justify-start gap-1"><span>Mật khẩu ứng dụng (Password)</span><span className="text-red-500 ml-1">*</span></span>
                      <div className="relative">
                        <input type={showPw ? 'text' : 'password'} className="w-full px-2.5 py-2 pr-9 rounded-lg border bg-white dark:bg-slate-900 text-xs border-slate-200 dark:border-slate-600" value={n.smtp_password || ''}
                          onChange={(e) => set({ smtp_password: e.target.value })} placeholder={n.smtp_password_configured ? '••••••••' : ''} autoComplete="new-password" />
                        <button type="button" className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600" onClick={() => setShowPw((v) => !v)}>{showPw ? <EyeOff size={14} /> : <Eye size={14} />}</button>
                      </div>
                    </label>
                    <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      <span>Email người gửi (From)</span>
                      <input type="email" className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs" value={n.smtp_from || ''} onChange={(e) => set({ smtp_from: e.target.value })} placeholder="ioc@your-domain.vn" />
                    </label>
                    <label className="flex flex-col gap-1 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                      <span>Người nhận mặc định (Phân cách bằng dấu phẩy)</span>
                      <input type="text" className="px-2.5 py-2 rounded-lg border border-slate-200 dark:border-slate-600 bg-white dark:bg-slate-900 text-xs" value={n.smtp_default_recipients || ''} onChange={(e) => set({ smtp_default_recipients: e.target.value })} placeholder="ops@..., bql@..." />
                    </label>
                    <label className="flex items-center gap-2 text-[11px] font-medium text-slate-700 dark:text-slate-300 sm:col-span-2">
                      <input type="checkbox" className="w-3.5 h-3.5 rounded" checked={n.smtp_use_tls !== false} onChange={(e) => set({ smtp_use_tls: e.target.checked })} /><span>Sử dụng TLS/SSL</span>
                    </label>
                    <div className="sm:col-span-2 flex flex-col sm:flex-row gap-2 items-stretch sm:items-start">
                      <label className="flex-1 flex flex-col gap-1 text-[11px] font-medium text-slate-700 dark:text-slate-300">
                        <span className="inline-flex items-center justify-start gap-1"><span>Email nhận thử nghiệm</span>{!String(n.smtp_default_recipients || '').trim() && <span className="text-red-500 ml-1">*</span>}</span>
                        <input type="email" className="px-2.5 py-2 rounded-lg border bg-white dark:bg-slate-900 text-xs border-slate-200 dark:border-slate-600" value={smtpTo} onChange={(e) => setSmtpTo(e.target.value)} placeholder="you@company.vn" />
                      </label>
                      <Button type="button" variant="secondary" className="shrink-0 sm:mt-5" onClick={() => toast('Gửi email thử nghiệm thất bại', 'error')}>
                        <Send size={14} /><span className="ml-1.5">Gửi Thử Nghiệm</span>
                      </Button>
                    </div>
                  </div>
                )}
              </div>

              {/* Mẫu thông báo */}
              <div className={CARD}>
                <label className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5"><FileText size={14} className="text-[var(--color-primary,#0284c7)]" /><span>Tùy biến Mẫu thông báo (Message Template)</span></label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                  {TEMPLATE_FIELDS.map(([k, label]) => (
                    <label key={k} className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer select-none">
                      <input type="checkbox" className={CHECK} checked={n.template?.[k] !== false} onChange={(e) => setTpl(k, e.target.checked)} /><span>{label}</span>
                    </label>
                  ))}
                </div>
                {[['custom_header', 'Đầu trang tùy biến (Header)', 'Nhập tiêu đề hoặc lời nhắn đầu trang...'], ['custom_footer', 'Chân trang tùy biến (Footer)', 'Nhập lời nhắn chân trang...']].map(([k, label, ph]) => (
                  <div key={k} className="flex flex-col gap-1 mt-1">
                    <label className="text-[11px] font-semibold text-slate-600 dark:text-slate-400">{label}</label>
                    <input type="text" className="w-full px-3 py-1.5 text-xs bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-[var(--color-primary,#0284c7)] transition-all font-sans"
                      value={n.template?.[k] ?? ''} onChange={(e) => setTpl(k, e.target.value)} placeholder={ph} />
                  </div>
                ))}
              </div>

              {/* Lọc mức độ */}
              <div className="flex flex-col gap-2 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-xl p-4">
                <label className="text-xs font-bold text-slate-900 dark:text-slate-100">Lọc mức độ (Không bắt buộc)</label>
                <div className="flex flex-wrap gap-2">
                  {SEVERITIES.map((s) => {
                    const on = (n.severity_filter || []).includes(s);
                    return (
                      <button key={s} type="button" onClick={() => set((p) => { const f = new Set(p.severity_filter || []); if (f.has(s)) f.delete(s); else f.add(s); return { severity_filter: [...f] }; })}
                        className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-all cursor-pointer select-none ${on ? 'bg-[var(--color-primary,#0284c7)] text-white border-[var(--color-primary,#0284c7)] shadow-2xs' : 'bg-white dark:bg-[#0f172a] text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'}`}>
                        {s}
                      </button>
                    );
                  })}
                </div>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">Để trống để nhận tất cả mức độ</span>
              </div>

              {/* Khung giờ */}
              <div className={clsx(SECTION, 'gap-4')}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-700/80 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 shrink-0"><Moon size={16} /></div>
                    <div>
                      <div className="text-xs font-bold text-slate-900 dark:text-slate-100">Khung giờ áp dụng & Giờ yên lặng</div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">Thiết lập nhanh khung giờ chung hoặc tùy chỉnh khung giờ nhận cảnh báo (T2–CN, 00:00–24:00) riêng cho từng loại.</div>
                    </div>
                  </div>
                  <div className="flex items-center p-0.5 bg-slate-200/80 dark:bg-slate-900 rounded-lg border border-slate-300/60 dark:border-slate-700 shrink-0 self-start sm:self-auto">
                    <button type="button" onClick={() => setScheduleTab('global')} className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${scheduleTab === 'global' ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-2xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>
                      <Moon size={12} /><span>Khung giờ chung</span>
                    </button>
                    <button type="button" onClick={() => setScheduleTab('per_type')} className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-semibold rounded-md transition-all cursor-pointer ${scheduleTab === 'per_type' ? 'bg-white dark:bg-slate-800 text-[var(--color-primary,#0284c7)] shadow-2xs' : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'}`}>
                      <SlidersHorizontal size={12} /><span>Theo từng loại</span>
                      {perTypeCount > 0 && <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#0284c7]/15 text-[#0284c7]">{perTypeCount}</span>}
                    </button>
                  </div>
                </div>
                {scheduleTab === 'global' ? (
                  <div className="flex flex-col gap-3.5">
                    <div className="flex items-center justify-between gap-3 p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg">
                      <div>
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">Khung giờ yên lặng (Không gửi thông báo)</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">Thiết lập nhiều khung giờ trong ngày và tuần. Trong khung giờ yên tĩnh, hệ thống sẽ tạm dừng gửi tin nhắn để tránh làm phiền.</div>
                      </div>
                      <PeerSwitch checked={n.quiet_hours_config?.enabled === true} onChange={setQuietEnabled} />
                    </div>
                    {n.quiet_hours_config?.enabled && (
                      <div className="flex flex-col gap-3.5">
                        <div className="flex items-center justify-between p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg">
                          <div className="flex items-center gap-2">
                            <div className="p-1.5 rounded-md bg-rose-500/10 text-rose-600 dark:text-rose-400"><AlertCircle size={15} /></div>
                            <span className="text-xs font-semibold text-slate-800 dark:text-slate-100">Luôn gửi sự cố Khẩn cấp & PCCC 24/7 (Bỏ qua giờ yên tĩnh)</span>
                          </div>
                          <PeerSwitch checked={n.quiet_hours_config?.emergency_bypass !== false} onChange={(v) => setQh({ emergency_bypass: v })} onClass="peer-checked:bg-rose-600" />
                        </div>
                        <SlotEditor variant="quiet" slots={n.quiet_hours_config?.slots || []} onChange={(slots) => setQh({ slots })} />
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="text-[11px] text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg p-3 flex items-start gap-2">
                      <Info size={14} className="text-sky-500 shrink-0 mt-0.5" />
                      <span>Thiết lập riêng khung giờ được phép gửi cảnh báo cho từng loại (ưu tiên cao hơn khung giờ chung). Chỉ hiển thị các chức năng AI tổ chức đang bật cùng cảnh báo hạ tầng cơ bản.</span>
                    </div>
                    <div className="flex flex-col gap-2.5">
                      {SCHEDULE_TYPES.map((r) => {
                        const Icon = r.icon;
                        const h = n.quiet_hours_config?.type_schedules?.[r.id] || { mode: 'inherit', slots: [] };
                        const mode = String(h.mode || 'inherit').toLowerCase();
                        return (
                          <div key={r.id} className="p-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700/80 rounded-lg flex flex-col gap-2.5">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <Icon size={15} className={`${r.color} shrink-0`} />
                                <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{r.label}</span>
                                <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold shrink-0 ${r.category === 'basic' ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700' : r.category === 'iot' ? 'bg-purple-500/10 text-purple-600 dark:text-purple-400 border border-purple-500/20' : 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border border-sky-500/20'}`}>
                                  {r.category === 'basic' ? 'Cơ bản' : r.category === 'iot' ? 'IoT' : 'AI'}
                                </span>
                                <span className="hidden md:inline-block text-[11px] text-slate-500 dark:text-slate-400 truncate">· {scheduleLabel(h)}</span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0 flex-wrap">
                                {[['inherit', 'Theo khung giờ chung'], ['always', 'Luôn báo 24/7'], ['custom', 'Khung giờ riêng']].map(([id, label]) => (
                                  <button key={id} type="button" onClick={() => setTypeMode(r.id, id)}
                                    className={`px-2 py-1 text-[11px] font-semibold rounded-md border transition-colors cursor-pointer ${mode === id ? (id === 'always' ? 'bg-emerald-600 text-white border-emerald-600' : id === 'custom' ? 'bg-[var(--color-primary,#0284c7)] text-white border-[var(--color-primary,#0284c7)]' : 'bg-slate-700 text-white border-slate-700 dark:bg-slate-600 dark:border-slate-600') : 'bg-slate-50 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'}`}>
                                    {label}
                                  </button>
                                ))}
                              </div>
                            </div>
                            {mode === 'custom' && (
                              <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                                <SlotEditor variant="active" compact slots={h.slots || []}
                                  onChange={(slots) => set((p) => ({ quiet_hours_config: { ...p.quiet_hours_config, type_schedules: { ...p.quiet_hours_config.type_schedules, [r.id]: { mode: 'custom', slots } } } }))} />
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* SLA */}
              <div className={clsx(SECTION, 'gap-4')}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700/80 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="p-1.5 rounded-lg bg-amber-500/15 text-amber-600 dark:text-amber-400 shrink-0"><Clock size={16} /></div>
                    <div><h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 m-0">Thời gian SLA & Tự động đóng cảnh báo</h3></div>
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[['sla_critical_high_minutes', 'Ngưỡng SLA Mức Khẩn cấp / Cao', 'bg-red-500', 5], ['sla_medium_low_minutes', 'Ngưỡng SLA Mức Trung bình / Thấp', 'bg-amber-500', 15]].map(([k, label, dot, def]) => (
                    <div key={k} className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-100 flex items-center justify-between">
                        <span className="flex items-center gap-1.5"><span className={`w-2 h-2 rounded-full ${dot} inline-block`} />{label}</span>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">{n.sla_config?.[k] ?? def} Phút</span>
                      </label>
                      <input type="number" min={1} max={1440} className={FIELD_INPUT} value={n.sla_config?.[k] ?? def} placeholder={String(def)}
                        onChange={(e) => setSla({ [k]: Math.max(1, parseInt(e.target.value, 10) || 1) })} />
                    </div>
                  ))}
                </div>
                <div className="pt-3 border-t border-slate-200/80 dark:border-slate-700/60 flex flex-col gap-3">
                  <div className="flex items-center justify-between">
                    <label htmlFor="sla-pref-auto-close-toggle" className="text-xs font-semibold text-slate-800 dark:text-slate-200 cursor-pointer select-none">Tự động đóng các cảnh báo chưa xử lý sau thời gian quá hạn</label>
                    <div className="flex items-center gap-2.5">
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full transition-colors select-none ${n.sla_config?.auto_close_enabled ? 'bg-blue-100 text-blue-700 dark:bg-blue-950/80 dark:text-blue-300 border border-blue-200/80 dark:border-blue-800/60' : 'bg-slate-200/80 text-slate-600 dark:bg-slate-800 dark:text-slate-400 border border-slate-300/80 dark:border-slate-700'}`}>
                        {n.sla_config?.auto_close_enabled ? 'Bật' : 'Tắt'}
                      </span>
                      <label className="relative inline-flex items-center cursor-pointer select-none">
                        <input id="sla-pref-auto-close-toggle" type="checkbox" className="sr-only peer" checked={!!n.sla_config?.auto_close_enabled} onChange={(e) => setSla({ auto_close_enabled: e.target.checked })} />
                        <div className="w-11 h-6 bg-slate-300 dark:bg-slate-700 border border-slate-300 dark:border-slate-600 rounded-full peer peer-checked:bg-blue-600 dark:peer-checked:bg-blue-600 peer-checked:border-blue-600 peer-focus:outline-none transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 dark:after:border-slate-600 after:border after:rounded-full after:h-5 after:w-5 after:shadow-sm after:transition-all peer-checked:after:translate-x-full peer-checked:after:border-white hover:brightness-95 cursor-pointer" />
                      </label>
                    </div>
                  </div>
                  {n.sla_config?.auto_close_enabled && (
                    <div className="pl-6 flex flex-col sm:flex-row sm:items-center gap-3">
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-slate-600 dark:text-slate-300">Tự động đóng sau:</span>
                        <input type="number" min={5} max={43200} className="w-28 px-2.5 py-1 text-xs bg-white dark:bg-[#0f172a] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-500"
                          value={n.sla_config?.auto_close_minutes ?? 1440} onChange={(e) => setSla({ auto_close_minutes: Math.max(5, parseInt(e.target.value, 10) || 1440) })} />
                        <span className="text-xs text-slate-500 dark:text-slate-400">Phút ({((n.sla_config?.auto_close_minutes ?? 1440) / 60).toFixed(1)} giờ)</span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Telegram */}
              <div className={clsx(SECTION, 'gap-3.5')}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700/80 pb-3">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 m-0 flex items-center gap-2"><Send size={14} className="text-sky-600 dark:text-sky-400" /><span>Liên kết Telegram cá nhân</span></h3>
                </div>
                <div className="grid grid-cols-1 gap-4">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-100 flex items-center gap-1.5"><Bot size={14} className="text-sky-500" /><span>Token Bot Telegram (Bot Token)</span></label>
                      <button type="button" className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer" onClick={() => toast(n.telegram_bot_token ? 'Xác thực Bot Telegram thất bại.' : 'Vui lòng nhập Token Bot Telegram', n.telegram_bot_token ? 'error' : 'warning')}>
                        <RefreshCw size={11} /><span>Kiểm tra Token</span>
                      </button>
                    </div>
                    <input type="password" className={FIELD_INPUT} value={n.telegram_bot_token || ''} onChange={(e) => set({ telegram_bot_token: e.target.value })} placeholder="Nhập Bot Token Telegram..." autoComplete="off" />
                  </div>
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-100">Telegram Chat / Nhóm</label>
                      <button type="button" className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer" onClick={() => toast('Chưa có tương tác gần đây. Hãy gửi tin nhắn /start tới Bot trên Telegram hoặc thêm Bot vào nhóm rồi bấm thử lại.', 'warning')}>
                        <RefreshCw size={11} /><span>Lấy Chat ID / Nhóm gần đây</span>
                      </button>
                    </div>
                    <div className="relative flex items-center">
                      <input type="text" className={`${FIELD_INPUT} pr-9`} value={n.telegram_chat_id || ''} onChange={(e) => set({ telegram_chat_id: e.target.value })} placeholder="Nhập Chat ID hoặc Group ID Telegram..." />
                      {n.telegram_chat_id && (
                        <button type="button" onClick={() => copy(n.telegram_chat_id, 'tg')} className="absolute right-2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded transition-colors cursor-pointer" title="Sao chép Chat ID">
                          {copied === 'tg' ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Zalo */}
              <div className={clsx(SECTION, 'gap-3.5')}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-700/80 pb-3">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100 m-0 flex items-center gap-2"><Bot size={14} className="text-blue-600 dark:text-blue-400" /><span>Liên kết Zalo nhận cảnh báo</span></h3>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-100 flex items-center gap-1.5"><Bot size={14} className="text-blue-500" /><span>Token / Secret Bot Zalo</span></label>
                      <button type="button" className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1 cursor-pointer" onClick={() => toast(n.zalo_bot_token ? 'Xác thực Bot Zalo thất bại.' : 'Vui lòng nhập Token Bot Zalo', n.zalo_bot_token ? 'error' : 'warning')}>
                        <RefreshCw size={11} /><span>Kiểm tra Token</span>
                      </button>
                    </div>
                    <input type="password" className={FIELD_INPUT} value={n.zalo_bot_token || ''} onChange={(e) => set({ zalo_bot_token: e.target.value })} placeholder="Nhập Token Bot Zalo Platform..." autoComplete="off" />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-700 dark:text-slate-100 flex items-center gap-1.5"><Users size={13} className="text-blue-500" /><span>Zalo Chat / Nhóm</span></label>
                      <div className="flex items-center gap-1.5">
                        <button type="button" disabled={!n.zalo_bot_token} title="Bấm nút này rồi vào nhóm Zalo gửi tin nhắn để hệ thống tự động nhận diện" onClick={() => toast('Không thể bắt đầu kết nối Zalo Bot. Vui lòng kiểm tra lại token.', 'error')}
                          className="px-3 py-1.5 text-xs font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg flex items-center gap-1.5 cursor-pointer shadow-xs transition-all disabled:opacity-50">
                          <RefreshCw size={12} /><span>⚡ Yêu cầu kết nối nhóm</span>
                        </button>
                        <button type="button" title="Quét lại tin nhắn gần đây" onClick={() => toast('Chưa có tin nhắn/sự kiện mới. Hãy dán Webhook URL vào bot.zaloplatforms.com và tag @Bot trong nhóm, rồi bấm lại.', 'warning')}
                          className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg flex items-center gap-1 cursor-pointer transition-all disabled:opacity-50">
                          <RefreshCw size={11} /><span>Lấy gần đây</span>
                        </button>
                      </div>
                    </div>
                    <div className="relative flex items-center">
                      <input type="text" className={`${FIELD_INPUT} pr-9`} value={n.zalo_chat_id || ''} onChange={(e) => set({ zalo_chat_id: e.target.value })} placeholder="Nhập mã nhóm Zalo (hoặc bấm Yêu cầu kết nối nhóm)..." />
                      {n.zalo_chat_id && (
                        <button type="button" onClick={() => copy(n.zalo_chat_id, 'zl')} className="absolute right-2 p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 rounded transition-colors cursor-pointer" title="Sao chép Chat ID">
                          {copied === 'zl' ? <Check size={13} className="text-emerald-500" /> : <Copy size={13} />}
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              {/* Thanh lưu cuối */}
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 p-3.5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-xl">
                <div className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
                  {savedOk && <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1.5"><CheckCircle2 size={15} /><span>Lưu thành công</span></span>}
                  {!savedOk && dirty > 0 && (
                    <span className="text-amber-700 dark:text-amber-400 text-xs flex items-center gap-1.5"><AlertCircle size={14} className="shrink-0 text-amber-500" /><span>Bạn có các tùy chọn chưa được lưu.</span></span>
                  )}
                </div>
                <div className="flex items-center justify-end gap-2.5">
                  {dirty > 0 && dirtyBadge('hidden lg:inline-block max-w-[200px] truncate')}
                  {actionButtons}
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 lg:sticky lg:top-4 flex flex-col gap-3">
              <MessagePreview template={n.template} includeSnapshot={n.include_snapshot !== false} organizationName={n.tenant_config?.organization_name} />
            </div>
          </div>
        )}
      </div>
      <SoundsModal open={soundsOpen} onClose={() => setSoundsOpen(false)} sounds={sounds} onReload={() => soundsQ.refetch()} onUpload={upload} />
    </div>
  );
}
