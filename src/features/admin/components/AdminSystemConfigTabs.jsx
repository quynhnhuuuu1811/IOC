// Các tab Xác thực, Thời tiết, Bảo trì của màn Cấu hình hệ thống.
import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { AlertTriangle, Building2, Clock, Copy, Eye, EyeOff, Globe2, KeyRound, Lock, MapPin, Navigation, RefreshCw, Save, Sun, UserPlus, Wrench } from 'lucide-react';
import { api, listOf, useApi } from '@/lib/api';
import { objOf } from './AdminKit';
import { BOX, Chip, INPUT, IconTile, OptionBtn, PeerSwitch, SaveBtn, TabHead } from './AdminSystemConfigUi';

const UM = '/user-management/system';
const errMsg = (e, d) => e?.body?.detail || e?.message || d;

/* ---------------- Xác thực & Google Sign-In ---------------- */
export function AuthTab({ flash }) {
  const q = useApi(`${UM}/auth-config`);
  const [s, setS] = useState({ reg: false, google: false, cid: '', secret: '', hasSecret: false });
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const load = (p) => setS({ reg: !!p.registration_enabled, google: !!p.google_auth_enabled, cid: p.google_client_id || '', secret: p.google_client_secret || '', hasSecret: !!p.has_secret });
  useEffect(() => { if (q.data) load(objOf(q.data)); }, [q.data]);
  const dis = q.isLoading || saving;

  const toggle = async (key, field, on, okOn, okOff) => {
    const prev = s[key]; setS((p) => ({ ...p, [key]: on }));
    try { await api.patch(`${UM}/auth-config`, { [field]: on }); flash(on ? okOn : okOff); }
    catch (e) { setS((p) => ({ ...p, [key]: prev })); flash(errMsg(e, 'Lỗi khi lưu cấu hình xác thực'), 'error'); }
  };
  const setReg = (on) => toggle('reg', 'registration_enabled', on, 'Đã bật chức năng đăng ký tài khoản mới', 'Đã tắt chức năng đăng ký tài khoản mới (Chỉ đăng nhập bằng tài khoản đã cấp)');
  const setGoogle = (on) => toggle('google', 'google_auth_enabled', on, 'Đã bật đăng nhập bằng Google', 'Đã tắt đăng nhập bằng Google');

  const submit = async (e) => {
    e.preventDefault();
    const cid = s.cid.trim();
    if (s.google && !cid) return flash('Vui lòng nhập Google Client ID khi bật đăng nhập Google', 'error');
    if (cid.length > 255) return flash('Google Client ID không được vượt quá 255 ký tự', 'error');
    if (s.secret.trim().length > 255) return flash('Google Client Secret không được vượt quá 255 ký tự', 'error');
    setSaving(true);
    try {
      const body = { registration_enabled: s.reg, google_auth_enabled: s.google, google_client_id: cid };
      if (s.secret && !s.secret.includes('...') && s.secret !== '********') body.google_client_secret = s.secret.trim();
      await api.patch(`${UM}/auth-config`, body);
      flash('Đã lưu cấu hình xác thực thành công!');
    } catch (err) { flash(errMsg(err, 'Lỗi khi lưu cấu hình xác thực'), 'error'); } finally { setSaving(false); }
  };

  return (
    <div className="flex flex-col gap-4 text-xs">
      <TabHead icon={KeyRound} title="Cấu hình Đăng ký & Xác thực Google">
        <Chip on={s.google} tone="emerald">Google {s.google ? 'Đã bật' : 'Đã tắt'}</Chip>
        <Chip on={s.reg}>Đăng ký {s.reg ? 'Đã bật' : 'Đã tắt'}</Chip>
      </TabHead>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className={clsx('flex flex-col gap-3', BOX)}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5"><IconTile icon={UserPlus} /><label htmlFor="reg-toggle" className="cursor-pointer text-xs font-semibold text-ink">Cho phép đăng ký tài khoản mới</label></div>
            <PeerSwitch id="reg-toggle" checked={s.reg} disabled={dis} onChange={setReg} />
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <OptionBtn active={!s.reg} icon={Lock} disabled={dis} onClick={() => setReg(false)}>Chỉ đăng nhập bằng tài khoản đã cấp</OptionBtn>
            <OptionBtn active={s.reg} icon={UserPlus} disabled={dis} onClick={() => setReg(true)}>Cho phép tạo tài khoản tại trang Login</OptionBtn>
          </div>
        </div>
        <div className={clsx('flex items-center justify-between', BOX)}>
          <div className="flex items-center gap-2.5"><IconTile icon={Globe2} tone="amber" /><label htmlFor="google-toggle" className="cursor-pointer text-xs font-semibold text-ink">Kích hoạt đăng nhập và đăng ký bằng Google</label></div>
          <PeerSwitch id="google-toggle" checked={s.google} disabled={dis} onChange={setGoogle} />
        </div>
        <div className={clsx('grid grid-cols-1 gap-3 pt-1 transition-opacity md:grid-cols-2', s.google ? 'opacity-100' : 'opacity-60')}>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="google-client-id" className="text-xs font-semibold text-ink-soft">Google Client ID</label>
            <input id="google-client-id" type="text" value={s.cid} onChange={(e) => setS((p) => ({ ...p, cid: e.target.value }))} disabled={dis} placeholder="xxxx-xxxxxxxx.apps.googleusercontent.com" className={clsx(INPUT, 'focus:ring-1 focus:ring-blue-500')} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="google-client-secret" className="flex items-center justify-between text-xs font-semibold text-ink-soft">
              <span>Google Client Secret</span>{s.hasSecret && <span className="text-2xs text-emerald-700 dark:text-emerald-400">Đã lưu trong CSDL</span>}
            </label>
            <div className="relative flex items-center">
              <input id="google-client-secret" type={show ? 'text' : 'password'} value={s.secret} onChange={(e) => setS((p) => ({ ...p, secret: e.target.value }))} disabled={dis}
                placeholder={s.hasSecret ? '••••••••••••••••' : 'Nhập Client Secret'} className={clsx(INPUT, 'pr-10 focus:ring-1 focus:ring-blue-500')} />
              <button type="button" onClick={() => setShow(!show)} aria-label="Ẩn hiện secret" className="absolute right-2.5 p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">{show ? <EyeOff size={14} /> : <Eye size={14} />}</button>
            </div>
          </div>
        </div>
        <div className="flex justify-end"><SaveBtn disabled={dis}><Save size={14} /><span>{saving ? 'Đang lưu...' : 'Lưu'}</span></SaveBtn></div>
      </form>
      <SessionTimeouts />
    </div>
  );
}

