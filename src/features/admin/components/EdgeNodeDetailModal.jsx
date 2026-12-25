// Modal chi tiết Edge Node: Tổng quan & tài nguyên, Dịch vụ, Lịch sử lệnh, Agent & API Key.
import { useState } from 'react';
import clsx from 'clsx';
import { Activity, Boxes, History, KeyRound, Cpu, MemoryStick, Gauge, Thermometer, RefreshCw, Radar, Copy, Check, AlertTriangle, Clock } from 'lucide-react';
import { CartesianGrid, Legend, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useApi, listOf, api } from '@/lib/api';
import { fmtDateTime, fmtTime } from '@/lib/format';
import { LBtn, LConfirm, LModal } from './AdminEdgeNodesUi';
import { observed, temp, copyText } from './EdgeNodeShared';

const Metric = ({ icon: Icon, label, value }) => (
  <div className="rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/60">
    <div className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400"><Icon size={13} />{label}</div>
    <div className="mt-1 font-mono text-xl font-bold text-slate-900 dark:text-white">{value}</div>
  </div>
);
const Row = ({ k, children }) => (
  <div className="flex items-start justify-between gap-3 border-b border-slate-100 py-1.5 text-xs last:border-0 dark:border-slate-800">
    <span className="shrink-0 text-slate-500 dark:text-slate-400">{k}:</span><span className="min-w-0 break-all text-right font-mono font-medium text-slate-900 dark:text-slate-100">{children}</span>
  </div>
);
const Empty = ({ children }) => <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm italic text-slate-500 dark:border-slate-800 dark:text-slate-400">{children}</div>;
const th = 'border-b border-slate-200 bg-slate-100/90 px-3 py-2 text-left text-2xs font-semibold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-[#1e293b] dark:text-slate-300';
const td = 'border-b border-slate-100 px-3 py-2 text-xs dark:border-slate-800';

