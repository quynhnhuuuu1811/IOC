// Quản lý thiết bị biên (Edge Nodes) — /admin/edge-nodes
import { useEffect, useMemo, useState } from 'react';
import { Server, Wifi, AlertTriangle, Camera, RefreshCw, RotateCcw, Shuffle, Plus, Cpu } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useApi, listOf, api } from '@/lib/api';
import { LBtn, LConfirm, LKpi, LModal, LSearch, LSelect, useLToast } from './components/AdminEdgeNodesUi';
import { useOrganizations, copyText } from './components/EdgeNodeShared';
import EdgeNodeRow from './components/EdgeNodeRow';
import EdgeNodeFormModal from './components/EdgeNodeFormModal';
import EdgeNodeDetailModal from './components/EdgeNodeDetailModal';
import EdgeNodeAssignModal from './components/EdgeNodeAssignModal';
import EdgeNodeAutoBalanceModal from './components/EdgeNodeAutoBalanceModal';

const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
const isActive = (a) => String(a.status || 'ACTIVE').toUpperCase() === 'ACTIVE';
const Lbl = ({ children }) => <span className="pl-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">{children}</span>;

export default function AdminEdgeNodes() {
  const qc = useQueryClient();
  const [toast, toastNode] = useLToast();
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('all');
  const [type, setType] = useState('all');
  const [org, setOrg] = useState('all');
  const [form, setForm] = useState(null); // { node } | null
  const [detail, setDetail] = useState(null);
  const [assign, setAssign] = useState(null);
  const [confirm, setConfirm] = useState(null);
  const [confirming, setConfirming] = useState(false);
  const [menu, setMenu] = useState(null);
  const [probing, setProbing] = useState(null);
  const [newKey, setNewKey] = useState(null);
  const [balanceOpen, setBalanceOpen] = useState(false);
  const [bal, setBal] = useState({ module: 'ALL', rebalanceManual: false, includeOffline: false });
  const [balancing, setBalancing] = useState(false);

  const nodesQ = useApi('/edge-nodes', { node_type: type !== 'all' ? type : undefined, status: status !== 'all' ? status.toUpperCase() : undefined, organization_id: org !== 'all' && org !== 'global' ? org : undefined }, { refetchInterval: 15000 });
  const assignQ = useApi('/assignments', undefined, { refetchInterval: 15000 });
  const workersQ = useApi('/edge-nodes/discovered-workers', undefined, { refetchInterval: 15000 });
  const organizations = useOrganizations();
  const nodes = listOf(nodesQ.data);
  const assignments = listOf(assignQ.data);
  const workers = Array.isArray(workersQ.data?.unregistered) ? workersQ.data.unregistered : [];
  const orgMap = useMemo(() => Object.fromEntries(organizations.map((o) => [Number(o.id), o.name])), [organizations]);
  const orgName = (n) => n.organization_name || orgMap[Number(n.organization_id)] || (n.organization_id ? `#${n.organization_id}` : '');

  useEffect(() => { const close = () => setMenu(null); document.addEventListener('mousedown', close); return () => document.removeEventListener('mousedown', close); }, []);

  const perNode = useMemo(() => {
    const count = {}; const usage = {};
    assignments.filter(isActive).forEach((a) => {
      count[a.edge_node_id] = (count[a.edge_node_id] || 0) + 1;
      if (String(a.role || 'PRIMARY').toUpperCase() !== 'PRIMARY') return;
      const k = String(a.service_code || '').toUpperCase(); if (!k) return;
      usage[a.edge_node_id] = { ...usage[a.edge_node_id], [k]: (usage[a.edge_node_id]?.[k] || 0) + 1 };
    });
    return { count, usage };
  }, [assignments]);
  const stats = useMemo(() => {
    const s = { total: nodes.length, online: 0, offline: 0, degraded: 0, maintenance: 0 };
    nodes.forEach((n) => { const k = String(n.status || '').toLowerCase(); if (s[k] !== undefined) s[k]++; });
    return s;
  }, [nodes]);
  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    return nodes.filter((n) => {
      const inv = n.inventory || n.observed_inventory || {};
      const text = [n.name, n.code, n.ip_address, n.last_seen_ip, n.hostname, inv.hostname, n.model, n.hardware_model, inv.device_model, orgName(n)].filter(Boolean).join(' ').toLowerCase();
      const okQ = !q || text.includes(q) || norm(text).includes(norm(q));
      const okStatus = status === 'all' || String(n.status || '').toLowerCase() === status;
      const okType = type === 'all' || String(n.node_type || '').toUpperCase() === type;
      const okOrg = org === 'all' || (org === 'global' ? !(Number(n.organization_id) > 0) : Number(org) === Number(n.organization_id));
      return okQ && okStatus && okType && okOrg;
    });
  }, [nodes, search, status, type, org, orgMap]); // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = () => qc.invalidateQueries({ predicate: (x) => /^\/(edge-nodes|assignments)/.test(String(x.queryKey[0])) });
  const filtered = !!(search.trim() || status !== 'all' || type !== 'all' || org !== 'all');
  const reset = () => { setSearch(''); setStatus('all'); setType('all'); setOrg('all'); };

  const probe = async (n) => {
    setProbing(n.id);
    try {
      const r = await api.post(`/edge-nodes/${n.id}/probe`, {});
      if (r?.ok) { const t = r.telemetry || {}; toast(`Kết nối SSH ${r.target || n.ip_address || n.code} thành công (CPU ${t.cpu_percent ?? '—'}%, Nhiệt độ ${t.gpu_temp_c ?? t.temperature_c ?? '—'}°C)`); refresh(); }
      else toast([r?.error, r?.hint].filter(Boolean).join(' — ') || 'Không thu thập được thông số SSH', 'warning');
    } catch (e) { toast(`Không thu thập được thông số SSH: ${e.body?.detail || e.message}`, 'error'); } finally { setProbing(null); }
  };
  const sendCommand = async (n, cmd) => {
    const id = typeof crypto !== 'undefined' && crypto.randomUUID ? crypto.randomUUID() : `cmd-${Date.now()}`;
    try { await api.post(`/edge-nodes/${n.id}/commands/${encodeURIComponent(cmd)}`, { command_id: id, payload: {} }); toast(`Lệnh đã được gửi thành công: ${cmd}`); }
    catch (e) { toast(`Gửi lệnh thất bại: ${e.message}`, 'error'); }
  };
  const onCommand = (n, cmd) => {
    setMenu(null);
    if (cmd === 'reboot-host') setConfirm({ title: 'Khởi động lại Node', description: 'Bạn có chắc chắn muốn reboot node này? Tất cả camera trên node sẽ bị gián đoạn.', tone: 'warning', action: () => sendCommand(n, cmd) });
    else sendCommand(n, cmd);
  };
  const askDelete = (n) => setConfirm({
    title: 'Xóa', tone: 'danger', description: `Xóa edge node "${n.name || n.code || n.id}"? Các bản gán camera và dữ liệu liên quan trên server sẽ bị xóa theo.`,
    action: async () => { try { await api.del(`/edge-nodes/${n.id}`); toast('Đã xóa edge node'); refresh(); } catch (e) { toast(`Xóa edge node thất bại: ${e.message}`, 'error'); } },
  });
  const runConfirm = async () => { setConfirming(true); try { await confirm.action(); setConfirm(null); } finally { setConfirming(false); } };
  const runBalance = async () => {
    setBalancing(true);
    try {
      const r = await api.post('/edge-nodes/ai-dispatch/auto-balance', { module_code: bal.module === 'ALL' ? '' : bal.module, rebalance_manual: bal.rebalanceManual, include_offline: bal.includeOffline });
      const d = r?.data && !Array.isArray(r.data) ? r.data : r;
      toast(`Đã phân bổ ${d?.assigned ?? 0} cam mới, chuyển ${d?.reassigned ?? 0} cam (còn ${d?.unassigned_remaining ?? 0} cam chưa có node AUTO phù hợp).`);
      setBalanceOpen(false); refresh();
    } catch (e) { toast(`Tự động phân bổ thất bại: ${e.body?.detail || e.message}`, 'error'); } finally { setBalancing(false); }
  };
  const registerWorker = (w) => {
    const code = String(w.worker_id || '').trim(); if (!code) return;
    const mods = Array.isArray(w.modules) ? w.modules : [];
    setForm({ node: { name: w.hostname ? `${code} (${w.hostname})` : code, code, node_type: mods.length > 1 ? 'SERVER' : 'BOX', dispatch_mode: 'AUTO', ai_modules: mods, status: 'ONLINE', protocol: 'SSH', agent_port: 22, ip_address: w.ip_address || '', max_cameras: w.active_cameras > 0 ? Math.max(8, Number(w.active_cameras)) : 8 } });
  };
  const onSaved = (saved) => {
    setForm(null);
    if (saved?.agent_api_key_once) setNewKey({ name: saved.name || saved.code, code: saved.code, key: saved.agent_api_key_once });
    refresh();
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <LKpi label="Tổng thiết bị biên" value={stats.total} icon={Server} tone="blue" mono labelBold />
        <LKpi label="Trực tuyến" value={stats.online} icon={Wifi} tone="emerald" mono labelBold />
        <LKpi label="Ngoại tuyến / Suy giảm" value={stats.offline + stats.degraded} icon={AlertTriangle} tone="rose" mono labelBold />
        <LKpi label="Camera đang phân bổ" value={assignments.filter(isActive).length} icon={Camera} tone="indigo" mono labelBold />
      </div>

      <div className="relative flex w-full min-w-0 max-w-full flex-col gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a] sm:p-5">
        {nodesQ.error && (
          <div role="alert" className="flex items-center justify-between gap-3 rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs text-rose-700 dark:border-rose-800 dark:bg-rose-950/40 dark:text-rose-300">
            <span className="flex items-center gap-2 font-medium"><AlertTriangle size={16} />{nodesQ.error.body?.detail || nodesQ.error.message || 'Không thể tải danh sách thiết bị biên'}</span>
            <LBtn size="sm" icon={RefreshCw} onClick={() => nodesQ.refetch()}>Thử lại</LBtn>
          </div>
        )}
        <div className="relative z-30 flex flex-col gap-3 border-b border-slate-200 pb-3 dark:border-slate-800 xl:flex-row xl:items-end xl:justify-between">
          <div className="flex min-w-0 flex-1 flex-wrap items-end gap-3">
            <div className="flex min-w-[200px] max-w-full flex-1 flex-col gap-1 sm:flex-[1.5]"><Lbl>Tìm kiếm</Lbl><LSearch value={search} onChange={setSearch} placeholder="Tìm kiếm theo tên, mã node..." /></div>
            <div className="flex min-w-[140px] flex-1 flex-col gap-1 sm:flex-[0.8]"><Lbl>Trạng Thái</Lbl>
              <LSelect value={status} onChange={setStatus}>
                <option value="all">Tất cả ({stats.total})</option><option value="online">Trực tuyến ({stats.online})</option><option value="offline">Ngoại tuyến ({stats.offline})</option>
                <option value="degraded">Suy giảm ({stats.degraded})</option><option value="maintenance">Bảo trì ({stats.maintenance})</option>
              </LSelect></div>
            <div className="flex min-w-[130px] flex-1 flex-col gap-1 sm:flex-[0.8]"><Lbl>Loại Node</Lbl>
              <LSelect value={type} onChange={setType}><option value="all">Tất Cả Loại</option><option value="BOX">BOX</option><option value="SERVER">MÁY CHỦ</option></LSelect></div>
            <div className="flex min-w-[160px] flex-1 flex-col gap-1 sm:flex-[1]"><Lbl>Đơn vị</Lbl>
              <LSelect value={org} onChange={setOrg}>
                <option value="all">Tất cả đơn vị</option><option value="global">Toàn hệ thống (Dùng chung đa tổ chức)</option>
                {organizations.map((o) => <option key={o.id} value={String(o.id)}>{o.name}</option>)}
              </LSelect></div>
          </div>
          <div className="flex w-full items-center gap-2 sm:w-auto xl:mb-[1px] xl:self-end">
            {filtered && <LBtn icon={RotateCcw} className="text-[13px]" onClick={reset}>Xóa bộ lọc</LBtn>}
            <LBtn iconOnly icon={RefreshCw} title="Làm mới" onClick={refresh} />
            <LBtn icon={Shuffle} className="text-[13px]" onClick={() => setBalanceOpen(true)}>Tự chia tải AI</LBtn>
            <LBtn variant="primary" icon={Plus} className="flex-1 text-[13px] sm:min-w-[140px] sm:flex-initial" onClick={() => setForm({ node: null })}>Thêm Node</LBtn>
          </div>
        </div>

        {workers.length > 0 && (
          <div className="flex flex-col gap-3 rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 dark:border-indigo-800/70 dark:bg-indigo-950/30">
            <div className="flex items-start gap-2.5">
              <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-indigo-500/15 text-indigo-600 dark:text-indigo-400"><Cpu size={16} /></div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-bold text-indigo-900 dark:text-indigo-200">Phát hiện AI Worker đang kết nối chưa khai báo ({workers.length})</div>
                <p className="m-0 mt-0.5 text-xs leading-relaxed text-indigo-700/90 dark:text-indigo-300/80">Các thiết bị AI dưới đây đang gửi Heartbeat MQTT lên VMS nhưng chưa có trong danh sách Thiết bị biên. Nhấn Đăng ký ngay để tự điền đúng Mã thiết bị (AI_WORKER_ID).</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              {workers.map((w) => (
                <div key={w.worker_id} className="flex flex-wrap items-center gap-2 rounded-lg border border-indigo-200/80 bg-white px-3 py-2 dark:border-indigo-800/60 dark:bg-slate-900/90">
                  <code className="font-mono text-xs font-bold text-slate-900 dark:text-white">{w.worker_id}</code>
                  {(w.hostname || w.soc) && <span className="text-xs text-slate-500 dark:text-slate-400">{[w.hostname, w.soc && String(w.soc).toUpperCase()].filter(Boolean).join(' · ')}</span>}
                  {(w.modules || []).map((m) => <span key={m} className="inline-flex items-center rounded border border-indigo-500/20 bg-indigo-500/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-indigo-700 dark:text-indigo-300">{m}</span>)}
                  {w.active_cameras > 0 && <span className="font-mono text-[11px] text-emerald-600 dark:text-emerald-400">{w.active_cameras} cam</span>}
                  <LBtn size="sm" variant="primary" icon={Plus} onClick={() => registerWorker(w)}>Đăng ký ngay</LBtn>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="w-full overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
          <table className="w-full min-w-[1080px] border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-100/90 text-[11.5px] font-semibold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-slate-900/80 dark:text-slate-400">
                {['Tên', 'Mã', 'Loại', 'IP:Port', 'Trạng Thái', 'Tối đa Camera', 'CPU / GPU', 'Stack', 'Heartbeat cuối'].map((h) => <th key={h} className="p-3 px-4">{h}</th>)}
                <th className="p-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {nodesQ.isLoading ? (
                <tr><td colSpan={10} className="p-10 text-center text-sm text-slate-500">Đang tải danh sách Edge Node...</td></tr>
              ) : rows.length ? rows.map((n) => (
                <EdgeNodeRow key={n.id} n={n} orgName={orgName(n)} assignedCount={perNode.count[n.id] || 0} moduleUsage={perNode.usage[n.id]}
                  probing={probing === n.id} menuOpen={menu === n.id} onMenu={() => setMenu(menu === n.id ? null : n.id)}
                  onProbe={() => probe(n)} onDetail={() => setDetail(n)} onEdit={() => setForm({ node: n })} onDelete={() => askDelete(n)}
                  onAssign={() => { setMenu(null); setAssign(n); }} onCommand={(c) => onCommand(n, c)} />
              )) : (
                <tr><td colSpan={10} className="p-10">
                  <div className="flex flex-col items-center justify-center gap-3 text-center">
                    <Server size={36} className="text-slate-300 dark:text-slate-600" />
                    <p className="m-0 text-sm font-medium text-slate-500 dark:text-slate-400">Không tìm thấy edge node</p>
                    <LBtn variant="primary" icon={Plus} onClick={() => setForm({ node: null })}>Thêm Edge Node Đầu Tiên</LBtn>
                  </div>
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="flex justify-end"><span className="text-xs text-slate-500 dark:text-slate-400">Đang hiển thị {rows.length} / {nodes.length} node</span></div>
      </div>

      {form && <EdgeNodeFormModal node={form.node} organizations={organizations} defaultOrganizationId={org} toast={toast} onClose={() => setForm(null)} onSaved={onSaved} />}
      {assign && <EdgeNodeAssignModal node={assign} organizations={organizations} toast={toast} onClose={() => setAssign(null)} onChanged={refresh} />}
      {detail && <EdgeNodeDetailModal node={detail} organizationName={orgName(detail)} toast={toast} onClose={() => setDetail(null)} onChanged={refresh} />}
      {balanceOpen && (
        <EdgeNodeAutoBalanceModal nodes={nodes} module={bal.module} setModule={(v) => setBal((p) => ({ ...p, module: v }))}
          rebalanceManual={bal.rebalanceManual} setRebalanceManual={(v) => setBal((p) => ({ ...p, rebalanceManual: v }))}
          includeOffline={bal.includeOffline} setIncludeOffline={(v) => setBal((p) => ({ ...p, includeOffline: v }))}
          busy={balancing} onClose={() => setBalanceOpen(false)} onSubmit={runBalance} />
      )}
      <LModal open={!!newKey} onClose={() => setNewKey(null)} title="Đã khởi tạo khóa Agent API Key" description={newKey && `${newKey.name} (${newKey.code})`} icon={Server}
        footer={<LBtn variant="primary" onClick={() => setNewKey(null)}>Hoàn tất</LBtn>}>
        {newKey && (
          <div className="flex flex-col gap-3">
            <p className="m-0 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs font-semibold text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300"><AlertTriangle size={16} />Khóa chỉ hiển thị 1 lần duy nhất — hãy sao chép ngay trước khi đóng cửa sổ!</p>
            <div className="flex items-center gap-2"><code className="flex-1 break-all rounded-lg bg-slate-100 px-3 py-2 font-mono text-xs dark:bg-slate-800">{newKey.key}</code><LBtn size="sm" onClick={() => copyText(newKey.key, toast)}>Sao chép</LBtn></div>
          </div>
        )}
      </LModal>
      <LConfirm open={!!confirm} title={confirm?.title} description={confirm?.description} tone={confirm?.tone} loading={confirming} onConfirm={runConfirm} onCancel={() => setConfirm(null)} />
      {toastNode}
    </div>
  );
}