const TIMEOUTS = [['ssoSessionIdleTimeout', 'Thời hạn phiên SSO khi không hoạt động'], ['ssoSessionMaxLifespan', 'Thời hạn tối đa của phiên SSO'], ['accessTokenLifespan', 'Thời hạn access token']];

function SessionTimeouts() {
  const q = useApi(`${UM}/session-timeouts`);
  const [v, setV] = useState({});
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);
  useEffect(() => { if (q.data) setV(objOf(q.data)); }, [q.data]);
  const submit = async (e) => {
    e.preventDefault();
    const t = Object.fromEntries(TIMEOUTS.map(([k]) => [k, Number(v[k])]));
    if (t.accessTokenLifespan > t.ssoSessionIdleTimeout || t.ssoSessionIdleTimeout > t.ssoSessionMaxLifespan) {
      return setMsg({ error: true, text: 'Thời hạn access token không được vượt quá thời hạn SSO khi không hoạt động. Thời hạn SSO khi không hoạt động không được vượt quá thời hạn tối đa.' });
    }
    setSaving(true); setMsg(null);
    try { await api.put(`${UM}/session-timeouts`, t); setMsg({ error: false, text: 'Đã lưu thời hạn phiên.' }); }
    catch { setMsg({ error: true, text: 'Không thể lưu thời hạn phiên.' }); } finally { setSaving(false); }
  };
  return (
    <section aria-labelledby="session-timeouts-heading" className={clsx('mt-2 flex flex-col gap-3', BOX)}>
      <div>
        <h2 id="session-timeouts-heading" className="flex items-center gap-2 text-base font-bold text-ink"><Clock size={16} className="text-blue-500" />Thời hạn phiên</h2>
        <p className="mt-1 text-xs text-ink-soft">Các giá trị áp dụng cho toàn hệ thống. Nhập thời gian tính bằng giây.</p>
      </div>
      {q.isLoading ? <div className="h-16 animate-pulse rounded-lg bg-bg-muted" /> : q.error ? (
        <div className="flex items-center gap-3 text-xs text-danger">Không thể tải thời hạn phiên.
          <button type="button" onClick={() => q.refetch()} className="rounded-lg border border-line bg-bg-card px-3 py-1.5 font-semibold text-ink hover:bg-bg-muted">Thử lại</button></div>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            {TIMEOUTS.map(([k, label]) => (
              <label key={k} className="flex flex-col gap-1.5">
                <span className="text-xs font-medium text-ink-soft">{label}</span>
                <input type="number" min={1} max={2147483647} step={1} required disabled={saving} value={v[k] ?? ''}
                  onChange={(e) => { const val = e.target.value; setV((p) => ({ ...p, [k]: val })); setMsg(null); }}
                  className={clsx(INPUT, 'h-9 focus:ring-1 focus:ring-blue-500')} />
              </label>
            ))}
          </div>
          <div><SaveBtn disabled={saving}>{saving ? 'Đang lưu...' : 'Lưu thời hạn phiên'}</SaveBtn></div>
        </form>
      )}
      {msg && <p role={msg.error ? 'alert' : 'status'} className={clsx('text-xs', msg.error ? 'text-danger' : 'text-success')}>{msg.text}</p>}
    </section>
  );
}

