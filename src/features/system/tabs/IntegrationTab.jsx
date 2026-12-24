// Tab "Tích hợp & API" của /system (bản gốc: Integration). API Key + OAuth 2.0 Client, endpoint chia sẻ dữ liệu, tài liệu API.
import { useEffect, useMemo, useState } from 'react';
import { BookOpen, Check, Code2, Copy, FileJson, KeyRound, Plus, RefreshCw, Share2, ShieldCheck, Trash2, Zap } from 'lucide-react';
import { api, useApi, unwrap } from '@/lib/api';
import { toast, useCopy } from '../components/ui';
import { errMsg } from '../data';

const DEFAULT_SCOPES = ['events:read', 'cameras:read', 'alerts:read', 'iot:read', 'stats:read'].map((scope) => ({ scope }));
const BASE = '/api/v1';
const WS = '/ws';

const SHARE = [
  { method: 'POST', path: '/integration/oauth/token', scope: 'client_credentials', description: 'Cấp phát OAuth 2.0 Access Token (Bearer JWT) từ client_id & client_secret' },
  { method: 'GET', path: '/integration/share/events', scope: 'events:read', description: 'Chia sẻ sự kiện AI, trạng thái phân công, tiến độ và kết quả xử lý (JSON/REST)' },
  { method: 'GET', path: '/integration/share/cameras', scope: 'cameras:read', description: 'Chia sẻ danh sách camera, khu vực, tọa độ GIS và trạng thái kết nối (JSON/REST)' },
  { method: 'GET', path: '/integration/share/alerts', scope: 'alerts:read', description: 'Chia sẻ cảnh báo vận hành / an ninh và lịch sử điều phối xử lý (JSON/REST)' },
  { method: 'GET', path: '/integration/share/iot-devices', scope: 'iot:read', description: 'Chia sẻ danh sách thiết bị cảm biến IoT và trạng thái hoạt động (JSON/REST)' },
  { method: 'GET', path: '/integration/share/stats', scope: 'stats:read', description: 'Chia sẻ số liệu thống kê tổng hợp camera và sự kiện toàn khu (JSON/REST)' },
];

const DOCS = [
  { category: 'Cameras', endpoints: [
    ['GET', '/cameras', 'Nhận danh sách camera có bộ lọc (trạng thái, admin_area_id, giới hạn, bù)'],
    ['GET', '/cameras/counts', 'Nhận số liệu thống kê về camera (tổng cộng, trực tuyến, ngoại tuyến, ai_enabled)'],
    ['GET', '/cameras/:id', 'Nhận chi tiết camera theo ID'],
    ['GET', '/cameras/:id/stream', 'Nhận URL luồng camera (RTSP, WebRTC, HLS)'],
    ['POST', '/cameras', 'Tạo camera mới'],
    ['PUT', '/cameras/:id', 'Cập nhật thông tin camera'],
    ['DELETE', '/cameras/:id', 'Xóa camera'],
  ] },
  { category: 'Events', endpoints: [
    ['GET', '/events', 'Nhận các sự kiện AI bằng tính năng lọc (ai_module_id, camera_id, mức độ nghiêm trọng, từ, đến)'],
    ['GET', '/events/stats', 'Nhận số liệu thống kê sự kiện (tổng cộng, hôm nay, quan trọng, cảnh báo, theo Loại)'],
    ['POST', '/events/:id/assign', 'Giao việc xử lý sự kiện cho bộ phận/cá nhân và cập nhật tiến độ'],
    ['POST', '/events', 'Tạo sự kiện AI mới'],
  ] },
  { category: 'Areas', endpoints: [
    ['GET', '/areas', 'Lấy danh sách khu vực hành chính (loại, parent_id)'],
    ['GET', '/areas/:id', 'Nhận chi tiết khu vực theo ID'],
    ['POST', '/areas', 'Tạo khu vực hành chính mới'],
    ['PUT', '/areas/:id', 'Cập nhật thông tin khu vực'],
    ['DELETE', '/areas/:id', 'Xóa một khu vực'],
  ] },
  { category: 'AI Modules', endpoints: [
    ['GET', '/ai-modules', 'Nhận danh sách các mô-đun AI có số liệu thống kê'],
    ['GET', '/ai-modules/:id', 'Nhận chi tiết mô-đun AI theo ID'],
    ['PUT', '/ai-modules/:id', 'Cập nhật cấu hình mô-đun AI'],
  ] },
  { category: 'Dashboard', endpoints: [['GET', '/dashboard/summary', 'Nhận bản tóm tắt bảng điều khiển toàn diện']] },
  { category: 'Streaming', endpoints: [['POST', '/streams/sync-mediamtx', 'Đồng bộ hóa thủ công đường dẫn MediaMTX từ cơ sở dữ liệu']] },
  { category: 'Health', endpoints: [['GET', '/health', 'Kiểm tra tình trạng máy chủ và cơ sở dữ liệu']] },
];

