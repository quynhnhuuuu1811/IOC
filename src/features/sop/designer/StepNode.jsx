import { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import clsx from 'clsx';
import { Play, User, Truck, Send, MessageCircle, Smartphone, Monitor, Volume2, Phone, MessageSquare, Mail, Bot, Construction,
  Webhook, Cog, Cctv, FileText, Timer, GitBranch, Square, ArrowRight } from 'lucide-react';
import { catalog, summarize, outPorts, statusName } from './workflowUtils';

export const NODE_ICONS = {
  start: Play, nguoi: User, dieu_phoi: Truck, telegram: Send, zalo: MessageCircle, app: Smartphone, manhinh: Monitor, loa: Volume2,
  goi: Phone, sms: MessageSquare, mail: Mail, bot_thongbao: Bot, barrier: Construction, api: Webhook, thiet_bi: Cog, ptz: Cctv,
  baocao: FileText, timer: Timer, branch: GitBranch, end: Square, ketthuc: Square,
};
const HANDLE = '!h-3 !w-3 !rounded-full !border-2 !border-slate-500 !bg-white dark:!border-slate-400 dark:!bg-slate-900';

/** Khối bước quy trình trên canvas (thẻ trắng, ô màu theo loại khối, mô tả + SLA + trạng thái hồ sơ). */
function StepNode({ data, selected }) {
  const c = catalog[data.type] ?? { ten: data.type, mau: '#64748b', vao: true, ra: 1 };
  const Icon = NODE_ICONS[data.type] ?? Square;
  const ports = outPorts(data.type, data.ps);
  const sla = data.ps?.slaPhut;
  const ts = statusName(data.datTS);
  return (
    <div className={clsx('w-[186px] rounded-lg border bg-white text-left shadow-sm transition-shadow dark:bg-slate-900',
      selected ? 'border-sky-500 ring-2 ring-sky-500/30' : 'border-slate-200 dark:border-slate-700', data.invalid && !selected && 'border-amber-400')}>
      {c.vao && <Handle type="target" id="i" position={Position.Left} className={HANDLE} />}
      <div className="flex items-center gap-2 border-b border-slate-100 px-2.5 py-2 dark:border-slate-800">
        <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded" style={{ background: c.mau }}><Icon className="h-3 w-3 text-white" strokeWidth={2.5} /></span>
        <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100" title={data.ten}>{data.ten || c.ten}</span>
      </div>
      <div className="px-2.5 pb-2 pt-1.5">
        <p className="line-clamp-2 text-xs leading-snug text-slate-500 dark:text-slate-400">{summarize(data.type, data.ps)}</p>
        {(sla || ts) && (
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {sla ? <span className="inline-flex items-center gap-0.5 rounded border border-amber-700/25 bg-amber-500/10 px-1.5 font-mono text-xs text-amber-600 dark:text-amber-400"><Timer className="h-3 w-3" />{sla}′</span> : null}
            {ts && <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-medium text-sky-700 dark:bg-sky-900/30 dark:text-sky-400"><ArrowRight className="h-3 w-3" />{ts}</span>}
          </div>
        )}
        {ports.length > 1 && (
          <div className="mt-2 space-y-1">
            {ports.map((p) => (
              <div key={p.id} className="relative flex items-center justify-end gap-1.5 pr-1 text-[11px] font-medium" style={{ color: p.color }}>
                <span className="truncate">{p.label}</span>
                <Handle type="source" id={p.id} position={Position.Right} className={HANDLE} style={{ top: '50%', right: -16, borderColor: p.color }} />
              </div>
            ))}
          </div>
        )}
      </div>
      {ports.length === 1 && <Handle type="source" id="o" position={Position.Right} className={HANDLE} />}
    </div>
  );
}

export default memo(StepNode);
