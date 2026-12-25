// Một dòng trong bảng Edge Node (giống bố cục cột của bản gốc).
import clsx from 'clsx';
import { Building2, Globe, Camera, Cpu, MemoryStick, Activity, Thermometer, Clock, Radar, Eye, Pencil, Trash2, MoreVertical, RefreshCw, RotateCcw, Power } from 'lucide-react';
import { DispatchChip, NodeStatus, observed, ramPercent, pct, temp, joinDot, uptime, timeAgo } from './EdgeNodeShared';

const Bar = ({ icon: Icon, label, value, color }) => (
  <div className="flex items-center gap-1.5">
    <span className="inline-flex w-10 shrink-0 items-center gap-0.5 text-2xs font-semibold text-slate-500 dark:text-slate-400"><Icon size={10} /> {label}</span>
    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
      <div className={clsx('h-full rounded-full', color)} style={{ width: value != null && Number.isFinite(+value) ? `${Math.max(0, Math.min(100, +value))}%` : '0%' }} />
    </div>
    <span className="w-9 text-right font-mono text-2xs text-slate-600 dark:text-slate-300">{pct(value)}</span>
  </div>
);
const ActBtn = ({ title, icon: Icon, onClick, className, disabled, iconClass }) => (
  <button type="button" title={title} aria-label={title} disabled={disabled} onClick={onClick}
    className={clsx('grid h-8 w-8 cursor-pointer place-items-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white', className)}>
    <Icon size={16} className={iconClass} />
  </button>
);
const MenuItem = ({ icon: Icon, children, onClick, danger }) => (
  <button type="button" onClick={onClick}
    className={clsx('flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-slate-50 dark:hover:bg-slate-800', danger ? 'text-rose-700 dark:text-rose-400' : 'text-slate-600 dark:text-slate-100')}>
    <Icon size={15} /> {children}
  </button>
);

