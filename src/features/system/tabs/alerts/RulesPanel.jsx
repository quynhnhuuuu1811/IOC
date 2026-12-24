// Sub-tab "Quy tắc cảnh báo" (bản gốc: hàm il trong chunk Alerts).
import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
  AlertCircle, Bell, CameraOff, CheckCircle2, CirclePause, Clock, Code, Copy, Flame, HardDrive, Info, Mail, Pencil, Plus,
  RefreshCw, Save, Send, ShieldCheck, Trash2, Users, Wand2, Zap,
} from 'lucide-react';
import { api, listOf, useApi } from '@/lib/api';
import { Button, ConfirmDialog, Dialog, SearchInput, Table, TBody, TableMessage, Td, Th, THead, Tr, toast } from '../../components/ui';
import { LabeledSelect } from './ui';
import {
  AI_ALERT_TYPES, ALERT_TYPES, SEVERITIES, SEVERITY_PILL, alertTypeLabel, conditionLabel, defaultCondition, scheduleLabel,
} from './constants';

const RULES = '/alerts/rules';
const PARAMS = { skip: 0, limit: 100 };
const CHANNELS = [
  { id: 'web', label: 'Chuông thông báo Web', icon: Bell },
  { id: 'telegram', label: 'Telegram', icon: Send },
  { id: 'email', label: 'Email', icon: Mail },
];
const visibleChannels = (chs) => (Array.isArray(chs) ? chs : []).filter((c) => c !== 'zalo');
const INPUT = 'w-full px-3 py-2 text-xs bg-white dark:bg-[#0f172a] text-slate-900 dark:text-slate-100 border border-slate-200 dark:border-slate-700 rounded-lg focus:outline-none focus:border-blue-500 transition-all';
const REQ = <span className="text-red-500 ml-1">*</span>;

function nextCode(type, rules) {
  const prefix = AI_ALERT_TYPES.includes(type) ? `AI-${type}` : type === 'CAMERA' ? 'CAM-OFFLINE' : type === 'STORAGE' ? 'STORAGE-FULL' : type;
  let i = 1;
  const codes = new Set(rules.map((r) => r.code));
  while (codes.has(`${prefix}-${String(i).padStart(2, '0')}`)) i += 1;
  return `${prefix}-${String(i).padStart(2, '0')}`;
}
function blankRule(type = 'PLATE', rules = []) {
  return { code: nextCode(type, rules), name: '', description: '', alert_type: type, condition_config: defaultCondition(type), severity: 'HIGH', channels: ['web', 'telegram'], is_enabled: true, scope: 'global', recipients: [] };
}

function StatCard({ label, value, valueCls, icon: Icon, iconCls }) {
  return (
    <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-xl p-3.5 flex items-center justify-between shadow-2xs">
      <div>
        <div className="text-xs font-medium text-slate-500 dark:text-slate-400">{label}</div>
        <div className={`text-xl font-bold mt-0.5 font-mono ${valueCls}`}>{value}</div>
      </div>
      <div className={`w-9 h-9 rounded-lg grid place-items-center ${iconCls}`}><Icon size={18} /></div>
    </div>
  );
}

