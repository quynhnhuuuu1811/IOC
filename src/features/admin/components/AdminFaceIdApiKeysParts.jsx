// Thành phần cho màn API Key FaceID: huy hiệu trạng thái, modal tạo/sửa, modal khóa 1 lần, modal hướng dẫn.
import { useState } from 'react';
import clsx from 'clsx';
import { CheckCircle2, PauseCircle, Clock, Ban, KeyRound, AlertTriangle, Copy, Check, BookOpen } from 'lucide-react';
import { api } from '@/lib/api';
import { LBtn, LInput, LLabel, LModal, LSelect, LTextarea } from './AdminEdgeNodesUi';

export const SCOPES = [
  { scope: 'faceid:sync', label: 'Đồng bộ khuôn mặt (faceid:sync)', desc: 'Kéo danh sách nhân sự/khách, vector face_feature, delta by-id/changed và tải ảnh gốc của đúng doanh nghiệp.' },
  { scope: 'faceid:webhook', label: 'Đẩy chấm công Webhook (faceid:webhook)', desc: 'Gửi sự kiện quét nhận diện chấm công vào POST /api/v1/smart-face/webhook/event (khóa cứng theo doanh nghiệp).' },
  { scope: 'faceid:read', label: 'Tra cứu bảng công (faceid:read)', desc: 'Xem bảng chấm công, thống kê, phòng ban và ca làm việc (HR / ERP).' },
];
const ALL_SCOPES = SCOPES.map((s) => s.scope);

const BADGE = {
  active: ['bg-emerald-50 dark:bg-emerald-500/15 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-500/30', CheckCircle2, 'Đang hoạt động'],
  disabled: ['bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-500/30', PauseCircle, 'Tạm tắt'],
  expired: ['bg-slate-100 dark:bg-slate-500/15 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-500/30', Clock, 'Hết hạn'],
  revoked: ['bg-rose-50 dark:bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-500/30', Ban, 'Đã thu hồi'],
};
export function FaceIdStatus({ status }) {
  const [cls, Icon, label] = BADGE[String(status || 'active').toLowerCase()] ?? BADGE.active;
  return <span className={clsx('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-semibold', cls)}><Icon size={12} /><span>{label}</span></span>;
}

export const apiBase = () => `${window.location.origin}/api/v1`;
export function buildGuide({ base, orgId, orgName, keyName, scopes, apiKey }) {
  const k = apiKey || '<FACEID_API_KEY>';
  const s = new Set(scopes?.length ? scopes : ALL_SCOPES);
  const sync = `# Kéo danh sách nhân sự kèm vector face_feature & link ảnh gốc (tự khóa tổ chức #${orgId})\ncurl -sS "${base}/smart-face/employees?has_face=true&status=1&include_feature=true&limit=200&offset=0" \\\n  -H "X-API-Key: ${k}"\n\n# Hoặc dùng API Face Engine Sync (100 người/trang)\ncurl -sS "${base}/getPersonEnginePagingSize/1?active_only=true" \\\n  -H "X-API-Key: ${k}"`;
  const webhook = `curl -sS -X POST "${base}/smart-face/webhook/event" \\\n  -H "Content-Type: application/json" \\\n  -H "X-API-Key: ${k}" \\\n  -d '{\n    "eventId": "EVT-20261217-080512-001",\n    "compId": ${orgId},\n    "personId": "NV001",\n    "machineId": "FACE_TERM_01",\n    "accessTime": "2026-12-17T08:05:12+07:00",\n    "accessType": "CHECK_IN",\n    "scoreMatch": 0.95,\n    "errorCode": "COMMON_VALID"\n  }'`;
  const read = `curl -sS "${base}/smart-face/attendance?view=day&date=2026-12-17" \\\n  -H "X-API-Key: ${k}"`;
  const lines = ['=== THÔNG TIN TÍCH HỢP API FACEID (AIOC / ATIN-VMS) ===', `Doanh nghiệp: ${orgName} (organization_id / compId: ${orgId})`, `Tên khóa: ${keyName}`, `Base URL: ${base}`, `Header xác thực: X-API-Key: ${k}`, `Phạm vi quyền (Scopes): ${[...s].join(', ')}`, ''];
  if (s.has('faceid:sync')) lines.push('--- 1. KÉO DATABASE KHUÔN MẶT ---', sync, '');
  if (s.has('faceid:webhook')) lines.push('--- 2. ĐẨY SỰ KIỆN CHẤM CÔNG WEBHOOK ---', webhook, '');
  if (s.has('faceid:read')) lines.push('--- 3. TRA CỨU BẢNG CHẤM CÔNG ---', read, '');
  return { hasSync: s.has('faceid:sync'), hasWebhook: s.has('faceid:webhook'), hasRead: s.has('faceid:read'), sync, webhook, read, bundle: lines.join('\n').trim() };
}

const PRE = 'm-0 max-h-56 overflow-auto whitespace-pre rounded-xl border border-slate-200 bg-slate-950 p-3 font-mono text-2xs leading-relaxed text-slate-100 dark:border-slate-800';