const METHOD_COLOR = { GET: '#61affe', POST: '#49cc90', PUT: '#fca130', DELETE: '#f93e3e' };
const methodColor = (m) => METHOD_COLOR[m] || '#999';

const INFO_CARD = 'bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border rounded-xl p-4 flex items-center gap-4 transition-all duration-200 hover:shadow-[0_4px_12px_rgba(0,0,0,0.08)] hover:border-sky-500 dark:hover:border-ioc-accent';
const INFO_COPY = 'w-8 h-8 flex items-center justify-center bg-slate-50 dark:bg-ioc-panel2 border border-slate-200 dark:border-ioc-border rounded-md text-slate-600 dark:text-ioc-muted cursor-pointer transition-all duration-200 ease hover:bg-sky-50 dark:hover:bg-ioc-panel hover:border-ioc-accent hover:text-ioc-accent';
const CARD = 'bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border rounded-xl p-4 shadow-2xs flex flex-col gap-4';
const DOC_CARD = 'bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border rounded-xl p-4 md:p-4 shadow-2xs';
const DOC_H4 = 'flex items-center gap-2 m-0 mb-4 text-lg font-semibold text-slate-900 dark:text-ioc-text';
const PRE_STYLE = { fontSize: 14, lineHeight: '22.4px' };
const PRE = 'bg-[#1e1e1e] rounded-lg p-4 overflow-x-auto m-0 border border-slate-200/20 dark:border-ioc-border/60';
const CODE = 'font-mono text-xs md:text-sm leading-relaxed text-[#d4d4d4] whitespace-pre';
const H5 = 'm-0 mb-3 text-[15px] leading-[1.6] font-semibold text-slate-900 dark:text-ioc-text';
const SCOPE_TAG = 'px-1.5 py-0.2 rounded text-[10px] font-mono bg-slate-200/70 dark:bg-ioc-panel text-slate-700 dark:text-ioc-muted';