function RuleModal({ open, rule, rules, onClose, onSaved, onDelete }) {
  const editing = !!rule?.id;
  const [form, setForm] = useState(() => (rule ? { ...rule, channels: visibleChannels(rule.channels) } : blankRule('PLATE', rules)));
  const [json, setJson] = useState(() => JSON.stringify((rule || form).condition_config || {}, null, 2));
  const [jsonErr, setJsonErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const schedMode = String(form.condition_config?.schedule?.mode || 'inherit_global').toLowerCase();
  const isAi = AI_ALERT_TYPES.includes(form.alert_type);
  const conf = Number(form.condition_config?.min_confidence ?? 0.75);

  const setCondition = (c) => { set({ condition_config: c }); setJson(JSON.stringify(c, null, 2)); setJsonErr(''); };
  const save = async () => {
    if (!form.code?.trim() || !form.name?.trim()) { setErr('Vui lòng nhập đầy đủ Mã quy tắc và Tên quy tắc.'); return; }
    let cond = form.condition_config;
    try { cond = JSON.parse(json || '{}'); } catch { setJsonErr('JSON không hợp lệ'); return; }
    setBusy(true); setErr('');
    try {
      const body = { ...form, condition_config: cond, conditions: cond, enabled: form.is_enabled };
      if (editing) await api.put(`${RULES}/${rule.id}`, body); else await api.post(RULES, body);
      toast(editing ? 'Cập nhật quy tắc thành công' : 'Tạo quy tắc thành công');
      onSaved();
    } catch (e) { setErr(e?.message || 'Lưu quy tắc thất bại'); } finally { setBusy(false); }
  };

  return (
    <Dialog open={open} onClose={onClose} busy={busy} size="lg" icon={<ShieldCheck size={20} />} title={editing ? `Sửa quy tắc (${rule.code})` : 'Tạo quy tắc'}
      footer={(
        <div className="flex items-center justify-between w-full gap-2">
          <div>{editing && <Button variant="danger" size="sm" onClick={() => onDelete(rule)} disabled={busy}><Trash2 size={14} /><span>Xóa</span></Button>}</div>
          <div className="flex items-center gap-2 ml-auto">
            <Button variant="secondary" size="sm" onClick={onClose} disabled={busy}>Hủy</Button>
            <Button variant="primary" size="sm" onClick={save} loading={busy}><Save size={14} /><span>{editing ? 'Cập nhật' : 'Tạo mới'}</span></Button>
          </div>
        </div>
      )}>
      <div className="flex flex-col gap-4">
        {err && <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-600 dark:text-red-400 text-xs font-semibold flex items-center gap-2"><AlertCircle size={15} className="shrink-0" /><span>{err}</span></div>}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center justify-start gap-1 text-xs font-semibold text-slate-700 dark:text-slate-100"><span>Mã quy tắc</span>{REQ}</label>
              {!editing && (
                <button type="button" onClick={() => set({ code: nextCode(form.alert_type, rules) })} className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer">
                  <Wand2 size={11} /><span>Gợi ý mã</span>
                </button>
              )}
            </div>
            <input type="text" className={`${INPUT} disabled:opacity-60 disabled:bg-slate-100 dark:disabled:bg-slate-800`} value={form.code} disabled={editing} onChange={(e) => set({ code: e.target.value.toUpperCase() })} placeholder="Nhập mã quy tắc cảnh báo..." />
          </div>
          <div className="flex flex-col gap-1">
            <label className="inline-flex items-center justify-start gap-1 text-xs font-semibold text-slate-700 dark:text-slate-100"><span>Tên quy tắc</span>{REQ}</label>
            <input type="text" className={INPUT} value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Nhập tên quy tắc cảnh báo..." />
          </div>
          <div className="sm:col-span-2 flex flex-col gap-1">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-100">Mô tả</label>
            <input type="text" className={INPUT} value={form.description || ''} onChange={(e) => set({ description: e.target.value })} placeholder="Mô tả hành vi kích hoạt cảnh báo..." />
          </div>
          <LabeledSelect label={<span className="inline-flex items-center gap-1"><span>Loại cảnh báo</span>{REQ}</span>} value={form.alert_type} options={ALERT_TYPES}
            onChange={(v) => { const c = editing ? form.condition_config : defaultCondition(v); set({ alert_type: v, code: editing ? form.code : nextCode(v, rules) }); if (!editing) setCondition(c); }} />
          <LabeledSelect label={<span className="inline-flex items-center gap-1"><span>Mức độ</span>{REQ}</span>} value={form.severity} options={SEVERITIES.map((s) => ({ value: s, label: s }))} onChange={(v) => set({ severity: v })} />
          <LabeledSelect label={<span className="inline-flex items-center gap-1"><span>Phạm vi</span>{REQ}</span>} value={form.scope || 'global'} onChange={(v) => set({ scope: v })}
            options={[{ value: 'global', label: 'Toàn hệ thống (Global)' }, { value: 'organization', label: 'Doanh nghiệp (Organization)' }, { value: 'department', label: 'Phòng ban (Department)' }]} />
          <div className="flex items-center pt-5">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input type="checkbox" className="w-4 h-4 rounded text-[var(--color-primary,#0284c7)] focus:ring-[var(--color-primary,#0284c7)] cursor-pointer" checked={!!form.is_enabled} onChange={(e) => set({ is_enabled: e.target.checked })} />
              <span className="text-xs font-semibold text-slate-700 dark:text-slate-100">Trạng thái</span>
            </label>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="inline-flex items-center gap-1 text-xs font-semibold text-slate-700 dark:text-slate-100"><span>Kênh gửi</span>{REQ}</label>
          <div className="flex flex-wrap items-center gap-2">
            {CHANNELS.map((c) => {
              const on = form.channels.includes(c.id);
              return (
                <button key={c.id} type="button" onClick={() => set({ channels: on ? form.channels.filter((x) => x !== c.id) : [...form.channels, c.id] })}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${on ? 'bg-[var(--color-primary,#0284c7)] text-white border-[var(--color-primary,#0284c7)] shadow-2xs' : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700'}`}>
                  <c.icon size={13} /><span>{c.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-xl flex flex-col gap-3">
          <div className="flex items-start gap-2">
            <Clock size={15} className="text-sky-500 shrink-0 mt-0.5" />
            <div>
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100">Khung thời gian áp dụng cảnh báo (T2 – CN, 00:00 – 24:00)</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">Chọn khoảng ngày và giờ quy tắc này được phép phát cảnh báo.</div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {[['inherit_global', 'Theo khung giờ chung'], ['always', 'Luôn báo 24/7'], ['custom', 'Tùy chỉnh ngày & giờ (00:00–24:00)']].map(([id, label]) => (
              <button key={id} type="button" onClick={() => setCondition({ ...form.condition_config, schedule: id === 'inherit_global' ? undefined : { mode: id, slots: [] } })}
                className={`px-2.5 py-1.5 text-xs font-semibold rounded-md border transition-colors cursor-pointer ${schedMode === id ? 'bg-slate-700 text-white border-slate-700' : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100'}`}>
                {label}
              </button>
            ))}
          </div>
        </div>

        {isAi && (
          <div className="p-3.5 bg-sky-50/70 dark:bg-sky-950/25 border border-sky-200/80 dark:border-sky-800/50 rounded-xl flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-sky-800 dark:text-sky-200 flex items-center gap-1.5"><Zap size={14} className="text-sky-600" />Ngưỡng độ tin cậy AI tối thiểu (min_confidence):</span>
              <span className="px-2 py-0.5 rounded bg-sky-600 text-white text-[11px] font-bold">{Math.round(conf * 100)}%</span>
            </div>
            <input type="range" min={0} max={100} value={Math.round(conf * 100)} onChange={(e) => setCondition({ ...form.condition_config, min_confidence: Number(e.target.value) / 100 })} className="w-full accent-sky-600" />
          </div>
        )}

        <div className="flex flex-col gap-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-slate-700 dark:text-slate-100">Cấu hình điều kiện chi tiết (JSON)</label>
            <button type="button" className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              onClick={() => { try { setJson(JSON.stringify(JSON.parse(json), null, 2)); setJsonErr(''); } catch { setJsonErr('JSON không hợp lệ'); } }}>
              <Code size={11} /><span>Định dạng JSON</span>
            </button>
          </div>
          <textarea rows={3} className={`${INPUT} font-mono min-h-[56px]`} value={json} onChange={(e) => setJson(e.target.value)} />
          {jsonErr && <span className="text-[11px] font-semibold text-red-600">{jsonErr}</span>}
        </div>

        <div className="p-3.5 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-700/80 rounded-xl flex flex-col gap-3">
          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5"><Users size={14} className="text-blue-500" />Danh sách người nhận cảnh báo riêng của quy tắc này</div>
          {(form.recipients || []).length === 0 && <div className="text-[11px] italic text-slate-500">Chưa có người nhận riêng — quy tắc sẽ dùng cấu hình kênh nhận chung.</div>}
        </div>
      </div>
    </Dialog>
  );
}

export default function RulesPanel() {
  const qc = useQueryClient();
  const q = useApi(RULES, PARAMS);
  const rules = useMemo(() => listOf(q.data), [q.data]);
  const [search, setSearch] = useState('');
  const [type, setType] = useState('');
  const [severity, setSeverity] = useState('');
  const [status, setStatus] = useState('');
  const [limit, setLimit] = useState(100);
  const [modal, setModal] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toggling, setToggling] = useState(null);

  const stats = useMemo(() => ({
    total: rules.length,
    enabled: rules.filter((r) => r.is_enabled).length,
    disabled: rules.filter((r) => !r.is_enabled).length,
    critical: rules.filter((r) => ['CRITICAL', 'HIGH'].includes(r.severity)).length,
  }), [rules]);
  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return rules.filter((r) => (!type || r.alert_type === type) && (!severity || r.severity === severity) && (!status || String(!!r.is_enabled) === status)
      && (!s || [r.code, r.name, r.description].some((x) => String(x || '').toLowerCase().includes(s)))).slice(0, limit);
  }, [rules, search, type, severity, status, limit]);
  const hasFilter = !!(search.trim() || type || severity || status);

  const refresh = () => qc.invalidateQueries({ queryKey: [RULES] });
  const openCreate = (t) => setModal({ key: Date.now(), rule: t ? { ...blankRule(t, rules), id: undefined, name: t === 'CAMERA' ? 'Camera mất tín hiệu' : 'Lưu trữ sắp đầy', severity: 'HIGH' } : null });
  const toggle = async (r, e) => {
    e.stopPropagation();
    setToggling(r.id);
    try { await api.put(`${RULES}/${r.id}`, { ...r, is_enabled: !r.is_enabled, enabled: !r.is_enabled }); await refresh(); toast(!r.is_enabled ? 'Đã bật quy tắc' : 'Đã tắt quy tắc'); } catch { toast('Cập nhật trạng thái thất bại', 'error'); } finally { setToggling(null); }
  };
  const duplicate = (r, e) => {
    e.stopPropagation();
    setModal({ key: Date.now(), rule: { ...r, id: undefined, code: nextCode(r.alert_type, rules), name: `${r.name} (bản sao)` } });
  };
  const doDelete = async () => {
    setDeleting(true);
    try { await api.del(`${RULES}/${confirm.id}`); await refresh(); toast('Đã xóa quy tắc'); setConfirm(null); setModal(null); } catch { toast('Xóa quy tắc thất bại', 'error'); } finally { setDeleting(false); }
  };

  const quickBtn = 'inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-lg bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 hover:border-sky-500 hover:text-sky-600 dark:hover:text-sky-400 transition-colors cursor-pointer';
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 px-3.5 py-2.5 bg-sky-50/70 dark:bg-sky-950/25 border border-sky-200/80 dark:border-sky-800/50 rounded-xl">
        <div className="flex items-start sm:items-center gap-2 text-xs text-sky-900 dark:text-sky-200">
          <Info size={15} className="text-sky-600 dark:text-sky-400 shrink-0 mt-0.5 sm:mt-0" />
          <span>Quy tắc cảnh báo hoạt động độc lập với hệ thống SOP. Tổ chức không bật SOP hoặc AI vẫn có thể tạo các cảnh báo cơ bản như camera mất tín hiệu hay dung lượng lưu trữ sắp đầy.</span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0 flex-wrap">
          <button type="button" onClick={() => openCreate('CAMERA')} className={quickBtn}><CameraOff size={12} className="text-rose-500" /><span>+ Camera mất tín hiệu</span></button>
          <button type="button" onClick={() => openCreate('STORAGE')} className={quickBtn}><HardDrive size={12} className="text-amber-600" /><span>+ Lưu trữ sắp đầy</span></button>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Tổng quy tắc" value={stats.total} valueCls="text-slate-900 dark:text-white" icon={ShieldCheck} iconCls="bg-blue-500/10 text-blue-600 dark:text-blue-400" />
        <StatCard label="Đang kích hoạt" value={stats.enabled} valueCls="text-emerald-600 dark:text-emerald-400" icon={CheckCircle2} iconCls="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" />
        <StatCard label="Đang tạm dừng" value={stats.disabled} valueCls="text-slate-600 dark:text-slate-300" icon={CirclePause} iconCls="bg-slate-500/10 text-slate-600 dark:text-slate-400" />
        <StatCard label="Mức cao / Khẩn cấp" value={stats.critical} valueCls="text-red-600 dark:text-red-400" icon={Flame} iconCls="bg-red-500/10 text-red-600 dark:text-red-400" />
      </div>

      <div className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex flex-col gap-4 shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 m-0 flex items-center gap-2"><ShieldCheck size={16} className="text-blue-600 dark:text-blue-400" /><span>Danh sách quy tắc cảnh báo</span></h3>
          <div className="flex items-center gap-2">
            {hasFilter && <Button variant="secondary" size="sm" onClick={() => { setSearch(''); setType(''); setSeverity(''); setStatus(''); }}><span>Xóa bộ lọc</span></Button>}
            <Button variant="secondary" size="sm" onClick={() => q.refetch()} disabled={q.isFetching}><RefreshCw size={13} className={q.isFetching ? 'animate-spin' : ''} /><span>Tải lại</span></Button>
            <Button variant="primary" size="sm" onClick={() => openCreate()}><Plus size={14} /><span>Thêm quy tắc</span></Button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3 items-end min-w-0">
          <div className="lg:col-span-3 min-w-0 w-full"><SearchInput value={search} onChange={setSearch} placeholder="Tìm theo mã, tên hoặc mô tả quy tắc..." className="w-full" /></div>
          <div className="lg:col-span-3 min-w-0 w-full"><LabeledSelect label="Loại cảnh báo" value={type} onChange={setType} options={[{ value: '', label: 'Tất cả loại cảnh báo' }, ...ALERT_TYPES]} /></div>
          <div className="lg:col-span-2 min-w-0 w-full"><LabeledSelect label="Mức độ" value={severity} onChange={setSeverity} options={[{ value: '', label: 'Tất cả mức độ' }, ...SEVERITIES.map((s) => ({ value: s, label: s }))]} /></div>
          <div className="lg:col-span-2 min-w-0 w-full"><LabeledSelect label="Trạng thái" value={status} onChange={setStatus} options={[{ value: '', label: 'Tất cả' }, { value: 'true', label: 'Đang bật (Enabled)' }, { value: 'false', label: 'Đang tắt (Disabled)' }]} /></div>
          <div className="lg:col-span-2 min-w-0 w-full"><LabeledSelect label="Hiển thị" value={String(limit)} onChange={(v) => setLimit(Number(v) || 100)} options={[50, 100, 200, 500].map((n) => ({ value: String(n), label: String(n) }))} /></div>
        </div>

        <Table>
          <THead>
            <Th>Mã quy tắc</Th><Th>Tên quy tắc</Th><Th>Loại cảnh báo</Th><Th>Điều kiện</Th><Th>Khung giờ</Th><Th>Mức độ</Th><Th>Kênh gửi</Th><Th>Trạng thái</Th><Th align="right">Hành động</Th>
          </THead>
          <TBody>
            {q.isLoading && <TableMessage colSpan={9}>Đang tải...</TableMessage>}
            {filtered.map((r) => {
              const sched = r.condition_config?.schedule;
              const mode = String(sched?.mode || 'inherit_global').toLowerCase();
              const recipients = (Array.isArray(r.recipients) ? r.recipients : []).filter((x) => String(x?.channel || '').toLowerCase() !== 'zalo').length;
              return (
                <Tr key={r.id} onClick={() => setModal({ key: r.id, rule: r })} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <Td><code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[11px] text-blue-600 dark:text-blue-400 font-bold whitespace-nowrap">{r.code}</code></Td>
                  <Td className="max-w-xs">
                    <div className="text-slate-900 dark:text-slate-100 text-xs font-semibold truncate">{r.name}</div>
                    {r.description && <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">{r.description}</div>}
                  </Td>
                  <Td className="text-slate-600 dark:text-slate-300 text-xs whitespace-nowrap"><span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700">{alertTypeLabel(r.alert_type)}</span></Td>
                  <Td className="whitespace-nowrap"><span className="px-2 py-0.5 rounded bg-blue-50 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 border border-blue-200/70 dark:border-blue-800/60 font-mono text-[11px] font-semibold">{conditionLabel(r)}</span></Td>
                  <Td className="whitespace-nowrap">
                    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-semibold border ${mode === 'custom' ? 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/30' : mode === 'always' ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 border-slate-200 dark:border-slate-700'}`}>
                      <Clock size={10} /><span>{scheduleLabel(sched)}</span>
                    </span>
                  </Td>
                  <Td className="whitespace-nowrap"><span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold border ${SEVERITY_PILL(r.severity)}`}>{r.severity}</span></Td>
                  <Td>
                    <div className="flex flex-wrap items-center gap-1">
                      {visibleChannels(r.channels).map((c) => (
                        <span key={c} className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700 capitalize">
                          {c === 'web' && <Bell size={10} className="text-amber-500" />}
                          {c === 'telegram' && <Send size={10} className="text-sky-500" />}
                          {c === 'email' && <Mail size={10} className="text-emerald-500" />}
                          <span>{c}</span>
                        </span>
                      ))}
                      {recipients > 0 && <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20"><Users size={10} /><span>{recipients}</span></span>}
                    </div>
                  </Td>
                  <Td className="whitespace-nowrap">
                    <button type="button" role="switch" aria-checked={!!r.is_enabled} onClick={(e) => toggle(r, e)} disabled={toggling === r.id}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border transition-all cursor-pointer ${r.is_enabled ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30 hover:bg-emerald-500/20' : 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20 hover:bg-slate-500/20'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${r.is_enabled ? 'bg-emerald-500' : 'bg-slate-400'}`} />{r.is_enabled ? 'Bật' : 'Tắt'}
                    </button>
                  </Td>
                  <Td align="right">
                    <div className="inline-flex items-center justify-end gap-1" onClick={(e) => e.stopPropagation()}>
                      <Button variant="secondary" size="sm" iconOnly title="Sửa quy tắc" aria-label="Sửa quy tắc" onClick={() => setModal({ key: r.id, rule: r })}><Pencil size={13} /></Button>
                      <Button variant="secondary" size="sm" iconOnly title="Nhân bản" aria-label="Nhân bản" onClick={(e) => duplicate(r, e)}><Copy size={13} /></Button>
                      <Button variant="danger" size="sm" iconOnly title="Xóa" aria-label="Xóa" onClick={() => setConfirm(r)}><Trash2 size={13} /></Button>
                    </div>
                  </Td>
                </Tr>
              );
            })}
            {!q.isLoading && filtered.length === 0 && <TableMessage colSpan={9}>{q.isError ? 'Dịch vụ cảnh báo ngoại tuyến' : 'Chưa có quy tắc nào'}</TableMessage>}
          </TBody>
        </Table>

        <div className="flex items-center justify-between pt-2 border-t border-slate-200 dark:border-slate-800">
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono">Hiển thị: {filtered.length} quy tắc (skip: 0, limit: {limit})</span>
          <div className="flex items-center gap-2">
            <Button variant="secondary" size="sm" disabled>Trang trước</Button>
            <Button variant="secondary" size="sm" disabled={rules.length < limit}>Trang sau</Button>
          </div>
        </div>
      </div>

      {modal && <RuleModal key={modal.key} open rule={modal.rule} rules={rules} onClose={() => setModal(null)} onSaved={() => { setModal(null); refresh(); }} onDelete={(r) => setConfirm(r)} />}
      <ConfirmDialog open={!!confirm} title="Xác nhận xóa" description={confirm ? `Bạn có chắc chắn muốn xóa quy tắc "${confirm.code}"?` : ''} onClose={() => setConfirm(null)} onConfirm={doDelete} loading={deleting} />
    </div>
  );
}