export function FaceIdKeyFormModal({ initial, defaultOrgId, organizations, onClose, onSaved, toast }) {
  const editing = !!initial;
  const [orgId, setOrgId] = useState(String(editing ? initial.organization_id : defaultOrgId || ''));
  const [name, setName] = useState(initial?.name || '');
  const [desc, setDesc] = useState(initial?.description || '');
  const [scopes, setScopes] = useState(initial?.scopes?.length ? initial.scopes : ALL_SCOPES);
  const [rate, setRate] = useState(String(initial?.rate_limit_per_min || 300));
  const [expiry, setExpiry] = useState(editing ? 'keep' : 'never');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!editing && !orgId) return setErr('Vui lòng chọn doanh nghiệp.');
    if (!name.trim()) return setErr('Vui lòng nhập tên định danh API Key.');
    if (name.trim().length > 150) return setErr('Tên định danh không được vượt quá 150 ký tự.');
    if (!scopes.length) return setErr('Vui lòng chọn ít nhất một phạm vi quyền.');
    const r = Number(rate);
    if (!Number.isInteger(r) || r < 10 || r > 10000) return setErr('Giới hạn tần suất phải từ 10 đến 10000 request/phút.');
    setErr(''); setBusy(true);
    try {
      let res;
      if (editing) {
        const b = { name: name.trim(), description: desc.trim(), scopes, rate_limit_per_min: r };
        if (expiry === 'never') b.clear_expiry = true; else if (expiry !== 'keep') b.expires_in_days = Number(expiry);
        res = await api.patch(`/smart-face/api-keys/${initial.id}`, b);
        toast('Đã cập nhật cấu hình API Key FaceID.');
      } else {
        const b = { organization_id: Number(orgId), name: name.trim(), description: desc.trim() || null, scopes, rate_limit_per_min: r };
        if (expiry !== 'never') b.expires_in_days = Number(expiry);
        res = await api.post('/smart-face/api-keys', b);
        toast('Đã tạo API Key FaceID thành công.');
      }
      onSaved(res?.data && !Array.isArray(res.data) ? res.data : res);
    } catch (e) { setErr(e.body?.detail || e.message || 'Không thể lưu API Key FaceID.'); } finally { setBusy(false); }
  };

  return (
    <LModal open onClose={onClose} size="md" icon={KeyRound} title={editing ? 'Chỉnh sửa API Key FaceID' : 'Tạo API Key FaceID mới'}
      footer={<><LBtn size="sm" onClick={onClose} disabled={busy}>Hủy</LBtn><LBtn size="sm" variant="primary" loading={busy} onClick={submit}>{busy ? 'Đang xử lý...' : editing ? 'Lưu thay đổi' : 'Khởi tạo API Key'}</LBtn></>}>
      <div className="flex flex-col gap-4">
        {err && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-700 dark:border-rose-800/60 dark:bg-rose-950/30 dark:text-rose-300">{err}</div>}
        <label className="block"><LLabel required>Doanh nghiệp áp dụng</LLabel>
          <LSelect value={orgId} onChange={setOrgId} disabled={editing}>
            <option value="">Chọn doanh nghiệp</option>
            {organizations.map((o) => <option key={o.id} value={String(o.id)}>{o.name} (#{o.id})</option>)}
          </LSelect></label>
        <label className="block"><LLabel required>Tên định danh khóa</LLabel><LInput value={name} maxLength={150} onChange={(e) => setName(e.target.value)} placeholder="VD: Máy chấm công cổng chính, Đối tác FaceID..." /></label>
        <label className="block"><LLabel>Mô tả / Ghi chú</LLabel><LTextarea value={desc} onChange={(e) => setDesc(e.target.value)} placeholder="VD: Cấp cho đơn vị tích hợp thiết bị Hikvision tầng 1" /></label>
        <div><LLabel required>Phạm vi quyền (Scopes)</LLabel>
          <div className="flex flex-col gap-2">
            {SCOPES.map((s) => {
              const on = scopes.includes(s.scope);
              return (
                <label key={s.scope} className={clsx('flex cursor-pointer items-start gap-3 rounded-xl border p-3 transition-colors', on ? 'border-blue-300 bg-blue-50/60 dark:border-blue-800 dark:bg-blue-950/30' : 'border-slate-200 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40')}>
                  <input type="checkbox" className="mt-0.5 h-4 w-4 accent-blue-600" checked={on} onChange={() => setScopes(on ? scopes.filter((x) => x !== s.scope) : [...scopes, s.scope])} />
                  <span className="flex flex-col gap-0.5"><span className="text-sm font-semibold text-slate-900 dark:text-white">{s.label}</span><span className="text-xs text-slate-500 dark:text-slate-400">{s.desc}</span></span>
                </label>
              );
            })}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block"><LLabel>Giới hạn tần suất (request / phút)</LLabel><LInput type="number" min={10} max={10000} value={rate} onChange={(e) => setRate(e.target.value)} /></label>
          <label className="block"><LLabel>Thời hạn hiệu lực</LLabel>
            <LSelect value={expiry} onChange={setExpiry}>
              {editing && <option value="keep">Giữ nguyên hạn hiện tại</option>}
              <option value="never">Không hết hạn</option><option value="30">30 ngày</option><option value="90">90 ngày</option><option value="180">180 ngày</option><option value="365">1 năm (365 ngày)</option>
            </LSelect></label>
        </div>
      </div>
    </LModal>
  );
}

function useCopy(toast) {
  const [copied, setCopied] = useState('');
  const copy = async (text, id, msg) => {
    try { await navigator.clipboard.writeText(text); setCopied(id); toast(msg); setTimeout(() => setCopied(''), 1800); } catch { toast('Không thể sao chép', 'error'); }
  };
  return [copied, copy];
}

export function FaceIdOneTimeModal({ item, orgName, toast, onClose }) {
  const g = buildGuide({ base: apiBase(), orgId: item.organization_id, orgName, keyName: item.name, scopes: item.scopes, apiKey: item.api_key });
  const [copied, copy] = useCopy(toast);
  return (
    <LModal open onClose={onClose} size="lg" icon={KeyRound} title="API Key FaceID mới đã sẵn sàng" footer={<LBtn size="sm" variant="primary" onClick={onClose}>Đóng</LBtn>}>
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300"><AlertTriangle size={16} className="shrink-0" /><span>Khóa bí mật chỉ hiển thị DUY NHẤT 1 LẦN tại cửa sổ này và không thể xem lại sau khi đóng. Hãy sao chép và gửi ngay cho đối tác qua kênh bảo mật.</span></div>
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs"><span className="font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">API Key (truyền qua header X-API-Key)</span><span className="text-slate-500 dark:text-slate-400">{orgName} (#{item.organization_id})</span></div>
          <code className="break-all rounded-lg bg-slate-100 px-3 py-2 font-mono text-sm font-semibold text-blue-700 dark:bg-slate-800 dark:text-blue-300">{item.api_key}</code>
          <div className="flex flex-wrap gap-2">
            <LBtn size="sm" variant="primary" icon={copied === 'key' ? Check : Copy} onClick={() => copy(item.api_key, 'key', 'Đã sao chép API Key vào bộ nhớ tạm.')}>{copied === 'key' ? 'Đã sao chép' : 'Sao chép API Key'}</LBtn>
            <LBtn size="sm" icon={copied === 'bundle' ? Check : Copy} onClick={() => copy(g.bundle, 'bundle', 'Đã sao chép gói hướng dẫn bàn giao cho đối tác.')}>{copied === 'bundle' ? 'Đã sao chép' : 'Sao chép gói bàn giao đối tác'}</LBtn>
          </div>
        </div>
        <pre className={PRE}>{g.bundle}</pre>
      </div>
    </LModal>
  );
}

export function FaceIdGuideModal({ item, orgName, toast, onClose }) {
  const base = apiBase();
  const g = buildGuide({ base, orgId: item.organization_id, orgName, keyName: item.name, scopes: item.scopes });
  const [copied, copy] = useCopy(toast);
  const Snip = ({ title, code }) => <div className="flex flex-col gap-1.5"><div className="text-xs font-bold text-slate-600 dark:text-slate-100">{title}</div><pre className={PRE}>{code}</pre></div>;
  return (
    <LModal open onClose={onClose} size="lg" icon={BookOpen} title="Hướng dẫn tích hợp gửi đối tác FaceID"
      footer={<><LBtn size="sm" icon={copied === 'b' ? Check : Copy} onClick={() => copy(g.bundle, 'b', 'Đã sao chép gói hướng dẫn bàn giao cho đối tác.')}>{copied === 'b' ? 'Đã sao chép' : 'Sao chép gói bàn giao đối tác'}</LBtn><LBtn size="sm" variant="primary" onClick={onClose}>Đóng</LBtn></>}>
      <div className="flex flex-col gap-4">
        <div className="grid gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-900/40 sm:grid-cols-2">
          <div><div className="text-2xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Base URL kết nối</div><code className="break-all font-mono text-xs text-blue-700 dark:text-blue-400">{base}</code></div>
          <div><div className="text-2xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Phạm vi doanh nghiệp (khóa cứng theo API Key)</div>
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">{orgName} (<code className="font-mono">compId={item.organization_id}</code>)</div></div>
        </div>
        <p className="m-0 text-xs text-slate-500 dark:text-slate-400">Gửi API Key qua HTTP Header X-API-Key (hoặc X-Webhook-Token / X-Face-Engine-Token / Authorization: Bearer). Không cần cấu hình .env trên máy chủ.</p>
        {g.hasSync && <Snip title="1. Kéo DB khuôn mặt (Scope: faceid:sync)" code={g.sync} />}
        {g.hasWebhook && <Snip title="2. Đẩy kết quả chấm công Webhook (Scope: faceid:webhook)" code={g.webhook} />}
        {g.hasRead && <Snip title="3. Tra cứu bảng công HR/ERP (Scope: faceid:read)" code={g.read} />}
      </div>
    </LModal>
  );
}