/* ---------------- Thời tiết & Khí tượng ---------------- */
const W_DEFAULT = { enabled: true, api_key: '', has_api_key: false, lat: '20.317133', lon: '106.558491', name: 'KCN Hưng Phú', short: 'Hưng Phú' };

export function WeatherTab({ flash }) {
  const q = useApi(`${UM}/weather-config`);
  const orgsQ = useApi('/user-management/organizations', { page: 1, page_size: 100 });
  const mapQ = useApi('/organization-features/weather-map');
  const [w, setW] = useState(W_DEFAULT);
  const [show, setShow] = useState(false);
  const [saving, setSaving] = useState(false);
  const [orgOn, setOrgOn] = useState({});
  const [pending, setPending] = useState(null);

  useEffect(() => {
    if (!q.data) return;
    const g = objOf(q.data);
    setW((p) => ({
      ...p, enabled: 'enabled' in g ? !!g.enabled : p.enabled, api_key: g.api_key || '', has_api_key: !!g.has_api_key,
      lat: g.default_lat != null ? String(g.default_lat) : p.lat, lon: g.default_lon != null ? String(g.default_lon) : p.lon,
      name: g.default_location_name || p.name, short: g.default_short_name || p.short,
    }));
  }, [q.data]);

  const orgs = useMemo(() => listOf(orgsQ.data).map((i) => ({ id: i.organization_id ?? i.id, name: i.name, code: i.code }))
    .filter((i) => i.id != null && Number(i.id) !== 0 && String(i.code || '').toUpperCase() !== 'SYSTEM'), [orgsQ.data]);
  useEffect(() => {
    const m = objOf(mapQ.data); const explicit = m.explicit || {};
    const off = new Set((m.default_disabled_org_ids || []).map(Number));
    const next = {};
    for (const o of orgs) {
      const k = String(o.id);
      next[o.id] = Object.prototype.hasOwnProperty.call(explicit, k) ? !!explicit[k] : !(off.has(Number(o.id)) || String(o.code || '').toLowerCase() === 'retail');
    }
    setOrgOn(next);
  }, [orgs, mapQ.data]);

  const toggleOrg = async (o, on) => {
    const prev = orgOn[o.id] !== false;
    setOrgOn((p) => ({ ...p, [o.id]: on })); setPending(o.id);
    try { await api.patch(`/organization-features/${o.id}`, { feature_key: 'weather', is_enabled: on }); flash(`Đã ${on ? 'bật' : 'tắt'} thời tiết Header cho ${o.name}`); }
    catch (e) { setOrgOn((p) => ({ ...p, [o.id]: prev })); flash(errMsg(e, 'Lỗi khi lưu cấu hình thời tiết'), 'error'); } finally { setPending(null); }
  };

  const submit = async (e) => {
    e.preventDefault();
    const lat = Number(w.lat); const lon = Number(w.lon);
    if (w.lat !== '' && (Number.isNaN(lat) || lat < -90 || lat > 90)) return flash('Vĩ độ (Latitude) phải nằm trong khoảng từ -90 đến 90', 'error');
    if (w.lon !== '' && (Number.isNaN(lon) || lon < -180 || lon > 180)) return flash('Kinh độ (Longitude) phải nằm trong khoảng từ -180 đến 180', 'error');
    if (w.name.trim().length > 255) return flash('Tên địa điểm không được vượt quá 255 ký tự', 'error');
    if (w.short.trim().length > 100) return flash('Tên hiển thị rút gọn không được vượt quá 100 ký tự', 'error');
    if (w.api_key.trim().length > 255) return flash('API Key không được vượt quá 255 ký tự', 'error');
    setSaving(true);
    try {
      const body = { enabled: w.enabled, default_lat: parseFloat(w.lat) || 20.317133, default_lon: parseFloat(w.lon) || 106.558491, default_location_name: w.name.trim(), default_short_name: w.short.trim() || w.name.trim() };
      if (w.api_key && !w.api_key.includes('...') && w.api_key !== '********') body.api_key = w.api_key.trim(); else if (w.api_key === '') body.api_key = '';
      await api.patch(`${UM}/weather-config`, body);
      flash('Đã lưu cấu hình thời tiết thành công!');
    } catch (err) { flash(errMsg(err, 'Lỗi khi lưu cấu hình thời tiết'), 'error'); } finally { setSaving(false); }
  };
  const dis = q.isLoading || saving;
  const set = (k) => (e) => setW((p) => ({ ...p, [k]: e.target.value }));
  const field = clsx(INPUT, 'focus:ring-1 focus:ring-amber-500');
  const lbl = 'flex items-center gap-1.5 text-xs font-semibold text-ink-soft';

  return (
    <div className="flex flex-col gap-4 text-xs">
      <TabHead icon={Sun} tone="amber" title="Cấu hình Dịch vụ Thời tiết & Khí tượng">
        <Chip on={w.enabled} tone="emerald">Thời tiết {w.enabled ? 'Đã bật' : 'Đã tắt'}</Chip>
        {w.has_api_key && <Chip on>API Key ✓</Chip>}
      </TabHead>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className={clsx('flex items-center justify-between', BOX)}>
          <div className="flex items-center gap-2.5"><IconTile icon={Sun} tone="amber" /><label htmlFor="weather-toggle" className="cursor-pointer text-xs font-semibold text-ink">Kích hoạt chức năng thời tiết trên toàn hệ thống</label></div>
          <PeerSwitch id="weather-toggle" tone="amber" checked={w.enabled} disabled={dis} onChange={(on) => setW((p) => ({ ...p, enabled: on }))} />
        </div>
        {orgs.length > 0 && (
          <div className={clsx('flex flex-col gap-3', BOX)}>
            <div className="flex items-center gap-2 border-b border-line pb-2"><Building2 size={14} className="text-amber-500" /><span className="text-xs font-semibold text-ink">Hiển thị Thời tiết trên Header theo Tổ chức</span></div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {orgs.map((o) => (
                <div key={o.id} className="flex items-center justify-between gap-2 rounded-lg border border-line bg-bg-muted px-3 py-2">
                  <div className="min-w-0 flex-1"><div className="truncate text-xs font-semibold text-ink">{o.name}</div><div className="truncate font-mono text-2xs text-ink-soft">{o.code}</div></div>
                  <PeerSwitch small tone="amber" label={`Thời tiết Header ${o.name}`} checked={orgOn[o.id] !== false} disabled={pending === o.id || !w.enabled} onChange={(on) => toggleOrg(o, on)} />
                </div>
              ))}
            </div>
          </div>
        )}
        <div className={clsx('flex flex-col gap-1.5', BOX)}>
          <label htmlFor="weather-api-key" className="flex items-center gap-2 text-xs font-semibold text-ink"><KeyRound size={14} className="text-amber-500" />API Key Thời tiết</label>
          <div className="relative flex items-center">
            <input id="weather-api-key" type={show ? 'text' : 'password'} value={w.api_key} disabled={dis} onChange={set('api_key')} placeholder="Nhập API key thời tiết (tùy chọn)..." className={clsx(field, 'pr-10')} />
            <button type="button" onClick={() => setShow(!show)} title={show ? 'Ẩn' : 'Hiển thị'} className="absolute right-2.5 p-1 text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100">{show ? <EyeOff size={14} /> : <Eye size={14} />}</button>
          </div>
        </div>
        <div className={clsx('flex flex-col gap-3', BOX)}>
          <div className="flex items-center gap-2 border-b border-line pb-2"><Navigation size={14} className="text-amber-500" /><span className="text-xs font-semibold text-ink">Tọa độ GPS Mặc định</span></div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5"><label htmlFor="w-lat" className={lbl}>Vĩ độ mặc định (Latitude)</label><input id="w-lat" type="number" step="any" value={w.lat} disabled={dis} onChange={set('lat')} placeholder="20.317133" className={field} /></div>
            <div className="flex flex-col gap-1.5"><label htmlFor="w-lon" className={lbl}>Kinh độ mặc định (Longitude)</label><input id="w-lon" type="number" step="any" value={w.lon} disabled={dis} onChange={set('lon')} placeholder="106.558491" className={field} /></div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5"><label htmlFor="w-name" className={lbl}><MapPin size={13} />Tên địa phương mặc định</label><input id="w-name" type="text" value={w.name} disabled={dis} onChange={set('name')} placeholder="Nhập tên khu vực..." className={field} /></div>
            <div className="flex flex-col gap-1.5"><label htmlFor="w-short" className={lbl}><MapPin size={13} />Tên rút gọn mặc định</label><input id="w-short" type="text" value={w.short} disabled={dis} onChange={set('short')} placeholder="Nhập tên hiển thị ngắn..." className={field} /></div>
          </div>
        </div>
        <div className="flex justify-end"><SaveBtn tone="amber" disabled={dis}><Save size={14} />{saving ? 'Đang lưu...' : 'Lưu cập nhật'}</SaveBtn></div>
      </form>
    </div>
  );
}

