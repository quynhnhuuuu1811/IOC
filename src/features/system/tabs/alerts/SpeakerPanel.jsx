// Sub-tab "Loa thông báo IP" (bản gốc: chunk Alerts — hàm cl + SpeakerVolumeSlider + speakerService).
import { useEffect, useMemo, useRef, useState } from 'react';
import { Layers, Loader2, Mic, Pencil, Plus, Radio, RefreshCw, Shield, Trash2, Volume2, VolumeX } from 'lucide-react';
import { api, listOf, unwrap, useApi } from '@/lib/api';
import { ConfirmDialog, toast } from '../../components/ui';
import { useOrgId } from '../../data';

const EVENTS = [
  { code: 'FIRE', label: 'Cháy / Khói (FIRE)' },
  { code: 'ZONE', label: 'Xâm nhập vùng cấm (ZONE)' },
  { code: 'PPE', label: 'Bảo hộ lao động (PPE)' },
  { code: 'PLATE', label: 'Biển số / Phương tiện (PLATE)' },
  { code: 'DEFAULT', label: 'Mặc định (DEFAULT)' },
];
const FAIL = 'Thao tác với loa IP thất bại';
const errMsg = (e) => e?.data?.message || e?.data?.error || e?.message || FAIL;
const toId = (v) => {
  if (typeof v === 'number' && Number.isFinite(v)) return v;
  const s = String(v ?? '').trim();
  if (!s) return '';
  if (/^\d+$/.test(s) && Number.isSafeInteger(Number(s))) return Number(s);
  return s;
};
const spkName = (s) => s.name || s.device_name || s.code;
const isMuted = (r) => r?.reason === 'volume_muted' || (Array.isArray(r?.results) && r.results.length > 0 && r.results.every((x) => x?.reason === 'volume_muted'));

const INPUT = 'h-9 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-800 dark:text-slate-100';
const CARD = 'p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/60 dark:bg-slate-900/40';
const TABLE_WRAP = 'overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-700';
const HEAD_TR = 'bg-slate-50 dark:bg-slate-800/70 text-slate-600 dark:text-slate-300 border-b border-slate-200 dark:border-slate-700';
const TH = 'py-2.5 px-3 font-semibold';
const ROW = 'bg-white dark:bg-transparent hover:bg-slate-50/70 dark:hover:bg-slate-800/40';
const EMPTY_TD = 'py-6 text-center text-[12.25px] text-slate-500 dark:text-slate-400';
const BTN_OUTLINE = 'border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800';
const CHECK_LABEL = 'inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer';
const CHECK = 'w-3.5 h-3.5 rounded text-blue-600';

/* ---------- Âm lượng loa (SpeakerVolumeSlider) ---------- */
const VOL_KEY = 'vms_speaker_output_volume_percent';
const VOL_EVT = 'vms:speaker-output-volume';
const clampVol = (v) => {
  if (v == null || v === '' || typeof v === 'boolean') return 100;
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(100, Math.max(0, Math.round(n))) : 100;
};
const readVol = () => { try { const v = localStorage.getItem(VOL_KEY); return v == null || v === '' ? 100 : clampVol(v); } catch { return 100; } };

function useSpeakerVolume() {
  const [percent, setPercent] = useState(readVol);
  const last = useRef(percent > 0 ? percent : 100);
  useEffect(() => {
    const h = (e) => { const v = clampVol(e?.detail); if (v > 0) last.current = v; setPercent(v); };
    window.addEventListener(VOL_EVT, h);
    return () => window.removeEventListener(VOL_EVT, h);
  }, []);
  const setVolume = (v) => {
    const n = clampVol(v);
    try { localStorage.setItem(VOL_KEY, String(n)); } catch { /* bỏ qua */ }
    window.dispatchEvent(new CustomEvent(VOL_EVT, { detail: n }));
    if (n > 0) last.current = n;
    setPercent(n);
    return n;
  };
  const toggleMute = () => (percent <= 0 ? setVolume(last.current || 100) : ((last.current = percent), setVolume(0)));
  return { percent, setVolume, toggleMute };
}