export default function EdgeNodeDetailModal({ node, organizationName, onClose, onChanged, toast }) {
  const [tab, setTab] = useState('overview');
  const [probing, setProbing] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);
  const [rotating, setRotating] = useState(false);
  const [newKey, setNewKey] = useState('');
  const [copied, setCopied] = useState('');
  const metricsQ = useApi(`/edge-nodes/${node.id}/metrics`, { hours: 24, limit: 120 });
  const servicesQ = useApi(`/edge-nodes/${node.id}/services`);
  const eventsQ = useApi(`/edge-nodes/${node.id}/events`, { limit: 50 });
  const services = listOf(servicesQ.data);
  const events = listOf(eventsQ.data);
  const metrics = listOf(metricsQ.data).map((m) => ({
    time: fmtTime(m.timestamp ?? m.collected_at ?? m.created_at),
    cpu: m.cpu_percent ?? m.telemetry?.cpu_percent, gpu: m.gpu_util_percent ?? m.telemetry?.gpu_util_percent, temp: m.gpu_temp_c ?? m.telemetry?.gpu_temp_c,
  }));
  const loading = metricsQ.isLoading || servicesQ.isLoading || eventsQ.isLoading;
  const { inv, tel, net, agent } = observed(node);
  const code = node.code || 'EDGE_NODE_01';
  const fePort = node.face_engine_port ?? node.node_settings?.face_engine_port;
  const feUrl = node.face_engine_url || node.node_settings?.face_engine_url || (fePort ? `Cổng ${fePort} (ghép theo IP thiết bị)` : '');
  const topics = [
    { id: 't1', topic: `atin_vms/workers/${code}/modules/{MODULE}/cameras` }, { id: 't2', topic: `atin_vms/workers/${code}/heartbeat` },
    { id: 't3', topic: `atin_vms/edge/${code}/heartbeat` }, { id: 't4', topic: `atin_vms/edge/${code}/commands` }, { id: 't5', topic: `atin_vms/edge/${code}/commands/ack` },
  ];
  const curl = `curl -X POST "<VMS_BASE_URL>/api/v1/edge-agent/heartbeat" \\\n  -H "Content-Type: application/json" \\\n  -H "X-Edge-Agent-Key: ${newKey || '<AGENT_API_KEY>'}" \\\n  -d '{"node_code":"${code}","status":"ONLINE","telemetry":{"cpu_percent":35,"ram_used_mb":4096,"ram_total_mb":16384,"gpu_util_percent":48,"gpu_temp_c":55}}'`;
  const copy = (id, text) => { copyText(text, toast); setCopied(id); setTimeout(() => setCopied(''), 1800); };
  const refresh = () => { metricsQ.refetch(); servicesQ.refetch(); eventsQ.refetch(); };

  const probe = async () => {
    setProbing(true);
    try {
      const r = await api.post(`/edge-nodes/${node.id}/probe`, {});
      if (r?.ok) { toast(`Kết nối SSH ${r.target || node.ip_address || node.code} thành công`); onChanged?.(); }
      else toast([r?.error, r?.hint].filter(Boolean).join(' — ') || 'Không thu thập được thông số SSH', 'warning');
    } catch (e) { toast(`Không thu thập được thông số SSH: ${e.message}`, 'error'); } finally { setProbing(false); }
  };
  const rotate = async () => {
    setRotating(true);
    try {
      const r = await api.post(`/edge-nodes/${node.id}/rotate-key`, {});
      setNewKey(r?.agent_api_key_once || r?.data?.agent_api_key_once || ''); setConfirmRotate(false);
      toast('Đã tạo khóa Agent API mới'); onChanged?.();
    } catch (e) { toast(`Xoay vòng khóa thất bại: ${e.message}`, 'error'); } finally { setRotating(false); }
  };

  const tabs = [
    { id: 'overview', label: 'Tổng quan & Tài nguyên', icon: Gauge },
    { id: 'services', label: 'Dịch vụ', icon: Boxes, count: services.length },
    { id: 'events', label: 'Lịch sử lệnh & Sự kiện', icon: History, count: events.length },
    { id: 'agent', label: 'Kết nối Agent & API Key', icon: KeyRound },
  ];

  return (
    <LModal open onClose={onClose} size="xl" icon={Activity} title={node.name} bodyClass="p-0"
      description={[node.code, organizationName || 'Toàn hệ thống', node.ip_address].filter(Boolean).join(' · ')}
      footer={<>
        <LBtn icon={Radar} loading={probing} onClick={probe}>{probing ? 'Đang kết nối SSH...' : 'Kiểm tra & Thu thập SSH'}</LBtn>
        <LBtn icon={RefreshCw} onClick={refresh}>Làm mới</LBtn>
        <LBtn variant="primary" onClick={onClose}>Đóng</LBtn>
      </>}>
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-slate-50/50 px-4 dark:border-slate-800 dark:bg-slate-900/40">
        {tabs.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className={clsx('-mb-px inline-flex items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2.5 text-xs font-semibold transition-colors',
              tab === t.id ? 'border-blue-600 text-blue-700 dark:text-blue-400' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100')}>
            <t.icon size={14} />{t.label}{t.count != null && <span className="rounded-full bg-slate-200/70 px-1.5 text-2xs dark:bg-slate-800">{t.count}</span>}
          </button>
        ))}
      </div>
      <div className="p-5">
        {loading ? <div className="py-10 text-center text-sm text-slate-500 dark:text-slate-400">Đang tải...</div> : (
          <>
            {tab === 'overview' && (
              <div className="flex flex-col gap-4">
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                  <Metric icon={Cpu} label="CPU" value={tel.cpu_percent != null ? `${Math.round(+tel.cpu_percent)}%` : '—'} />
                  <Metric icon={MemoryStick} label="RAM" value={tel.ram_percent != null ? `${Math.round(+tel.ram_percent)}%` : '—'} />
                  <Metric icon={Activity} label="GPU" value={tel.gpu_util_percent != null ? `${Math.round(+tel.gpu_util_percent)}%` : '—'} />
                  <Metric icon={Thermometer} label="Nhiệt độ" value={temp(tel.gpu_temp_c)} />
                </div>
                <div className="grid gap-x-8 rounded-xl border border-slate-200 p-4 dark:border-slate-800 md:grid-cols-2">
                  <Row k="Dòng thiết bị">{inv.device_model || (inv.soc ? String(inv.soc).toUpperCase() : null) || node.hardware_model || '—'}</Row>
                  <Row k="Hostname / Arch">{[inv.hostname, inv.arch].filter(Boolean).join(' · ') || '—'}</Row>
                  <Row k="IP quan sát">{net.primary_ip || node.last_seen_ip || '—'}</Row>
                  <Row k="Agent">{agent.version || '—'}</Row>
                  <Row k="OS / Kernel">{[inv.os_name, inv.os_version, inv.kernel_version].filter(Boolean).join(' ') || node.specs?.os_info || '—'}</Row>
                  <Row k="Heartbeat cuối">{fmtDateTime(node.last_heartbeat_at)}</Row>
                  {(feUrl || node.has_face_engine_token) && <Row k="Face Engine Signal">{feUrl}{node.has_face_engine_token && ' · Đã lưu Token'}</Row>}
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <div className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-slate-100"><Activity size={14} className="text-blue-600" />Biểu đồ tài nguyên 24 giờ gần nhất</div>
                  {metrics.length === 0 ? <Empty>Chưa có mẫu dữ liệu telemetry lịch sử từ thiết bị biên.</Empty> : (
                    <div className="h-64">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={metrics}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#334155" opacity={0.25} />
                          <XAxis dataKey="time" tick={{ fontSize: 11 }} /><YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                          <Tooltip /><Legend />
                          <Line type="monotone" dataKey="cpu" name="CPU (%)" stroke="#2563eb" strokeWidth={2} dot={false} />
                          <Line type="monotone" dataKey="gpu" name="GPU (%)" stroke="#10b981" strokeWidth={2} dot={false} />
                          <Line type="monotone" dataKey="temp" name="Temp (°C)" stroke="#f59e0b" strokeWidth={2} dot={false} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>
            )}
            {tab === 'services' && (services.length === 0 ? <Empty>Chưa có dịch vụ nào được agent báo cáo trên thiết bị biên này.</Empty> : (
              <table className="w-full border-collapse overflow-hidden rounded-xl border border-slate-200 dark:border-slate-800">
                <thead><tr><th className={th}>Mã Service</th><th className={th}>Phiên bản</th><th className={th}>Trạng thái</th><th className={th}>Heartbeat cuối</th></tr></thead>
                <tbody>{services.map((s) => (
                  <tr key={s.id || s.service_code}><td className={clsx(td, 'font-mono font-semibold')}>{s.service_code}</td><td className={td}>{s.version || '—'}</td>
                    <td className={td}><span className="rounded-full bg-slate-100 px-2 py-0.5 text-2xs font-semibold dark:bg-slate-800">{s.status}</span></td><td className={td}>{fmtDateTime(s.last_heartbeat_at)}</td></tr>
                ))}</tbody>
              </table>
            ))}
            {tab === 'events' && (events.length === 0 ? <Empty>Chưa có nhật ký lệnh hay sự kiện trạng thái nào.</Empty> : (
              <table className="w-full border-collapse">
                <thead><tr><th className={th}>Thời gian</th><th className={th}>Loại sự kiện</th><th className={th}>Lệnh / Chi tiết</th><th className={th}>Trạng thái</th></tr></thead>
                <tbody>{events.map((ev, i) => {
                  const p = ev.payload && typeof ev.payload === 'object' ? ev.payload : {};
                  return (
                    <tr key={ev.id ?? i}><td className={td}><span className="inline-flex items-center gap-1"><Clock size={12} />{fmtDateTime(ev.timestamp)}</span></td>
                      <td className={clsx(td, 'font-mono')}>{ev.event_type}</td>
                      <td className={td}>{p.command && <span className="mr-1 rounded bg-slate-100 px-1.5 font-mono dark:bg-slate-800">{p.command}</span>}{p.message || p.last_seen_ip || p.command_id || '—'}</td>
                      <td className={td}>{ev.status || '—'}</td></tr>
                  );
                })}</tbody>
              </table>
            ))}
            {tab === 'agent' && (
              <div className="flex flex-col gap-4">
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <div>
                    <div className="text-sm font-semibold text-slate-900 dark:text-white">Khóa xác thực Edge Agent (X-Edge-Agent-Key)</div>
                    <p className="m-0 mt-1 text-xs text-slate-500 dark:text-slate-400">{node.has_agent_api_key || node.agent_api_key_configured ? 'Đã thiết lập khóa (lưu băm SHA-256). Nhấn xoay vòng nếu cần cấp khóa mới.' : 'Chưa cấp khóa Agent API Key. Nhấn tạo khóa để kết nối thiết bị biên.'}</p>
                  </div>
                  <LBtn variant="primary" size="sm" icon={KeyRound} onClick={() => setConfirmRotate(true)}>Xoay vòng Agent Key</LBtn>
                </div>
                {newKey && (
                  <div className="flex flex-col gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-950/30">
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-800 dark:text-amber-300"><AlertTriangle size={14} />Khóa chỉ hiển thị 1 lần duy nhất — hãy sao chép ngay trước khi đóng cửa sổ!</span>
                    <div className="flex items-center gap-2"><code className="flex-1 break-all rounded-lg bg-white px-3 py-2 font-mono text-xs dark:bg-slate-900">{newKey}</code>
                      <LBtn size="sm" icon={copied === 'key' ? Check : Copy} onClick={() => copy('key', newKey)}>Sao chép</LBtn></div>
                  </div>
                )}
                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <div className="mb-2 text-sm font-semibold text-slate-900 dark:text-white">Kênh MQTT v2 chuẩn hóa (QoS 1)</div>
                  {topics.map((t) => (
                    <div key={t.id} className="flex items-center justify-between gap-2 border-b border-slate-100 py-1.5 last:border-0 dark:border-slate-800">
                      <code className="break-all font-mono text-xs text-slate-600 dark:text-slate-100">{t.topic}</code>
                      <button type="button" title="Sao chép" onClick={() => copy(t.id, t.topic)} className="rounded-md p-1 text-slate-500 dark:text-slate-400 hover:bg-blue-50 hover:text-blue-700 dark:hover:bg-slate-800">{copied === t.id ? <Check size={14} /> : <Copy size={14} />}</button>
                    </div>
                  ))}
                </div>
                <div className="rounded-xl border border-slate-200 p-4 dark:border-slate-800">
                  <div className="mb-2 flex items-center justify-between"><span className="text-sm font-semibold text-slate-900 dark:text-white">Ví dụ gửi Heartbeat qua HTTP</span>
                    <LBtn size="sm" variant="ghost" icon={copied === 'curl' ? Check : Copy} onClick={() => copy('curl', curl)}>Sao chép</LBtn></div>
                  <pre className="overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-2xs leading-relaxed text-slate-100">{curl}</pre>
                </div>
              </div>
            )}
          </>
        )}
      </div>
      <LConfirm open={confirmRotate} tone="warning" title="Xoay vòng Agent Key" loading={rotating} onConfirm={rotate} onCancel={() => setConfirmRotate(false)}
        description="Khóa cũ sẽ ngừng hoạt động ngay lập tức. Thiết bị biên cần cập nhật khóa mới để tiếp tục gửi heartbeat qua HTTP." />
    </LModal>
  );
}