/* ---------------- Bảo trì hệ thống ---------------- */
const toLocalInput = (v) => { if (!v) return ''; const d = new Date(v); if (Number.isNaN(d.getTime())) return ''; const p = (n) => String(n).padStart(2, '0'); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`; };
const toIso = (v) => { if (!v) return null; const d = new Date(v); return Number.isNaN(d.getTime()) ? null : d.toISOString().replace(/\.\d{3}Z$/, 'Z'); };
const vnTime = (v) => { if (!v) return ''; const d = new Date(v); return Number.isNaN(d.getTime()) ? '' : d.toLocaleString('vi-VN'); };

export function MaintenanceTab({ flash }) {
  const q = useApi(`${UM}/maintenance`);
  const [saved, setSaved] = useState(false);
  const [m, setM] = useState({ enabled: false, title: '', message: '', eta: '', code: '', started_at: null, updated_at: null, updated_by: null });
  const [saving, setSaving] = useState(false);
  const [rotating, setRotating] = useState(false);
  const apply = (p) => {
    if (!p || typeof p !== 'object') return;
    setSaved(!!p.enabled);
    setM({ enabled: !!p.enabled, title: p.title || '', message: p.message || '', eta: toLocalInput(p.estimated_end_at), code: (p.enabled && p.access_code) || '', started_at: p.started_at || null, updated_at: p.updated_at || null, updated_by: p.updated_by || null });
  };
  useEffect(() => { if (q.data) apply(objOf(q.data)); }, [q.data]);
  const dis = q.isLoading || saving || rotating;

  const submit = async (e) => {
    e.preventDefault(); setSaving(true);
    try {
      const res = objOf(await api.patch(`${UM}/maintenance`, { enabled: m.enabled, title: m.title.trim(), message: m.message.trim(), estimated_end_at: toIso(m.eta) }));
      setSaved(m.enabled);
      if ('access_code' in res) apply({ ...res, enabled: m.enabled });
      flash(m.enabled ? 'Đã bật chế độ bảo trì — người dùng sẽ thấy trang bảo trì' : 'Đã tắt chế độ bảo trì — hệ thống hoạt động bình thường');
    } catch (err) { flash(errMsg(err, 'Lỗi khi lưu cấu hình bảo trì'), 'error'); } finally { setSaving(false); }
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(m.code); flash('Đã sao chép mã bảo trì'); } catch { flash('Không sao chép được, hãy ghi lại mã thủ công', 'error'); }
  };
  const rotate = async () => {
    setRotating(true);
    try { const res = objOf(await api.patch(`${UM}/maintenance`, { regenerate_access_code: true })); if (res.access_code) setM((p) => ({ ...p, code: res.access_code })); flash('Đã tạo mã bảo trì mới, mã cũ hết hiệu lực'); }
    catch (err) { flash(errMsg(err, 'Lỗi khi lưu cấu hình bảo trì'), 'error'); } finally { setRotating(false); }
  };
  const field = clsx(INPUT, 'focus:ring-1 focus:ring-amber-500');
  const set = (k) => (e) => setM((p) => ({ ...p, [k]: e.target.value }));
  const smallBtn = 'flex items-center gap-1.5 rounded-lg border border-line bg-white px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 disabled:opacity-60 dark:bg-[#0f172a] dark:hover:bg-slate-800';

  return (
    <div className="flex flex-col gap-4 text-xs">
      <TabHead icon={Wrench} tone="amber" title="Chế độ bảo trì hệ thống">
        <Chip on tone={saved ? 'amber' : 'emerald'}>{saved ? 'Đang bảo trì' : 'Hoạt động bình thường'}</Chip>
      </TabHead>
      <form onSubmit={submit} className="flex flex-col gap-4">
        <div className={clsx('flex items-center justify-between', BOX)}>
          <div className="flex items-center gap-2.5">
            <IconTile icon={Wrench} tone="amber" />
            <div className="flex flex-col gap-0.5">
              <label htmlFor="maintenance-toggle" className="cursor-pointer text-xs font-semibold text-ink">Bật chế độ bảo trì toàn hệ thống</label>
              <span className="text-2xs text-ink-soft">Mọi người dùng (trừ SuperAdmin) sẽ được chuyển sang trang bảo trì trong vòng 1 phút.</span>
            </div>
          </div>
          <PeerSwitch id="maintenance-toggle" tone="amber" checked={m.enabled} disabled={dis} onChange={(on) => setM((p) => ({ ...p, enabled: on }))} />
        </div>
        {m.enabled && !saved && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" /><span>Sau khi lưu, người dùng đang làm việc sẽ bị chặn truy cập. Chỉ SuperAdmin vẫn vào được hệ thống.</span>
          </div>
        )}
        {saved && m.code && (
          <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50/60 p-3 dark:border-amber-800 dark:bg-amber-950/20">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink"><KeyRound size={14} className="text-amber-600 dark:text-amber-400" />Mã bảo trì đăng nhập quản trị</div>
            <div className="flex flex-wrap items-center gap-2">
              <code className="select-all rounded-lg border border-line bg-white px-3 py-1.5 font-mono text-base tracking-widest dark:bg-[#0b1120]">{m.code}</code>
              <button type="button" onClick={copy} disabled={dis} className={smallBtn}><Copy size={13} /> Sao chép</button>
              <button type="button" onClick={rotate} disabled={dis} className={smallBtn}><RefreshCw size={13} className={rotating ? 'animate-spin' : ''} /> Tạo mã mới</button>
            </div>
            <span className="text-2xs text-ink-soft">Trong lúc bảo trì, vào /admin/login và nhập mã này để tới trang đăng nhập SuperAdmin. Hãy ghi lại mã trước khi đăng xuất.</span>
          </div>
        )}
        <div className={clsx('flex flex-col gap-3', BOX)}>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="maintenance-title" className="text-xs font-semibold text-ink-soft">Tiêu đề hiển thị</label>
            <input id="maintenance-title" type="text" maxLength={200} value={m.title} disabled={dis} onChange={set('title')} placeholder="Hệ thống đang bảo trì" className={field} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="maintenance-message" className="text-xs font-semibold text-ink-soft">Nội dung thông báo</label>
            <textarea id="maintenance-message" rows={3} maxLength={2000} value={m.message} disabled={dis} onChange={set('message')} placeholder="Chúng tôi đang nâng cấp hệ thống để phục vụ bạn tốt hơn. Vui lòng quay lại sau." className={clsx(field, 'resize-y')} />
          </div>
          <div className="flex flex-col gap-1.5 sm:max-w-xs">
            <label htmlFor="maintenance-eta" className="flex items-center gap-1.5 text-xs font-semibold text-ink-soft"><Clock size={12} />Dự kiến hoàn tất (tùy chọn)</label>
            <input id="maintenance-eta" type="datetime-local" value={m.eta} disabled={dis} onChange={set('eta')} className={field} />
          </div>
        </div>
        <div className="flex items-center justify-between gap-3">
          <span className="text-2xs text-ink-soft">
            {m.started_at && saved ? `Bắt đầu bảo trì lúc ${vnTime(m.started_at)}` : ''}
            {m.updated_by && m.updated_at ? ` · Cập nhật bởi ${m.updated_by} lúc ${vnTime(m.updated_at)}` : ''}
          </span>
          <SaveBtn tone="amber" disabled={dis} className="px-4"><Save size={14} />{saving ? 'Đang lưu...' : 'Lưu'}</SaveBtn>
        </div>
      </form>
    </div>
  );
}