export default function EdgeNodeRow({ n, orgName, assignedCount, moduleUsage, probing, menuOpen, onMenu, onProbe, onDetail, onEdit, onDelete, onAssign, onCommand }) {
  const { inv, tel, net, agent, sum } = observed(n);
  const ram = ramPercent(tel);
  const collector = tel.collector_status || agent.service_status || null;
  const ip = net.primary_ip || sum.primary_ip || n.last_seen_ip || null;
  const model = inv.device_model || sum.device_model || (inv.soc ? String(inv.soc).toUpperCase() : null) || n.hardware_model || null;
  const docker = inv.docker_server_version || sum.docker_server_version || null;
  const os = joinDot(inv.os_name, inv.os_version) || n.specs?.os_info || null;
  const stack = joinDot(inv.jetpack_version && `JetPack ${inv.jetpack_version}`, inv.l4t_version && `L4T ${inv.l4t_version}`, docker && `Docker ${docker}`);
  const lastSeen = tel.last_seen_at || sum.last_seen_at || n.last_heartbeat_at || null;
  const mods = Array.isArray(n.ai_modules) ? n.ai_modules : [];
  const td = 'p-3 px-4 align-top';

  return (
    <tr className="border-b border-slate-200/60 transition-colors hover:bg-slate-50 dark:border-slate-800/70 dark:hover:bg-slate-800/40">
      <td className={td}>
        <div className="flex min-w-[160px] flex-col gap-1">
          <button type="button" onClick={onDetail} className="cursor-pointer text-left text-sm font-semibold text-slate-900 transition-colors hover:text-blue-700 dark:text-white dark:hover:text-blue-400">{n.name}</button>
          {orgName ? <span className="inline-flex items-center gap-1 text-2xs font-medium text-blue-700 dark:text-blue-400"><Building2 size={11} /> {orgName}</span>
            : <span className="inline-flex items-center gap-1 text-2xs font-medium text-emerald-700 dark:text-emerald-400"><Globe size={11} /> Toàn hệ thống</span>}
          <div className="mt-0.5 flex flex-wrap items-center gap-1">
            <DispatchChip mode={n.dispatch_mode} />
            {mods.slice(0, 4).map((m) => {
              const k = String(m).toUpperCase(); const lim = +(n.ai_module_limits?.[k] || 0); const used = +(moduleUsage?.[k] || 0); const full = lim > 0 && used >= lim;
              return (
                <span key={k} className={clsx('inline-flex items-center gap-1 rounded border px-1.5 py-0.5 font-mono text-2xs font-semibold', full ? 'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300' : 'border-indigo-500/20 bg-indigo-500/10 text-indigo-700 dark:text-indigo-300')}>
                  <span>{k}</span>{lim > 0 && <span className="opacity-85">{used}/{lim}</span>}
                </span>
              );
            })}
            {mods.length > 4 && <span className="text-2xs font-mono text-slate-500 dark:text-slate-400">+{mods.length - 4}</span>}
          </div>
          <span className="text-xs leading-tight text-slate-500 dark:text-slate-400">{model || 'Chưa có dữ liệu trạng thái thực tế'}</span>
          {(inv.hostname || inv.arch) && <span className="font-mono text-2xs text-slate-500 dark:text-slate-400">{joinDot(inv.hostname, inv.arch)}</span>}
        </div>
      </td>
      <td className={td}>
        <div className="flex flex-col gap-1">
          <code className="w-fit rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{n.code}</code>
          <span className="text-xs text-slate-500 dark:text-slate-400">{agent.version ? `Agent: ${agent.version}` : '—'}</span>
        </div>
      </td>
      <td className={td}>
        <div className="flex flex-col gap-1">
          <span className={clsx('inline-flex w-fit items-center gap-1 rounded-full px-2.5 py-0.5 text-2xs font-semibold uppercase', n.node_type === 'SERVER' ? 'bg-blue-500/15 text-blue-700 dark:text-blue-400' : 'bg-purple-500/15 text-purple-700 dark:text-purple-400')}>{n.node_type === 'SERVER' ? 'MÁY CHỦ' : n.node_type || 'BOX'}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">{inv.gpu_type || inv.cpu_model || (inv.soc ? String(inv.soc).toUpperCase() : null) || n.specs?.gpu_model || n.specs?.cpu_model || '—'}</span>
        </div>
      </td>
      <td className={td}>
        <div className="flex flex-col gap-1">
          <span className="font-mono text-xs text-slate-600 dark:text-slate-300">{n.ip_address ? `${n.ip_address}:${n.agent_port || 18080}` : '—'}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">{ip ? `IP quan sát: ${ip}` : '—'}</span>
        </div>
      </td>
      <td className={td}>
        <div className="flex flex-col gap-1"><NodeStatus status={n.status} /><span className="text-xs text-slate-500 dark:text-slate-400">{collector || 'không rõ'}</span></div>
      </td>
      <td className={td}>
        <div className="flex flex-col gap-1">
          <button type="button" onClick={onAssign} title="Phân công camera"
            className="inline-flex w-fit cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 py-1 text-xs font-semibold text-slate-600 transition-colors hover:border-blue-400 hover:text-blue-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
            <Camera size={13} className="text-blue-600 dark:text-blue-400" /><span className="font-mono">{assignedCount}</span>{n.max_cameras != null && <span className="font-mono text-slate-500 dark:text-slate-400">/ {n.max_cameras}</span>}
          </button>
          <span className="text-2xs text-slate-500 dark:text-slate-400">Thời gian hoạt động (Uptime): {uptime(tel.uptime_s)}</span>
        </div>
      </td>
      <td className={td}>
        <div className="flex flex-col gap-1">
          <Bar icon={Cpu} label="CPU" value={tel.cpu_percent} color="bg-blue-500" />
          <Bar icon={MemoryStick} label="RAM" value={ram} color="bg-violet-500" />
          <Bar icon={Activity} label="GPU" value={tel.gpu_util_percent} color="bg-emerald-500" />
          <div className="flex items-center gap-1.5">
            <span className="inline-flex w-10 shrink-0 items-center gap-0.5 text-2xs font-semibold text-slate-500 dark:text-slate-400"><Thermometer size={10} /> TMP</span>
            <span className="font-mono text-2xs text-slate-600 dark:text-slate-300">{temp(tel.gpu_temp_c)}{tel.gpu_freq_mhz != null ? ` · ${tel.gpu_freq_mhz} MHz` : ''}</span>
          </div>
        </div>
      </td>
      <td className={td}>
        <div className="flex max-w-[220px] flex-col gap-1 whitespace-normal">
          <span className="text-xs text-slate-600 dark:text-slate-300">{stack || 'Chưa có dữ liệu trạng thái thực tế'}</span>
          <span className="text-xs text-slate-500 dark:text-slate-400">{os || '—'}</span>
          <span className="font-mono text-2xs text-slate-500 dark:text-slate-400">{inv.kernel_version ? `Kernel ${inv.kernel_version}` : '—'}</span>
        </div>
      </td>
      <td className={td}>
        <div className="flex flex-col gap-1">
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-600 dark:text-slate-300"><Clock size={13} />{timeAgo(n.last_heartbeat_at)}</span>
          <span className="text-2xs text-slate-500 dark:text-slate-400">Lần kết nối cuối: {timeAgo(lastSeen)}</span>
        </div>
      </td>
      <td className={clsx(td, 'relative text-right')}>
        <div className="flex items-center justify-end gap-0.5">
          <ActBtn title="Kiểm tra & Thu thập SSH" icon={Radar} disabled={probing} onClick={onProbe} iconClass={probing ? 'animate-pulse text-emerald-700 dark:text-emerald-300' : ''} />
          <ActBtn title="Xem chi tiết & Giám sát" icon={Eye} onClick={onDetail} />
          <ActBtn title="Sửa" icon={Pencil} onClick={onEdit} />
          <ActBtn title="Xóa" icon={Trash2} onClick={onDelete} className="hover:!bg-rose-50 hover:!text-rose-700 dark:hover:!bg-rose-950/40" />
          <ActBtn title="Thêm thao tác" icon={MoreVertical} onClick={(e) => { e.stopPropagation(); onMenu(); }} />
        </div>
        {menuOpen && (
          <div onMouseDown={(e) => e.stopPropagation()} className="absolute right-4 top-12 z-40 w-60 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 text-left shadow-xl dark:border-slate-700 dark:bg-slate-900">
            <MenuItem icon={Camera} onClick={onAssign}>Xem Camera đã gán</MenuItem>
            <div className="my-1 border-t border-slate-100 dark:border-slate-800" />
            <MenuItem icon={RefreshCw} onClick={() => onCommand('reload-config')}>Tải lại cấu hình</MenuItem>
            <MenuItem icon={RotateCcw} onClick={() => onCommand('restart-pipeline')}>Khởi động lại Pipeline</MenuItem>
            <MenuItem icon={Power} danger onClick={() => onCommand('reboot-host')}>Khởi động lại Node</MenuItem>
          </div>
        )}
      </td>
    </tr>
  );
}