function InfoCard({ icon: Icon, iconBox, iconClass, label, value, copyKey, copied, onCopy }) {
  return (
    <div className={INFO_CARD}>
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${iconBox}`}><Icon size={24} className={iconClass} /></div>
      <div className="flex-1 min-w-0">
        <div className="text-xs text-slate-600 dark:text-ioc-muted mb-1">{label}</div>
        <div className="font-mono text-sm font-medium text-slate-900 dark:text-ioc-text break-all">{value}</div>
      </div>
      {copyKey && (
        <button type="button" className={INFO_COPY} onClick={() => onCopy(value, copyKey)} title="Sao chép URL">
          {copied === copyKey ? <Check size={18} className="text-emerald-500" /> : <Copy size={18} />}
        </button>
      )}
    </div>
  );
}

/** Khung tạo credential: ô tên + nút tạo + chip chọn scope */
function CreateForm({ value, onChange, placeholder, onSubmit, busy, label, btnClass, scopes, selected, onToggle, chipOn }) {
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2.5 p-3 rounded-lg bg-slate-50 dark:bg-ioc-panel2 border border-slate-200 dark:border-ioc-border">
      <div className="flex gap-2">
        <input type="text" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder}
          className="flex-1 h-9 px-3 rounded-lg border border-slate-200 dark:border-ioc-border bg-white dark:bg-ioc-panel text-xs text-slate-900 dark:text-ioc-text" />
        <button type="submit" disabled={busy} className={`h-9 px-3 rounded-lg ${btnClass} text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50 shrink-0`}>
          <Plus size={14} /><span>{label}</span>
        </button>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {scopes.map(({ scope }) => (
          <button key={scope} type="button" onClick={() => onToggle(scope)}
            className={`px-2 py-0.5 rounded text-[11px] leading-[1.6] font-mono border transition cursor-pointer ${selected.includes(scope) ? chipOn : 'bg-white dark:bg-ioc-panel text-slate-500 border-slate-200 dark:border-ioc-border'}`}>
            {scope}
          </button>
        ))}
      </div>
    </form>
  );
}

export default function IntegrationTab() {
  const credQ = useApi('/integration/credentials');
  const cred = unwrap(credQ.data) || {};
  const [copied, copy] = useCopy();
  const [apiKeys, setApiKeys] = useState([]);
  const [clients, setClients] = useState([]);
  const scopes = useMemo(() => (Array.isArray(cred.supported_scopes) && cred.supported_scopes.length ? cred.supported_scopes : DEFAULT_SCOPES), [cred.supported_scopes]);

  useEffect(() => {
    if (!credQ.data) return;
    setApiKeys(Array.isArray(cred.api_keys) ? cred.api_keys : []);
    setClients(Array.isArray(cred.oauth_clients) ? cred.oauth_clients : []);
  }, [credQ.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const [keyName, setKeyName] = useState('');
  const [keyScopes, setKeyScopes] = useState(() => DEFAULT_SCOPES.map((s) => s.scope));
  const [keyBusy, setKeyBusy] = useState(false);
  const [newKey, setNewKey] = useState(null);
  const [clientName, setClientName] = useState('');
  const [clientScopes, setClientScopes] = useState(() => DEFAULT_SCOPES.map((s) => s.scope));
  const [clientBusy, setClientBusy] = useState(false);
  const [newClient, setNewClient] = useState(null);

  const refresh = () => credQ.refetch().catch(() => toast('Không thể tải danh sách API Key & OAuth Client', 'error'));
  const toggle = (list, set, scope) => (list.includes(scope) ? list.length > 1 && set(list.filter((s) => s !== scope)) : set([...list, scope]));

  const createKey = async (e) => {
    e.preventDefault();
    if (!keyName.trim()) return toast('Vui lòng nhập tên định danh API Key', 'warning');
    if (keyName.trim().length > 100) return toast('Tên định danh API Key không được vượt quá 100 ký tự', 'warning');
    setKeyBusy(true);
    try {
      const r = unwrap(await api.post('/integration/api-keys', { name: keyName.trim(), scopes: keyScopes }));
      setNewKey(r); setKeyName(''); toast('Đã tạo API Key chia sẻ dữ liệu');
      if (r?.id) setApiKeys((l) => [...l, r]);
      refresh();
    } catch (err) { toast(errMsg(err, 'Không thể tạo API Key'), 'error'); } finally { setKeyBusy(false); }
  };
  const revokeKey = async (id) => {
    const prev = apiKeys;
    setApiKeys((l) => l.filter((k) => String(k.id) !== String(id)));
    if (newKey && String(newKey.id) === String(id)) setNewKey(null);
    try { await api.del(`/integration/api-keys/${id}`); toast('Đã thu hồi API Key'); } catch (err) { setApiKeys(prev); toast(errMsg(err, 'Không thể thu hồi API Key'), 'error'); }
  };
  const createClient = async (e) => {
    e.preventDefault();
    if (!clientName.trim()) return toast('Vui lòng nhập tên ứng dụng OAuth 2.0', 'warning');
    if (clientName.trim().length > 100) return toast('Tên ứng dụng OAuth 2.0 không được vượt quá 100 ký tự', 'warning');
    setClientBusy(true);
    try {
      const r = unwrap(await api.post('/integration/oauth/clients', { name: clientName.trim(), scopes: clientScopes, token_ttl_seconds: 3600 }));
      setNewClient(r); setClientName(''); toast('Đã tạo OAuth 2.0 Client');
      if (r?.id) setClients((l) => [...l, r]);
      refresh();
    } catch (err) { toast(errMsg(err, 'Không thể tạo OAuth 2.0 Client'), 'error'); } finally { setClientBusy(false); }
  };
  const revokeClient = async (id) => {
    const prev = clients;
    setClients((l) => l.filter((c) => String(c.id) !== String(id)));
    if (newClient && String(newClient.id) === String(id)) setNewClient(null);
    try { await api.del(`/integration/oauth/clients/${id}`); toast('Đã thu hồi OAuth 2.0 Client'); } catch (err) { setClients(prev); toast(errMsg(err, 'Không thể thu hồi OAuth 2.0 Client'), 'error'); }
  };

  const origin = window.location.origin;
  const scopeStr = scopes.map((s) => s.scope).join(' ') || 'health:read';

  return (
    <div className="w-full">
      <div className="content-header flex items-center justify-between">
        <div><h2 className="m-0 text-sm font-normal leading-[22.4px] text-[#17233c] dark:text-ioc-text">API &amp; Tích hợp</h2></div>
        <button type="button" onClick={refresh} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-ioc-border bg-white dark:bg-ioc-panel text-xs font-semibold text-slate-700 dark:text-ioc-text hover:border-sky-500 transition cursor-pointer">
          <RefreshCw size={14} className={credQ.isFetching ? 'animate-spin' : ''} /><span>Làm mới</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <InfoCard icon={Zap} iconBox="bg-sky-50 dark:bg-sky-950/60" iconClass="text-sky-600 dark:text-ioc-accent" label="URL cơ sở" value={BASE} copyKey="base-url" copied={copied} onCopy={copy} />
        <InfoCard icon={Zap} iconBox="bg-emerald-50 dark:bg-emerald-950/60" iconClass="text-emerald-600 dark:text-emerald-400" label="WebSocket" value={WS} copyKey="ws-url" copied={copied} onCopy={copy} />
        <InfoCard icon={FileJson} iconBox="bg-amber-50 dark:bg-amber-950/60" iconClass="text-amber-600 dark:text-amber-400" label="Loại nội dung" value="application/json · OAuth 2.0 / X-API-Key" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-6">
        <div className={CARD}>
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-2 m-0 text-base font-semibold text-slate-900 dark:text-ioc-text"><KeyRound size={18} className="text-sky-600 dark:text-ioc-accent" /><span>Quản lý API Key (X-API-Key)</span></h4>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-ioc-panel2 text-slate-600 dark:text-ioc-muted">{apiKeys.length} khóa</span>
          </div>
          <CreateForm value={keyName} onChange={setKeyName} placeholder="Nhập tên hệ thống kết nối..." onSubmit={createKey} busy={keyBusy} label="Tạo API Key"
            btnClass="bg-sky-600 hover:bg-sky-500" scopes={scopes} selected={keyScopes} onToggle={(s) => toggle(keyScopes, setKeyScopes, s)}
            chipOn="bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/40 font-semibold" />
          {newKey?.api_key && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-between gap-2">
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-emerald-700 dark:text-emerald-300 mb-0.5">API Key mới ({newKey.name})</div>
                <code className="font-mono text-xs text-emerald-900 dark:text-emerald-200 break-all">{newKey.api_key}</code>
              </div>
              <button type="button" onClick={() => copy(newKey.api_key, 'new-api-key')} className="px-2.5 py-1.5 rounded bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0">
                {copied === 'new-api-key' ? <Check size={14} /> : <Copy size={14} />}<span>Sao chép</span>
              </button>
            </div>
          )}
          <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
            {apiKeys.map((k) => (
              <div key={k.id} className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-ioc-border bg-slate-50/60 dark:bg-ioc-panel2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><span className="text-xs font-semibold text-slate-900 dark:text-ioc-text">{k.name}</span><code className="text-[11px] font-mono text-sky-600 dark:text-ioc-accent">{k.key_prefix}</code></div>
                  <div className="flex flex-wrap gap-1 mt-1">{(k.scopes || []).map((s) => <span key={s} className={SCOPE_TAG}>{s}</span>)}</div>
                </div>
                <button type="button" onClick={() => revokeKey(k.id)} className="p-1.5 rounded-md text-rose-500 hover:bg-rose-500/10 transition cursor-pointer" title="Thu hồi API Key"><Trash2 size={15} /></button>
              </div>
            ))}
          </div>
        </div>

        <div className={CARD}>
          <div className="flex items-center justify-between">
            <h4 className="flex items-center gap-2 m-0 text-base font-semibold text-slate-900 dark:text-ioc-text"><ShieldCheck size={18} className="text-emerald-600 dark:text-emerald-400" /><span>Quản lý OAuth 2.0 Client (Client Credentials)</span></h4>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 dark:bg-ioc-panel2 text-slate-600 dark:text-ioc-muted">{clients.length} client</span>
          </div>
          <CreateForm value={clientName} onChange={setClientName} placeholder="Nhập tên ứng dụng OAuth 2.0..." onSubmit={createClient} busy={clientBusy} label="Tạo OAuth Client"
            btnClass="bg-emerald-600 hover:bg-emerald-500" scopes={scopes} selected={clientScopes} onToggle={(s) => toggle(clientScopes, setClientScopes, s)}
            chipOn="bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/40 font-semibold" />
          {newClient?.client_secret && (
            <div className="p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/30 flex flex-col gap-1.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">OAuth 2.0 Client ({newClient.name})</span>
                <button type="button" onClick={() => copy(`client_id=${newClient.client_id}\nclient_secret=${newClient.client_secret}`, 'new-oauth-client')} className="px-2.5 py-1 rounded bg-emerald-600 text-white text-xs font-semibold inline-flex items-center gap-1 cursor-pointer">
                  {copied === 'new-oauth-client' ? <Check size={13} /> : <Copy size={13} />}<span>Sao chép</span>
                </button>
              </div>
              <div className="font-mono text-xs text-slate-800 dark:text-ioc-text break-all">client_id: <strong>{newClient.client_id}</strong></div>
              <div className="font-mono text-xs text-emerald-900 dark:text-emerald-200 break-all">client_secret: <strong>{newClient.client_secret}</strong></div>
            </div>
          )}
          <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
            {clients.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-2 p-2.5 rounded-lg border border-slate-200 dark:border-ioc-border bg-slate-50/60 dark:bg-ioc-panel2">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2"><span className="text-xs font-semibold text-slate-900 dark:text-ioc-text">{c.name}</span><code className="text-[11px] font-mono text-emerald-600 dark:text-emerald-400">{c.client_id}</code></div>
                  <div className="flex flex-wrap gap-1 mt-1">{(c.scopes || []).map((s) => <span key={s} className={SCOPE_TAG}>{s}</span>)}</div>
                </div>
                <div className="flex items-center gap-1">
                  <button type="button" onClick={() => copy(c.client_id, `client-${c.id}`)} className="p-1.5 rounded-md text-slate-500 hover:bg-slate-200/60 dark:hover:bg-ioc-panel transition cursor-pointer" title="Sao chép client_id">
                    {copied === `client-${c.id}` ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}
                  </button>
                  <button type="button" onClick={() => revokeClient(c.id)} className="p-1.5 rounded-md text-rose-500 hover:bg-rose-500/10 transition cursor-pointer" title="Thu hồi OAuth 2.0 Client"><Trash2 size={15} /></button>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border rounded-xl p-4 shadow-2xs mb-6">
        <h4 className={DOC_H4}><Share2 size={18} className="text-sky-600 dark:text-ioc-accent" /><span>API Tích hợp Chia sẻ Dữ liệu Chuẩn hóa (JSON/REST · OAuth 2.0 / API Key)</span></h4>
        <div className="flex flex-col gap-3">
          {SHARE.map((s, i) => (
            <div key={s.path} className="border border-slate-200 dark:border-ioc-border rounded-lg p-3.5 bg-slate-50 dark:bg-ioc-panel2 flex items-center justify-between gap-3">
              <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3 min-w-0 flex-1">
                <span className="p-1 px-2.5 rounded-md text-xs font-semibold text-white uppercase tracking-wider shrink-0" style={{ background: methodColor(s.method) }}>{s.method}</span>
                <code className="font-mono text-sm text-slate-900 dark:text-ioc-text break-all">{BASE}{s.path}</code>
                <span className="px-2 py-0.5 rounded text-xs font-mono bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/30 shrink-0">{s.scope}</span>
                <span className="text-xs text-slate-600 dark:text-ioc-muted">{s.description}</span>
              </div>
              <button type="button" className="w-8 h-8 flex items-center justify-center bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border rounded-md text-slate-600 dark:text-ioc-muted cursor-pointer shrink-0" onClick={() => copy(`${BASE}${s.path}`, `share-${i}`)} title="Sao chép URL">
                {copied === `share-${i}` ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-4">
        {DOCS.map((d, ci) => (
          <div key={d.category} className={DOC_CARD}>
            <h4 className={DOC_H4}><BookOpen size={18} />{d.category}</h4>
            <div className="flex flex-col gap-3">
              {d.endpoints.map(([method, path, desc], ei) => (
                <div key={ei} className="border border-slate-200 dark:border-ioc-border rounded-lg p-4 bg-slate-50 dark:bg-ioc-panel2 transition-all duration-200 hover:border-sky-500/50 dark:hover:border-ioc-accent/50 hover:bg-white dark:hover:bg-ioc-panel">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex flex-col md:flex-row md:items-center gap-2 md:gap-3 flex-1 min-w-0">
                      <span className="p-1 px-3 rounded-md text-xs font-semibold text-white uppercase tracking-wider flex-shrink-0" style={{ background: methodColor(method) }}>{method}</span>
                      <code className="font-mono text-sm text-slate-900 dark:text-ioc-text bg-none p-0 break-all">{path}</code>
                    </div>
                    <button type="button" className="w-8 h-8 flex items-center justify-center bg-white dark:bg-ioc-panel border border-slate-200 dark:border-ioc-border rounded-md text-slate-600 dark:text-ioc-muted cursor-pointer transition-all duration-200 ease hover:bg-sky-50 dark:hover:bg-ioc-panel2 hover:border-ioc-accent hover:text-ioc-accent" onClick={() => copy(`${BASE}${path}`, `${ci}-${ei}`)} title="Sao chép URL đầy đủ">
                      {copied === `${ci}-${ei}` ? <Check size={16} className="text-emerald-500" /> : <Copy size={16} />}
                    </button>
                  </div>
                  <p className="m-0 text-sm text-slate-600 dark:text-ioc-muted leading-normal">{desc}</p>
                </div>
              ))}
            </div>
          </div>
        ))}

        <div className={DOC_CARD}>
          <h4 className={DOC_H4}><Zap size={18} />Sự kiện thời gian thực WebSocket</h4>
          <div className="flex flex-col gap-3">
            <div className="border border-slate-200 dark:border-ioc-border rounded-lg p-4 bg-slate-50 dark:bg-ioc-panel2 transition-all duration-200 hover:border-sky-500/50 dark:hover:border-ioc-accent/50 hover:bg-white dark:hover:bg-ioc-panel">
              <h5 className={H5}>Kết nối WebSocket</h5>
              <pre className="bg-[#1e1e1e] rounded-lg p-4 md:p-4 overflow-x-auto m-0 border border-slate-200/20 dark:border-ioc-border/60" style={PRE_STYLE}><code className={CODE}>{`const ws = new WebSocket('${WS}');

ws.onopen = () => {
  ws.send(JSON.stringify({
    type: 'SUBSCRIBE',
    channel: 'events'
  }));
};

ws.onmessage = (event) => {
  const data = JSON.parse(event.data);
};`}</code></pre>
            </div>
          </div>
        </div>

        <div className={DOC_CARD}>
          <h4 className={DOC_H4}><Code2 size={18} />Ví dụ sử dụng</h4>
          <div className="flex flex-col gap-3">
            <div className="border border-slate-200 dark:border-ioc-border rounded-lg p-4 bg-slate-50 dark:bg-ioc-panel2">
              <h5 className={H5}>1. Xác thực bằng API Key (X-API-Key)</h5>
              <pre className={PRE} style={PRE_STYLE}><code className={CODE}>{`curl -X GET "${origin}${BASE}/integration/share/events?limit=20" \\
  -H "X-API-Key: vms_ak_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx" \\
  -H "Accept: application/json"`}</code></pre>
            </div>
            <div className="border border-slate-200 dark:border-ioc-border rounded-lg p-4 bg-slate-50 dark:bg-ioc-panel2">
              <h5 className={H5}>2. Xác thực bằng OAuth 2.0 (Client Credentials Grant)</h5>
              <pre className={PRE} style={PRE_STYLE}><code className={CODE}>{`# Bước 1: Lấy Access Token
curl -X POST "${origin}${BASE}/integration/oauth/token" \\
  -H "Content-Type: application/json" \\
  -d '{
    "grant_type": "client_credentials",
    "client_id": "vms_client_xxxxxxxx",
    "client_secret": "vms_cs_xxxxxxxxxxxxxxxx",
    "scope": "${scopeStr}"
  }'

# Bước 2: Gọi API chia sẻ dữ liệu với Bearer Token
curl -X GET "${origin}${BASE}/integration/share/cameras" \\
  -H "Authorization: Bearer <access_token>" \\
  -H "Accept: application/json"`}</code></pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