function SpeakerVolumeSlider({ disabled = false, target = null }) {
  const { percent, setVolume, toggleMute } = useSpeakerVolume();
  const muted = percent <= 0;
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const timer = useRef(null);
  const key = JSON.stringify(target);
  useEffect(() => { setFailed(false); setBusy(false); return () => clearTimeout(timer.current); }, [key, disabled]);
  const push = (v) => {
    clearTimeout(timer.current);
    if (disabled || !target) return;
    setFailed(false);
    timer.current = setTimeout(async () => {
      setBusy(true);
      try {
        const r = await api.post('/speakers/batch/volume', { ...JSON.parse(key), volume: v });
        if (!r?.updated) throw new Error('volume_not_applied');
      } catch { setFailed(true); } finally { setBusy(false); }
    }, 250);
  };
  const change = (v) => push(setVolume(v));
  return (
    <>
      <div data-testid="speaker-output-volume-row" aria-busy={busy} className="flex items-center gap-2 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900">
        <button type="button" disabled={disabled} onClick={() => push(toggleMute())} title={muted ? 'Bật tiếng loa' : 'Tắt tiếng loa'} aria-label={muted ? 'Bật tiếng loa' : 'Tắt tiếng loa'}
          className={`w-6 h-6 rounded-md flex items-center justify-center shrink-0 transition-colors cursor-pointer disabled:opacity-50 ${muted ? 'text-red-500 dark:text-red-400 bg-red-50 dark:bg-red-950/40' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800'}`}>
          {muted ? <VolumeX size={13} /> : <Volume2 size={13} />}
        </button>
        <span className="text-[11px] font-medium shrink-0 text-slate-600 dark:text-slate-300">Âm lượng loa</span>
        <input type="range" min={0} max={100} step={5} value={percent} disabled={disabled} onChange={(e) => change(e.target.value)} aria-label="Âm lượng loa"
          className="flex-1 min-w-0 h-1.5 accent-sky-600 dark:accent-sky-400 cursor-pointer disabled:opacity-50" />
        <button type="button" disabled={disabled} onClick={() => change(100)} title="Đặt lại 100%" aria-label="Đặt lại 100%"
          className={`min-w-10 h-5 px-1 rounded text-[11px] font-mono font-semibold text-right shrink-0 transition-colors cursor-pointer disabled:opacity-50 ${muted ? 'text-red-600 dark:text-red-400' : 'text-slate-700 dark:text-slate-200 hover:text-sky-600 dark:hover:text-sky-400'}`}>
          {percent}%
        </button>
      </div>
      {failed && <p role="alert" className="text-xs text-red-600 dark:text-red-400">{FAIL}</p>}
    </>
  );
}

/* ---------- Panel ---------- */
const EMPTY_GROUP = { name: '', code: '', multicast_endpoint: '', speaker_ids: [] };
const EMPTY_GRANT = { user_id: '', can_view: true, can_play_audio: true, can_ptt: false, can_broadcast_all: false, restrict_allowed: false, allowed_speaker_ids: [], restrict_ptt: false, ptt_speaker_ids: [] };

function InnerTab({ id, active, onClick, icon: Icon, children }) {
  return (
    <button type="button" data-testid={`speaker-panel-tab-${id}`} onClick={() => onClick(id)}
      className={`h-7 px-2.5 rounded-md text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer ${active === id ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs' : 'text-slate-600 dark:text-slate-300'}`}>
      <Icon size={13} /><span>{children}</span>
    </button>
  );
}

