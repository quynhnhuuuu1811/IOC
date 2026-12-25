// Modal thêm / sửa Edge Node (tab Chi tiết + Định danh), payload giống bản gốc.
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Server, KeyRound, Trash2, Wand2, UserPlus, Cpu, Network, ScanFace } from 'lucide-react';
import { api } from '@/lib/api';
import { LBtn, LInput, LLabel, LModal, LSelect, LTextarea } from './AdminEdgeNodesUi';
import { AI_MODULES, DISPATCH_MODES, NODE_TYPES, PROTOCOLS, STATUS_OPTIONS } from './EdgeNodeShared';

const slugify = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
  .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
const EMPTY_ID = { name: '', username: '', authentication: 'PASSWORD', password: '', sshKey: '' };

function initForm(n, defOrg) {
  const type = String(n?.node_type || 'BOX').toUpperCase() === 'SERVER' ? 'SERVER' : 'BOX';
  const mods = Array.isArray(n?.ai_modules) ? n.ai_modules.map((m) => String(m).toUpperCase()) : [];
  const proto = String(n?.protocol || 'SSH').toUpperCase();
  const limits = {};
  if (type === 'SERVER' && n?.ai_module_limits) Object.entries(n.ai_module_limits).forEach(([k, v]) => { if (+v > 0) limits[k.toUpperCase()] = String(v); });
  const fePort = n?.face_engine_port ?? n?.node_settings?.face_engine_port;
  return {
    organization_id: n?.organization_id > 0 ? String(n.organization_id) : defOrg && !['all', 'global'].includes(defOrg) ? String(defOrg) : '',
    name: n?.name || '', code: n?.code || '', node_type: type, dispatch_mode: String(n?.dispatch_mode || 'MANUAL').toUpperCase(),
    ai_modules: mods, ai_module_limits: limits, ip_address: n?.ip_address || '',
    agent_port: n?.agent_port != null ? String(n.agent_port) : proto === 'SSH' ? '22' : '18080', protocol: proto,
    max_cameras: n?.max_cameras != null ? String(n.max_cameras) : '', priority: String(n?.priority ?? 0), status: n?.status || 'OFFLINE',
    face_engine_port: fePort > 0 ? String(fePort) : '', face_engine_url: n?.face_engine_url || n?.node_settings?.face_engine_url || '',
    face_engine_token: '', clear_face_engine_token: false,
    cpu_model: n?.specs?.cpu_model || '', gpu_model: n?.specs?.gpu_model || '', ram_gb: n?.specs?.ram_gb != null ? String(n.specs.ram_gb) : '', os_info: n?.specs?.os_info || '',
  };
}

function validate(f) {
  const e = {};
  const name = f.name.trim(); const code = f.code.trim();
  if (!name) e.name = 'Tên cụm xử lý là bắt buộc'; else if (name.length > 255) e.name = `Tên Edge Node không được vượt quá 255 ký tự (hiện tại ${name.length}/255).`;
  if (!code) e.code = 'Mã cụm xử lý là bắt buộc'; else if (code.length > 64) e.code = `Mã Edge Node không được vượt quá 64 ký tự (hiện tại ${code.length}/64).`;
  const ip = f.ip_address.trim();
  if (ip && ip !== 'localhost' && !/^(?:[0-9]{1,3}\.){3}[0-9]{1,3}$/.test(ip)) e.ip_address = 'Địa chỉ IP không đúng định dạng (VD: 192.168.1.100)';
  if (f.agent_port) { const p = parseInt(f.agent_port, 10); if (Number.isNaN(p) || p < 1 || p > 65535) e.agent_port = 'Cổng Agent phải từ 1 đến 65535'; }
  if (f.max_cameras !== '') { const m = Number(f.max_cameras); if (!Number.isInteger(m) || m < 1) e.max_cameras = 'Tối đa Camera phải là số nguyên dương (≥ 1).'; }
  if (f.node_type === 'SERVER') f.ai_modules.forEach((m) => { const v = f.ai_module_limits[m]; if (v && (!Number.isInteger(+v) || +v < 1)) e[`limit_${m}`] = `Hạn mức camera cho module ${m} phải là số nguyên dương (≥ 1).`; });
  if (f.ai_modules.some((m) => m === 'FACE' || m === 'FACE_V2')) {
    if (f.face_engine_port) { const p = Number(f.face_engine_port); if (!Number.isInteger(p) || p < 1 || p > 65535) e.face_engine_port = 'Cổng Face Engine phải là số nguyên từ 1 đến 65535.'; }
    if (f.face_engine_url && !/^https?:\/\/\S+$/i.test(f.face_engine_url)) e.face_engine_url = 'URL Face Engine phải bắt đầu bằng http:// hoặc https://.';
  }
  return e;
}

const Err = ({ msg }) => msg ? <p className="mt-1 text-2xs font-medium text-rose-700 dark:text-rose-400">{msg}</p> : null;
const Section = ({ icon: Icon, title, children }) => (
  <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-900/40">
    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300"><Icon size={14} className="text-blue-600 dark:text-blue-400" />{title}</div>
    {children}
  </div>
);

export default function EdgeNodeFormModal({ node, organizations, defaultOrganizationId, onClose, onSaved, toast }) {
  const editing = !!node?.id;
  const [f, setF] = useState(() => initForm(node, defaultOrganizationId));
  const [tab, setTab] = useState('details');
  const [errors, setErrors] = useState({});
  const [identities, setIdentities] = useState(Array.isArray(node?.identities) ? node.identities : []);
  const [draft, setDraft] = useState(EMPTY_ID);
  const [saving, setSaving] = useState(false);
  const set = (k, v) => setF((p) => ({ ...p, [k]: v }));
  const hasFace = f.ai_modules.some((m) => m === 'FACE' || m === 'FACE_V2');
  const limitTotal = useMemo(() => f.ai_modules.reduce((s, m) => s + (parseInt(f.ai_module_limits[m], 10) || 0), 0), [f.ai_modules, f.ai_module_limits]);

  const toggleModule = (m) => setF((p) => {
    if (p.node_type === 'BOX') return { ...p, ai_modules: p.ai_modules.includes(m) ? [] : [m] };
    return { ...p, ai_modules: p.ai_modules.includes(m) ? p.ai_modules.filter((x) => x !== m) : [...p.ai_modules, m] };
  });

  const submit = async () => {
    const e = validate(f); setErrors(e);
    if (Object.keys(e).length) { setTab('details'); toast(`Vui lòng kiểm tra và sửa các thông tin bị lỗi bên dưới: ${Object.values(e)[0]}`, 'error'); return; }
    let ids = [...identities];
    if (draft.name.trim() || draft.username.trim() || draft.password.trim() || draft.sshKey.trim()) {
      if (!draft.name.trim() || !draft.username.trim()) { toast('Tên định danh và tên đăng nhập là bắt buộc', 'error'); setTab('identities'); return; }
      if (draft.authentication === 'PASSWORD' && !draft.password.trim()) { toast('Phương thức xác thực bằng mật khẩu cần nhập mật khẩu', 'error'); setTab('identities'); return; }
      ids.push({ ...draft });
    }
    const org = parseInt(f.organization_id, 10);
    const limits = {};
    if (f.node_type === 'SERVER') f.ai_modules.forEach((m) => { const v = parseInt(f.ai_module_limits[m], 10); if (v > 0) limits[m] = v; });
    const body = {
      organization_id: org > 0 ? org : null, name: f.name.trim(), code: f.code.trim(), node_type: f.node_type, dispatch_mode: f.dispatch_mode,
      ai_modules: f.ai_modules, ai_module_limits: limits, ip_address: f.ip_address.trim() || null,
      agent_port: f.agent_port ? parseInt(f.agent_port, 10) : 18080, protocol: f.protocol,
      max_cameras: f.max_cameras ? parseInt(f.max_cameras, 10) : null, priority: parseInt(f.priority, 10) || 0, identities: ids, status: f.status,
    };
    if (hasFace) {
      body.face_engine_port = f.face_engine_port ? parseInt(f.face_engine_port, 10) : null;
      body.face_engine_url = f.face_engine_url.trim() || null;
      if (f.face_engine_token.trim()) body.face_engine_token = f.face_engine_token.trim(); else if (f.clear_face_engine_token) body.clear_face_engine_token = true;
    }
    const specs = { ...(node?.specs || {}), cpu_model: f.cpu_model.trim() || undefined, gpu_model: f.gpu_model.trim() || undefined, ram_gb: f.ram_gb ? Number(f.ram_gb) : undefined, os_info: f.os_info.trim() || undefined };
    if (Object.values(specs).some((v) => v !== undefined)) body.specs = specs;
    setSaving(true);
    try {
      const res = editing ? await api.put(`/edge-nodes/${node.id}`, body) : await api.post('/edge-nodes', body);
      toast('Lưu thành công');
      onSaved(res?.data ?? res);
    } catch (err) {
      const msg = err?.body?.detail || err.message || '';
      if (err?.status === 409) setErrors((p) => ({ ...p, code: msg || 'Mã cụm xử lý đã tồn tại.' }));
      toast(`Lưu thất bại: ${msg}`, 'error');
    } finally { setSaving(false); }
  };

  const tabs = [{ id: 'details', label: 'Chi tiết', icon: Server }, { id: 'identities', label: 'Định danh', icon: KeyRound, count: identities.length }];

  return (
    <LModal open onClose={onClose} size="lg" icon={Server}
      title={editing ? 'Chỉnh Sửa Node' : 'Thêm Edge Node Mới'} description={editing ? 'Cập nhật cấu hình edge node' : 'Cấu hình edge node mới'}
      footer={<><LBtn onClick={onClose} disabled={saving}>Hủy</LBtn><LBtn variant="primary" loading={saving} onClick={submit}>{saving ? 'Đang lưu...' : editing ? 'Cập Nhật Node' : 'Tạo Node'}</LBtn></>}>
      <div className="mb-4 flex gap-1 border-b border-slate-200 dark:border-slate-800">
        {tabs.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className={clsx('-mb-px inline-flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-semibold transition-colors',
              tab === t.id ? 'border-blue-600 text-blue-700 dark:text-blue-400' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100')}>
            <t.icon size={14} />{t.label}{t.count ? <span className="rounded-full bg-slate-100 px-1.5 text-2xs dark:bg-slate-800">{t.count}</span> : null}
          </button>
        ))}
      </div>

      {tab === 'details' ? (
        <div className="flex flex-col gap-4">
          <label className="block"><LLabel>Đơn vị</LLabel>
            <LSelect value={f.organization_id} onChange={(v) => set('organization_id', v)}>
              <option value="">Toàn hệ thống (Dùng chung đa tổ chức)</option>
              {organizations.map((o) => <option key={o.id} value={String(o.id)}>{o.name}</option>)}
            </LSelect>
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block"><LLabel required>Tên Node</LLabel>
              <LInput value={f.name} onChange={(e) => set('name', e.target.value)} placeholder="Nhập tên thiết bị biên..." error={errors.name} /><Err msg={errors.name} /></label>
            <label className="block"><LLabel required>Mã Node</LLabel>
              <div className="flex gap-2">
                <LInput value={f.code} onChange={(e) => set('code', e.target.value)} placeholder="Nhập mã thiết bị biên..." error={errors.code} className="font-mono" />
                <LBtn iconOnly icon={Wand2} title="Tạo mã từ tên" onClick={() => (f.name.trim() ? set('code', slugify(f.name)) : toast('Vui lòng nhập tên trước', 'warning'))} />
              </div>
              <Err msg={errors.code} />
              <p className="mt-1 text-2xs leading-relaxed text-slate-500 dark:text-slate-400">Bắt buộc trùng khớp chính xác với AI_WORKER_ID trên máy AI (VD: qcs8550_face) để nhận Heartbeat MQTT & danh sách camera.</p>
            </label>
            <label className="block"><LLabel>Loại Node</LLabel>
              <LSelect value={f.node_type} onChange={(v) => setF((p) => ({ ...p, node_type: v, ai_modules: v === 'BOX' ? p.ai_modules.slice(0, 1) : p.ai_modules }))}>{NODE_TYPES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</LSelect></label>
            <label className="block"><LLabel>Trạng Thái</LLabel>
              <LSelect value={f.status} onChange={(v) => set('status', v)}>{STATUS_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</LSelect></label>
          </div>

          <Section icon={Network} title="Cấu hình mạng & Kết nối">
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block"><LLabel>Địa chỉ IP</LLabel><LInput value={f.ip_address} onChange={(e) => set('ip_address', e.target.value)} placeholder="192.168.1.100" className="font-mono" error={errors.ip_address} /><Err msg={errors.ip_address} /></label>
              <label className="block"><LLabel>{f.protocol === 'SSH' ? 'Cổng SSH (mặc định 22)' : 'Agent Port'}</LLabel><LInput type="number" value={f.agent_port} onChange={(e) => set('agent_port', e.target.value)} error={errors.agent_port} /><Err msg={errors.agent_port} /></label>
              <label className="block"><LLabel>Protocol</LLabel><LSelect value={f.protocol} onChange={(v) => set('protocol', v)}>{PROTOCOLS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</LSelect></label>
            </div>
            {f.protocol === 'SSH' && <p className="m-0 text-2xs leading-relaxed text-slate-500 dark:text-slate-400">Giao thức SSH: nhập IP LAN, cổng 22 và thêm tài khoản SSH (Username + Mật khẩu/SSH Key) ở tab Định danh để VMS tự kết nối lấy CPU, RAM, GPU, Nhiệt độ và OS mỗi 60 giây.</p>}
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block"><LLabel>Tối đa Camera</LLabel><LInput type="number" min={1} value={f.max_cameras} onChange={(e) => set('max_cameras', e.target.value)} error={errors.max_cameras} /><Err msg={errors.max_cameras} /></label>
              <label className="block"><LLabel>Độ ưu tiên</LLabel><LInput type="number" value={f.priority} onChange={(e) => set('priority', e.target.value)} /></label>
              <label className="block"><LLabel>Chế độ điều phối AI</LLabel><LSelect value={f.dispatch_mode} onChange={(v) => set('dispatch_mode', v)}>{DISPATCH_MODES.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}</LSelect></label>
            </div>
            <p className="m-0 text-2xs leading-relaxed text-slate-500 dark:text-slate-400">AUTO: tự chia camera theo giới hạn tổng & hạn mức từng module AI, tự failover khi node tắt. SHADOW: chạy đối chiếu song song, cô lập hoàn toàn khỏi luồng ghi sự kiện.</p>
          </Section>

          <div>
            <LLabel>Module AI đảm nhiệm</LLabel>
            <div className="flex flex-wrap gap-1.5">
              {AI_MODULES.map((m) => (
                <button key={m} type="button" onClick={() => toggleModule(m)} aria-pressed={f.ai_modules.includes(m)}
                  className={clsx('rounded-lg border px-2.5 py-1 font-mono text-xs font-semibold transition-colors',
                    f.ai_modules.includes(m) ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600 hover:border-blue-400 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300')}>{m}</button>
              ))}
            </div>
            <p className="mt-1.5 text-2xs text-slate-500 dark:text-slate-400">{f.node_type === 'BOX' ? 'Mỗi Box AI đảm nhiệm 1 loại AI duy nhất và dùng trực tiếp giới hạn Tối đa Camera ở trên.' : 'Chọn các chức năng AI mà máy chủ này xử lý (vd: PLATE, ZONE, FACE) để Auto-Balance phân bổ đúng camera.'}</p>
          </div>

          {f.node_type === 'SERVER' && f.ai_modules.length > 0 && (
            <Section icon={Cpu} title="Giới hạn Camera theo từng Module AI">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-600 dark:text-slate-300">
                <span>Tổng hạn mức các module: <b>{limitTotal}</b> cam</span>
                {limitTotal > 0 && String(limitTotal) !== f.max_cameras && <LBtn size="xs" onClick={() => set('max_cameras', String(limitTotal))}>Áp dụng làm Tối đa ({limitTotal})</LBtn>}
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {f.ai_modules.map((m) => (
                  <label key={m} className="block"><LLabel>{m}</LLabel>
                    <LInput type="number" min={1} placeholder="Trần chung" value={f.ai_module_limits[m] ?? ''} error={errors[`limit_${m}`]}
                      onChange={(e) => setF((p) => ({ ...p, ai_module_limits: { ...p.ai_module_limits, [m]: e.target.value } }))} /></label>
                ))}
              </div>
              {f.max_cameras && limitTotal > +f.max_cameras && <p className="m-0 text-2xs text-amber-700 dark:text-amber-300">Tổng hạn mức các module ({limitTotal}) đang lớn hơn Tối đa Camera máy chủ ({f.max_cameras}). Auto-Balance vẫn áp dụng trần cứng {f.max_cameras} cam cho toàn máy chủ.</p>}
              <p className="m-0 text-2xs text-slate-500 dark:text-slate-400">Đặt số camera tối đa riêng cho từng loại AI trên máy chủ. Để trống để dùng chung trần Tối đa Camera của máy chủ.</p>
            </Section>
          )}

          {hasFace && (
            <Section icon={ScanFace} title="Face Engine Signal API (đồng bộ khuôn mặt tức thời)">
              <p className="m-0 text-2xs text-slate-500 dark:text-slate-400">Backend tự động bắn POST /api/v1/update-face-engine tới thiết bị AI này mỗi khi nhân sự hoặc khách thay đổi.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block"><LLabel>Cổng HTTP Face Engine</LLabel><LInput type="number" value={f.face_engine_port} onChange={(e) => set('face_engine_port', e.target.value)} placeholder="VD: 54327 (trống = cổng mặc định)" error={errors.face_engine_port} /><Err msg={errors.face_engine_port} /></label>
                <label className="block"><LLabel>URL ghi đè (tùy chọn)</LLabel><LInput value={f.face_engine_url} onChange={(e) => set('face_engine_url', e.target.value)} placeholder="VD: http://192.168.1.198:54327" error={errors.face_engine_url} /><Err msg={errors.face_engine_url} /></label>
              </div>
              <label className="block"><LLabel>Token xác thực Face Engine (tùy chọn)</LLabel>
                <LInput type="password" value={f.face_engine_token} onChange={(e) => set('face_engine_token', e.target.value)} placeholder={node?.has_face_engine_token ? '•••••••• (đã lưu token — nhập để thay mới)' : 'Để trống dùng token chung trong ENV'} /></label>
            </Section>
          )}

          <Section icon={Cpu} title="Thông số kỹ thuật phần cứng">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block"><LLabel>CPU</LLabel><LInput value={f.cpu_model} onChange={(e) => set('cpu_model', e.target.value)} placeholder="Intel Core i7-12700" /></label>
              <label className="block"><LLabel>GPU</LLabel><LInput value={f.gpu_model} onChange={(e) => set('gpu_model', e.target.value)} placeholder="NVIDIA RTX 3060" /></label>
              <label className="block"><LLabel>RAM (GB)</LLabel><LInput type="number" value={f.ram_gb} onChange={(e) => set('ram_gb', e.target.value)} placeholder="32" /></label>
              <label className="block"><LLabel>Hệ điều hành</LLabel><LInput value={f.os_info} onChange={(e) => set('os_info', e.target.value)} placeholder="Ubuntu 22.04 LTS" /></label>
            </div>
          </Section>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          <div className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">Định danh máy chủ</div>
          {identities.length === 0 ? (
            <p className="rounded-xl border border-dashed border-slate-200 p-4 text-center text-sm italic text-slate-500 dark:text-slate-400 dark:border-slate-800">Chưa có định danh nào</p>
          ) : identities.map((it, i) => (
            <div key={i} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2 dark:border-slate-800">
              <div className="min-w-0">
                <div className="text-sm font-semibold text-slate-900 dark:text-white">{it.name}</div>
                <div className="font-mono text-xs text-slate-500 dark:text-slate-400">{it.username} · {it.authentication === 'SSH_KEY' || it.has_ssh_key ? 'Đã lưu khóa SSH' : 'Đã lưu mật khẩu'}</div>
              </div>
              <LBtn size="sm" iconOnly variant="ghost" icon={Trash2} title="Xóa" className="text-rose-700 dark:text-rose-300" onClick={() => setIdentities((p) => p.filter((_, j) => j !== i))} />
            </div>
          ))}
          <Section icon={UserPlus} title="Thêm tài khoản truy cập">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block"><LLabel>Tên định danh</LLabel><LInput value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="Tên định danh..." /></label>
              <label className="block"><LLabel>Tên đăng nhập</LLabel><LInput value={draft.username} onChange={(e) => setDraft({ ...draft, username: e.target.value })} placeholder="admin" /></label>
              <label className="block"><LLabel>Xác thực</LLabel>
                <LSelect value={draft.authentication} onChange={(v) => setDraft({ ...draft, authentication: v })}><option value="PASSWORD">Mật khẩu</option><option value="SSH_KEY">Khóa SSH</option></LSelect></label>
              {draft.authentication === 'PASSWORD' && <label className="block"><LLabel>Mật khẩu</LLabel><LInput type="password" value={draft.password} onChange={(e) => setDraft({ ...draft, password: e.target.value })} placeholder="Nhập mật khẩu" /></label>}
            </div>
            {draft.authentication === 'SSH_KEY' && <label className="block"><LLabel>Khóa riêng SSH</LLabel><LTextarea className="font-mono text-xs" value={draft.sshKey} onChange={(e) => setDraft({ ...draft, sshKey: e.target.value })} placeholder="-----BEGIN OPENSSH PRIVATE KEY-----..." /></label>}
            <div><LBtn size="sm" icon={UserPlus} onClick={() => {
              if (!draft.name.trim() || !draft.username.trim()) { toast('Tên định danh và tên đăng nhập là bắt buộc', 'error'); return; }
              setIdentities((p) => [...p, { ...draft, has_password: !!draft.password, has_ssh_key: !!draft.sshKey }]); setDraft(EMPTY_ID);
            }}>Thêm định danh mới</LBtn></div>
          </Section>
        </div>
      )}
    </LModal>
  );
}