export default function SpeakerPanel() {
  const orgId = useOrgId();
  const scope = useMemo(() => (orgId ? { organization_id: orgId } : {}), [orgId]);
  const optQ = useApi('/speakers/options', scope);
  const opts = unwrap(optQ.data) || {};
  const canManage = !!opts.canManage;
  const groupsQ = useApi('/speakers/groups', scope, { enabled: canManage });
  const usersQ = useApi('/speakers/org-users', scope, { enabled: canManage });
  const grantsQ = useApi('/speakers/user-grants', scope, { enabled: canManage });

  const speakers = Array.isArray(opts.speakers) ? opts.speakers : [];
  const cameras = Array.isArray(opts.cameras) ? opts.cameras : [];
  const activeState = opts.active_state || {};
  const assignedByCamera = opts.assignedByCamera || {};
  const canPlay = opts.canPlayAudio ?? opts.canOperate !== false;
  const canPtt = opts.canPtt ?? opts.canOperate !== false;
  const canBroadcastAll = opts.canBroadcastAll ?? opts.canOperate !== false;
  const groupsFromGroupsApi = groupsQ.data ? listOf(groupsQ.data) : null;
  const groups = groupsFromGroupsApi ?? (Array.isArray(opts.groups) ? opts.groups : []);
  const users = listOf(usersQ.data);
  const grants = listOf(grantsQ.data);
  const loading = optQ.isFetching || groupsQ.isFetching || usersQ.isFetching || grantsQ.isFetching;

  const [tab, setTab] = useState('devices');
  const [speakerId, setSpeakerId] = useState('');
  const [cameraId, setCameraId] = useState('');
  const [eventType, setEventType] = useState('FIRE');
  const [times, setTimes] = useState(2);
  const [playing, setPlaying] = useState(false);
  const { percent } = useSpeakerVolume();

  const [editingGroup, setEditingGroup] = useState(null);
  const [groupForm, setGroupForm] = useState(EMPTY_GROUP);
  const [savingGroup, setSavingGroup] = useState(false);
  const [grantForm, setGrantForm] = useState(EMPTY_GRANT);
  const [savingGrant, setSavingGrant] = useState(false);
  const [confirm, setConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (speakerId && !speakers.some((s) => String(s.id) === String(speakerId))) setSpeakerId('');
  }, [speakers, speakerId]);

  const nameById = useMemo(() => {
    const m = new Map();
    speakers.forEach((s) => m.set(String(s.id), s.name || s.device_name || s.code || `#${s.id}`));
    return m;
  }, [speakers]);
  const scopeLabel = (ids, restricted = true) => (!restricted || !Array.isArray(ids) ? 'Tất cả trong phạm vi' : ids.length === 0 ? 'Không cấp' : ids.map((i) => nameById.get(String(i)) || `#${i}`).join(', '));

  const refresh = () => { optQ.refetch(); if (canManage) { groupsQ.refetch(); usersQ.refetch(); grantsQ.refetch(); } };

  const notifyPlay = (r, okMsg = 'Đã gửi lệnh phát cảnh báo tới loa') => {
    if (isMuted(r)) return toast('Âm lượng loa đang tắt (0%). Tăng âm lượng rồi phát lại.', 'warning');
    if (r?.browserSoundUrl) { try { new Audio(r.browserSoundUrl).play().catch(() => {}); } catch { /* bỏ qua */ } }
    if (r?.played) toast(r?.message || okMsg, 'success');
    else if (r?.deduplicated) toast(r?.message || 'Loa vừa phát cảnh báo (đang trong thời gian chờ)', 'info');
    else toast(r?.error || r?.message || FAIL, 'warning');
  };
  const testPlay = async () => {
    if (!speakerId && !cameraId) return;
    setPlaying(true);
    try {
      const r = await api.post('/speakers/test-alert', { speaker_id: speakerId ? toId(speakerId) : undefined, camera_id: cameraId ? toId(cameraId) : undefined, event_type: eventType, times: Number(times) || 1, volume: percent, ...scope });
      notifyPlay(r); refresh();
    } catch (e) { toast(errMsg(e), 'error'); } finally { setPlaying(false); }
  };
  const stopOne = async (id) => {
    if (!id) return;
    try { await api.post(`/speakers/${encodeURIComponent(String(id).trim())}/stop`, { reason: 'alerts_panel_stop', ...scope }); toast('Đã dừng phát còi trên loa', 'success'); refresh(); } catch (e) { toast(errMsg(e), 'error'); }
  };
  const batchPlay = async (mode, extra = {}) => {
    setPlaying(true);
    try { notifyPlay(await api.post('/speakers/batch/play', { mode, event_type: eventType, times: Number(times) || 1, volume: percent, ...scope, ...extra })); refresh(); }
    catch (e) { toast(errMsg(e), 'error'); } finally { setPlaying(false); }
  };
  const batchStop = async (mode, extra = {}) => {
    try { await api.post('/speakers/batch/stop', { mode, ...scope, ...extra }); toast('Đã dừng phát còi trên loa', 'success'); refresh(); } catch (e) { toast(errMsg(e), 'error'); }
  };
  const ptt = () => toast('Không thể kết nối đàm thoại tới loa IP.', 'warning');

  const resetGroup = () => { setEditingGroup(null); setGroupForm(EMPTY_GROUP); };
  const submitGroup = async (e) => {
    e.preventDefault();
    if (!groupForm.name.trim()) return;
    setSavingGroup(true);
    try {
      const body = { name: groupForm.name.trim(), code: groupForm.code.trim() || undefined, multicast_endpoint: groupForm.multicast_endpoint.trim() || null, speaker_ids: groupForm.speaker_ids.map(toId).filter((x) => x !== ''), ...scope };
      if (editingGroup) await api.put(`/speakers/groups/${encodeURIComponent(String(editingGroup))}`, body);
      else await api.post('/speakers/groups', body);
      toast('Đã lưu cụm loa', 'success'); resetGroup(); refresh();
    } catch (err) { toast(errMsg(err), 'error'); } finally { setSavingGroup(false); }
  };
  const editGroup = (g) => {
    setEditingGroup(g.id);
    setGroupForm({ name: g.name || '', code: g.code || '', multicast_endpoint: g.multicast_endpoint || '', speaker_ids: Array.isArray(g.speaker_ids) ? g.speaker_ids.map(toId).filter((x) => x !== '') : [] });
  };

  const pickUser = (uid) => {
    const id = String(uid || '');
    const g = grants.find((x) => String(x.user_id) === id);
    if (!g) return setGrantForm({ ...EMPTY_GRANT, user_id: id });
    const ra = g.restrict_devices !== undefined ? !!g.restrict_devices : Array.isArray(g.allowed_speaker_ids) && g.allowed_speaker_ids.length > 0;
    const rp = g.restrict_ptt !== undefined ? !!g.restrict_ptt : Array.isArray(g.ptt_speaker_ids) && g.ptt_speaker_ids.length > 0;
    setGrantForm({
      user_id: id, can_view: !!g.can_view, can_play_audio: !!g.can_play_audio, can_ptt: !!g.can_ptt, can_broadcast_all: !!g.can_broadcast_all,
      restrict_allowed: ra, allowed_speaker_ids: (g.allowed_speaker_ids || []).map(toId).filter((x) => x !== ''),
      restrict_ptt: rp, ptt_speaker_ids: (g.ptt_speaker_ids || []).map(toId).filter((x) => x !== ''),
    });
  };
  const submitGrant = async (e) => {
    e.preventDefault();
    const uid = toId(grantForm.user_id);
    if (!uid) return;
    setSavingGrant(true);
    try {
      const u = users.find((x) => String(x.id) === String(uid));
      await api.put(`/speakers/user-grants/${encodeURIComponent(String(uid))}`, {
        username: u?.username || undefined, can_view: !!grantForm.can_view, can_play_audio: !!grantForm.can_play_audio, can_ptt: !!grantForm.can_ptt, can_broadcast_all: !!grantForm.can_broadcast_all,
        restrict_devices: !!grantForm.restrict_allowed, restrict_ptt: !!grantForm.restrict_ptt,
        allowed_speaker_ids: grantForm.restrict_allowed ? grantForm.allowed_speaker_ids.map(toId).filter((x) => x !== '') : null,
        ptt_speaker_ids: grantForm.restrict_ptt ? grantForm.ptt_speaker_ids.map(toId).filter((x) => x !== '') : null,
        ...scope,
      });
      toast('Đã lưu phân quyền loa cho tài khoản', 'success');
      window.dispatchEvent(new CustomEvent('vms:speaker_grants_updated'));
      refresh();
    } catch (err) { toast(errMsg(err), 'error'); } finally { setSavingGrant(false); }
  };

  const doDelete = async () => {
    if (!confirm || deleting) return;
    setDeleting(true);
    try {
      if (confirm.kind === 'group') {
        await api.del(`/speakers/groups/${encodeURIComponent(String(confirm.id))}`);
        toast('Đã xóa cụm loa', 'success');
        if (String(editingGroup) === String(confirm.id)) resetGroup();
      } else {
        await api.del(`/speakers/user-grants/${encodeURIComponent(String(confirm.id))}`);
        toast('Đã xóa cấu hình riêng của tài khoản', 'success');
        window.dispatchEvent(new CustomEvent('vms:speaker_grants_updated'));
        if (String(grantForm.user_id) === String(confirm.id)) setGrantForm(EMPTY_GRANT);
      }
      setConfirm(null); refresh();
    } catch (err) { toast(errMsg(err), 'error'); } finally { setDeleting(false); }
  };

  const volTarget = speakerId || (assignedByCamera[cameraId] || []).length
    ? { mode: 'selected', speaker_ids: speakerId ? [speakerId] : assignedByCamera[cameraId].map((s) => s.id), ...scope }
    : null;
  const toggleIn = (list, id) => (list.some((x) => String(x) === String(id)) ? list.filter((x) => String(x) !== String(id)) : [...list, id]);

  return (
    <div className="flex flex-col gap-4" data-testid="alerts-speaker-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-2 text-sm font-bold text-slate-800 dark:text-slate-100 mr-2">
            <Volume2 size={17} className="text-blue-600 dark:text-blue-400" />
            <span>Kiểm tra &amp; Điều khiển Loa thông báo IP</span>
          </div>
          {canManage && (
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">
              <InnerTab id="devices" active={tab} onClick={setTab} icon={Volume2}>Thiết bị &amp; Phát thử</InnerTab>
              <InnerTab id="groups" active={tab} onClick={setTab} icon={Layers}>Cụm loa</InnerTab>
              <InnerTab id="permissions" active={tab} onClick={setTab} icon={Shield}>Phân quyền loa</InnerTab>
            </div>
          )}
        </div>
        <div className="flex items-center gap-2">
          {speakers.length > 1 && (
            <button type="button" onClick={ptt} className="h-8 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
              <Radio size={13} /><span>Phát đa loa / Cụm</span>
            </button>
          )}
          {canBroadcastAll && canPlay && speakers.length > 1 && (
            <>
              <button type="button" disabled={playing} onClick={() => batchPlay('all')} className="h-8 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                <Volume2 size={13} /><span>Báo tất cả</span>
              </button>
              <button type="button" onClick={() => batchStop('all')} className={`h-8 px-2.5 rounded-lg ${BTN_OUTLINE} hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer`}>
                <VolumeX size={13} /><span>Tắt tất cả</span>
              </button>
            </>
          )}
          <button type="button" onClick={refresh} disabled={loading} className={`h-8 px-2.5 rounded-lg ${BTN_OUTLINE} hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1.5 cursor-pointer`}>
            <RefreshCw size={13} className={loading ? 'animate-spin' : ''} /><span>Làm mới</span>
          </button>
        </div>
      </div>

      {tab === 'devices' && (
        <>
          <div className={CARD}>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 items-end">
              <select value={speakerId} onChange={(e) => setSpeakerId(e.target.value)} aria-label="Chọn loa IP" className={INPUT}>
                <option value="">Chọn loa IP</option>
                {speakers.map((s) => <option key={s.id} value={String(s.id)}>{spkName(s)}</option>)}
              </select>
              <select value={cameraId} onChange={(e) => setCameraId(e.target.value)} aria-label="Tất cả / Không chọn camera" className={INPUT}>
                <option value="">Tất cả / Không chọn camera</option>
                {cameras.map((c) => <option key={c.id} value={String(c.id)}>{c.name || c.code}</option>)}
              </select>
              <select value={eventType} onChange={(e) => setEventType(e.target.value)} className={INPUT}>
                {EVENTS.map((ev) => <option key={ev.code} value={ev.code}>{ev.label}</option>)}
              </select>
              <input type="number" min={1} max={5} value={times} onChange={(e) => setTimes(Math.max(1, Math.min(5, Number(e.target.value) || 1)))} aria-label="Số lần lặp lại (1 - 5)" className={INPUT} />
              <div className="flex items-center gap-2">
                <button type="button" data-testid="alerts-speaker-test-btn" disabled={playing || !canPlay || (!speakerId && !cameraId)} onClick={testPlay}
                  className="flex-1 h-9 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer">
                  {playing ? <Loader2 size={14} className="animate-spin" /> : <Volume2 size={14} />}<span>Phát thử</span>
                </button>
                {speakerId && canPlay && (
                  <button type="button" onClick={() => stopOne(speakerId)} title="Tắt còi" className={`h-9 px-2.5 rounded-lg ${BTN_OUTLINE} hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer`}>
                    <VolumeX size={14} /><span>Tắt còi</span>
                  </button>
                )}
              </div>
            </div>
            <div className="mt-3"><SpeakerVolumeSlider disabled={!canPlay} target={volTarget} /></div>
          </div>
          <div className={TABLE_WRAP}>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className={HEAD_TR}>
                  <th className={TH}>Loa thông báo IP</th><th className={TH}>Giao thức</th><th className={TH}>Đàm thoại</th>
                  <th className={TH}>Camera gán</th><th className={TH}>Trạng thái</th><th className={`${TH} text-right`}>Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {speakers.length === 0 ? (
                  <tr><td colSpan={6} className={EMPTY_TD}>{optQ.isFetching ? 'Đang tải danh sách loa...' : 'Chưa có loa IP khả dụng'}</td></tr>
                ) : speakers.map((s) => {
                  const st = activeState[String(s.id)] || s.runtime_state || {};
                  const busy = !!st.is_ptt_busy;
                  const alerting = !!st.is_playing_alert;
                  const online = String(s.status || '').toUpperCase() !== 'OFFLINE' && s.enabled !== false;
                  const camCount = Array.isArray(s.cameraIds) ? s.cameraIds.length : 0;
                  const canTalk = canPtt && s?.permissions?.can_ptt !== false;
                  const canPlayThis = canPlay && s?.permissions?.can_play_audio !== false;
                  return (
                    <tr key={s.id} className={ROW}>
                      <td className="py-2.5 px-3 font-medium text-slate-800 dark:text-slate-100">
                        <div>{spkName(s)}</div>
                        {s.location && <div className="text-[11px] text-slate-500 dark:text-slate-400">{s.location}</div>}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">{s.driver || 'FANVIL_XML'}</td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">{s.talkbackMode || 'BACKEND_PTT_STREAM'}</td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{camCount}</td>
                      <td className="py-2.5 px-3">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold ${busy ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300' : alerting ? 'bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-300' : online ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
                          {busy ? 'Đang bận' : alerting ? 'Đang phát còi' : online ? 'Trực tuyến' : 'Ngoại tuyến'}
                        </span>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button type="button" disabled={!canTalk && !canPlayThis} onClick={ptt} className="h-7 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 disabled:opacity-40 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer">
                            <Mic size={12} /><span>Nói qua loa</span>
                          </button>
                          <button type="button" disabled={!canPlayThis} onClick={() => stopOne(s.id)} className={`h-7 px-2 rounded-lg ${BTN_OUTLINE} hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-40 text-[11px] font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer`}>
                            <VolumeX size={12} /><span>Tắt còi</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {tab === 'groups' && canManage && (
        <div className="flex flex-col gap-4">
          <form onSubmit={submitGroup} className={`${CARD} flex flex-col gap-3`}>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input type="text" required value={groupForm.name} onChange={(e) => setGroupForm((f) => ({ ...f, name: e.target.value }))} placeholder="Tên cụm loa" className={INPUT} />
              <input type="text" value={groupForm.code} onChange={(e) => setGroupForm((f) => ({ ...f, code: e.target.value }))} placeholder="Mã cụm" className={INPUT} />
              <input type="text" value={groupForm.multicast_endpoint} onChange={(e) => setGroupForm((f) => ({ ...f, multicast_endpoint: e.target.value }))} placeholder="Nhập địa chỉ Multicast..." className={INPUT} />
            </div>
            <div className="flex flex-wrap gap-2">
              {speakers.map((s) => {
                const id = toId(s.id);
                const on = groupForm.speaker_ids.some((x) => String(x) === String(id));
                return (
                  <label key={s.id} className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer ${on ? 'border-blue-500 bg-blue-50 text-blue-800 dark:bg-blue-950/50 dark:text-blue-200' : 'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200'}`}>
                    <input type="checkbox" checked={on} onChange={() => setGroupForm((f) => ({ ...f, speaker_ids: toggleIn(f.speaker_ids, id) }))} className={CHECK} />
                    <span>{spkName(s)}</span>
                  </label>
                );
              })}
            </div>
            <div className="flex items-center justify-end gap-2">
              {editingGroup && (
                <button type="button" onClick={resetGroup} className={`h-8 px-3 rounded-lg ${BTN_OUTLINE} text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer`}>Hủy</button>
              )}
              <button type="submit" disabled={savingGroup || !groupForm.name.trim()} className="h-8 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                {savingGroup ? <Loader2 size={13} className="animate-spin" /> : <Plus size={13} />}<span>{editingGroup ? 'Cập nhật cụm' : 'Tạo cụm loa'}</span>
              </button>
            </div>
          </form>
          <div className={TABLE_WRAP}>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className={HEAD_TR}>
                  <th className={TH}>Cụm loa</th><th className={TH}>Mã cụm</th><th className={TH}>Số loa</th><th className={TH}>Multicast</th><th className={`${TH} text-right`}>Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {groups.length === 0 ? (
                  <tr><td colSpan={5} className={EMPTY_TD}>Chưa có cụm loa</td></tr>
                ) : groups.map((g) => (
                  <tr key={g.id} className={ROW}>
                    <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-100">{g.name}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">{g.code}</td>
                    <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{scopeLabel(g.speaker_ids || [])}</td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-slate-600 dark:text-slate-300">{g.multicast_endpoint || '—'}</td>
                    <td className="py-2.5 px-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button type="button" onClick={ptt} className="h-7 px-2.5 rounded-lg bg-sky-600 hover:bg-sky-700 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer">
                          <Mic size={12} /><span>Nói qua loa</span>
                        </button>
                        <button type="button" onClick={() => batchPlay('group', { group_id: g.id })} className="h-7 px-2.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer">
                          <Volume2 size={12} /><span>Phát cảnh báo</span>
                        </button>
                        <button type="button" onClick={() => batchStop('group', { group_id: g.id })} title="Tắt còi" aria-label="Tắt còi" className={`h-7 px-2 rounded-lg ${BTN_OUTLINE} text-[11px] font-medium text-slate-700 dark:text-slate-200 inline-flex items-center gap-1 cursor-pointer`}>
                          <VolumeX size={12} />
                        </button>
                        <button type="button" onClick={() => editGroup(g)} title="Sửa" aria-label="Sửa" className={`h-7 px-2 rounded-lg ${BTN_OUTLINE} text-slate-700 dark:text-slate-200 inline-flex items-center cursor-pointer`}>
                          <Pencil size={12} />
                        </button>
                        <button type="button" onClick={() => setConfirm({ kind: 'group', id: g.id, label: g.name || g.code || `#${g.id}` })} title="Xóa" aria-label="Xóa" className="h-7 px-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 text-red-600 dark:text-red-400 inline-flex items-center cursor-pointer">
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'permissions' && canManage && (
        <div className="flex flex-col gap-4">
          <form onSubmit={submitGrant} className={`${CARD} flex flex-col gap-3`}>
            <div className="flex flex-wrap items-center gap-3">
              <select required value={grantForm.user_id} onChange={(e) => pickUser(e.target.value)} aria-label="Chọn tài khoản phân quyền" className={`${INPUT} min-w-[240px]`}>
                <option value="">Chọn tài khoản phân quyền</option>
                {users.map((u) => <option key={u.id} value={String(u.id)}>{u.full_name ? `${u.full_name} (${u.username})` : u.username}</option>)}
              </select>
              {[['can_view', 'Xem loa'], ['can_play_audio', 'Phát âm thanh (.mp3)'], ['can_ptt', 'Nói Micro (PTT)'], ['can_broadcast_all', 'Cụm loa / Báo tất cả']].map(([k, label]) => (
                <label key={k} className={CHECK_LABEL}>
                  <input type="checkbox" checked={grantForm[k]} onChange={(e) => setGrantForm((f) => ({ ...f, [k]: e.target.checked }))} className={CHECK} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-1 border-t border-slate-200/70 dark:border-slate-800">
              {[['restrict_allowed', 'Chỉ cho phép xem/phát loa chỉ định'], ['restrict_ptt', 'Chỉ cho phép nói Mic trên loa chỉ định']].map(([k, label]) => (
                <label key={k} className={CHECK_LABEL}>
                  <input type="checkbox" checked={grantForm[k]} onChange={(e) => setGrantForm((f) => ({ ...f, [k]: e.target.checked }))} className={CHECK} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
            {(grantForm.restrict_allowed || grantForm.restrict_ptt) && speakers.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                {speakers.map((s) => {
                  const id = toId(s.id);
                  const view = grantForm.allowed_speaker_ids.some((x) => String(x) === String(id));
                  const mic = grantForm.ptt_speaker_ids.some((x) => String(x) === String(id));
                  return (
                    <div key={s.id} className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 flex items-center justify-between gap-2 text-xs">
                      <span className="font-medium text-slate-800 dark:text-slate-100 truncate">{spkName(s)}</span>
                      <div className="flex items-center gap-2.5 shrink-0">
                        {grantForm.restrict_allowed && (
                          <label className="inline-flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 cursor-pointer">
                            <input type="checkbox" checked={view} onChange={() => setGrantForm((f) => ({ ...f, allowed_speaker_ids: toggleIn(f.allowed_speaker_ids, id) }))} className={CHECK} />
                            <span>Xem loa</span>
                          </label>
                        )}
                        {grantForm.restrict_ptt && (
                          <label className="inline-flex items-center gap-1 text-[11px] text-sky-700 dark:text-sky-300 font-semibold cursor-pointer">
                            <input type="checkbox" checked={mic} onChange={() => setGrantForm((f) => ({ ...f, ptt_speaker_ids: toggleIn(f.ptt_speaker_ids, id) }))} className="w-3.5 h-3.5 rounded text-sky-600" />
                            <span>Mic</span>
                          </label>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            <div className="flex items-center justify-end gap-2">
              <button type="submit" disabled={savingGrant || !grantForm.user_id} className="h-8 px-3.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer">
                {savingGrant && <Loader2 size={13} className="animate-spin" />}<span>Lưu</span>
              </button>
            </div>
          </form>
          <div className={TABLE_WRAP}>
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className={HEAD_TR}>
                  <th className={TH}>Tài khoản</th><th className={TH}>Quyền thao tác</th><th className={TH}>Loa được xem / phát</th><th className={TH}>Loa được nói Mic</th><th className={`${TH} text-right`}>Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {grants.length === 0 ? (
                  <tr><td colSpan={5} className={EMPTY_TD}>Chưa có phân quyền riêng theo tài khoản</td></tr>
                ) : grants.map((g) => {
                  const u = users.find((x) => String(x.id) === String(g.user_id));
                  const label = u?.full_name ? `${u.full_name} (${u.username})` : g.username || `#${g.user_id}`;
                  const ra = g.restrict_devices !== undefined ? !!g.restrict_devices : Array.isArray(g.allowed_speaker_ids) && g.allowed_speaker_ids.length > 0;
                  const rp = g.restrict_ptt !== undefined ? !!g.restrict_ptt : Array.isArray(g.ptt_speaker_ids) && g.ptt_speaker_ids.length > 0;
                  return (
                    <tr key={g.user_id} className={ROW}>
                      <td className="py-2.5 px-3 font-semibold text-slate-800 dark:text-slate-100">{label}</td>
                      <td className="py-2.5 px-3">
                        <div className="flex flex-wrap gap-1">
                          {g.can_view && <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-[10px] font-semibold">Xem loa</span>}
                          {g.can_play_audio && <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 text-[10px] font-semibold">Phát âm thanh (.mp3)</span>}
                          {g.can_ptt && <span className="px-1.5 py-0.5 rounded bg-sky-100 text-sky-800 dark:bg-sky-950/60 dark:text-sky-300 text-[10px] font-semibold">Nói Micro (PTT)</span>}
                          {g.can_broadcast_all && <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 text-[10px] font-semibold">Cụm loa / Báo tất cả</span>}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{scopeLabel(g.allowed_speaker_ids, ra)}</td>
                      <td className="py-2.5 px-3 text-slate-700 dark:text-slate-300">{g.can_ptt ? scopeLabel(g.ptt_speaker_ids, rp) : 'Không cấp'}</td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button type="button" onClick={() => pickUser(g.user_id)} title="Sửa" aria-label="Sửa" className={`h-7 px-2 rounded-lg ${BTN_OUTLINE} text-slate-700 dark:text-slate-200 inline-flex items-center cursor-pointer`}>
                            <Pencil size={12} />
                          </button>
                          <button type="button" onClick={() => setConfirm({ kind: 'grant', id: g.user_id, label: g.full_name || g.username || `#${g.user_id}` })} title="Xóa" aria-label="Xóa" className="h-7 px-2 rounded-lg border border-red-200 dark:border-red-900/50 bg-red-50/70 dark:bg-red-950/30 text-red-600 dark:text-red-400 inline-flex items-center cursor-pointer">
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={!!confirm}
        title="Xác nhận xóa"
        description={confirm ? (confirm.kind === 'group' ? `Bạn có chắc chắn muốn xóa cụm loa "${confirm.label}"?` : `Bạn có chắc chắn muốn xóa quyền điều khiển loa của "${confirm.label}"?`) : ''}
        confirmLabel={deleting ? 'Đang xóa...' : 'Xóa'}
        loading={deleting}
        onConfirm={doDelete}
        onClose={() => { if (!deleting) setConfirm(null); }}
      />
    </div>
  );
}
