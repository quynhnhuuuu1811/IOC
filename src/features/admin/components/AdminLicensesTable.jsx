// Bảng danh sách bản quyền (/admin/licenses) — cột và nút giống bản gốc.
import { useState } from 'react';
import clsx from 'clsx';
import { AlertTriangle, Building2, Check, ClipboardList, Copy, Cpu, Eye, EyeOff, Info, Link2, Pencil, Video } from 'lucide-react';
import { fmtDate } from '@/lib/format';
import { MsgRow, TableBox, Td, Th, Tr } from './AdminDevicesUi';
import { LicenseStatus, copy, summaryText } from './AdminLicensesData';

const iconBtn = 'shrink-0 cursor-pointer rounded-lg border border-slate-200 p-1.5 text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800';
const smallBtn = 'inline-flex h-7 shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 text-xs font-semibold transition-colors';

export function LicensesTable({ rows, loading, onDetail, onEdit, onAssign, onRevoke, onCopied }) {
  const [shown, setShown] = useState(new Set());
  const [copied, setCopied] = useState(null);
  const doCopy = (text, msg) => { copy(text); setCopied(text); onCopied(msg); setTimeout(() => setCopied(null), 1500); };
  return (
    <TableBox>
      <thead>
        <tr><Th>Mã License</Th><Th>Loại & Gói Bản Quyền</Th><Th>Đã áp dụng / Hạn mức</Th><Th>Thời hạn</Th><Th>Trạng thái</Th><Th>Tổ chức / Doanh nghiệp</Th><Th align="right">Hành động</Th></tr>
      </thead>
      <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
        {loading ? <MsgRow colSpan={7}>Đang tải danh sách bản quyền...</MsgRow>
          : !rows.length ? <MsgRow colSpan={7}>Chưa có License nào trong hệ thống</MsgRow>
            : rows.map((l) => {
              const id = l.id ?? l.license_id;
              const key = l.license_key || l.license_key_prefix || '';
              const vis = shown.has(id);
              const used = Number(l.used_cameras ?? 0);
              const max = l.max_cameras != null ? Number(l.max_cameras) : null;
              const pct = max > 0 ? Math.min(100, Math.round((used / max) * 100)) : 0;
              const over = !!l.is_over_limit || (max != null && used > max);
              const high = !over && pct >= 80;
              const limits = l.limits ?? {};
              const mods = l.ai_module_keys ?? l.metadata?.ai_module_keys ?? [];
              const usage = l.module_usage ?? {};
              return (
                <Tr key={id}>
                  <Td className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                    <div className="flex max-w-xs items-center gap-1.5">
                      <span className="select-all truncate rounded-lg border border-slate-200 bg-slate-100 px-2 py-1 text-2xs dark:border-slate-700 dark:bg-slate-800">{vis ? key : `${l.license_key_prefix || 'VMSL1'}••••••••`}</span>
                      <button type="button" className="shrink-0 rounded-md p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-100 hover:text-blue-700 dark:hover:bg-slate-800" title={vis ? 'Ẩn mã bản quyền' : 'Hiện đầy đủ mã bản quyền'}
                        onClick={() => setShown((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n; })}>{vis ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}</button>
                      <button type="button" className="shrink-0 rounded-md p-1 text-blue-700 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-blue-950/50" title="Sao chép mã License Key"
                        onClick={() => doCopy(key, 'Đã sao chép mã License Key vào bộ nhớ tạm!')}>{copied === key ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}</button>
                    </div>
                  </Td>
                  <Td>
                    <div className="flex flex-col">
                      <span className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
                        {l.subject_type === 'AI_MODULE' ? <Cpu className="h-3.5 w-3.5 shrink-0 text-purple-500" /> : <Video className="h-3.5 w-3.5 shrink-0 text-blue-500" />}
                        <span>{l.subject_display || l.subject_key || l.subject_type}</span>
                        {l.is_basic_package && <span className="shrink-0 rounded border border-emerald-500/30 bg-emerald-500/15 px-1.5 py-0.5 text-2xs font-bold text-emerald-700 dark:text-emerald-300">Gói cơ bản</span>}
                      </span>
                      <span className="mt-0.5 text-2xs font-semibold text-slate-500 dark:text-slate-400">Mã gói: <span className="font-mono text-purple-700 dark:text-purple-400">{l.plan_code}</span></span>
                    </div>
                  </Td>
                  <Td>
                    <div className="flex min-w-44 flex-col gap-1 text-xs font-medium">
                      {max != null ? (
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className={clsx('inline-flex shrink-0 items-center gap-1 font-mono text-xs font-bold', over ? 'text-rose-700 dark:text-rose-400' : high ? 'text-amber-700 dark:text-amber-300' : 'text-blue-700 dark:text-blue-400')}><Video className="h-3 w-3" />{used}/{max} camera</span>
                            <span className="font-mono text-2xs font-bold text-slate-500 dark:text-slate-400">{pct}%</span>
                          </div>
                          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className={clsx('h-full rounded-full', over ? 'bg-rose-500' : high ? 'bg-amber-500' : 'bg-emerald-500')} style={{ width: `${pct}%` }} /></div>
                        </div>
                      ) : <span className="inline-flex items-center gap-1 font-mono font-semibold text-emerald-700 dark:text-emerald-300"><Video className="h-3 w-3" />{used} cam (Không giới hạn)</span>}
                      <div className="mt-0.5 flex items-center gap-1.5">
                        {limits.max_retention_days != null && <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-2xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">Lưu trữ: {limits.max_retention_days} ngày</span>}
                        {Number(limits.max_sites) > 0 && <span className="rounded bg-blue-500/10 px-1.5 py-0.5 font-mono text-2xs text-blue-700 dark:text-blue-300">Site: +{limits.max_sites}</span>}
                        {(l.is_basic_package || limits.iot_enabled != null) && <span className={clsx('rounded px-1.5 py-0.5 font-mono text-2xs', limits.iot_enabled ? 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:text-slate-300 dark:bg-slate-800')}>IoT: {limits.iot_enabled ? 'Bật' : 'Không'}</span>}
                      </div>
                      {mods.length > 0 && (
                        <div className="mt-0.5 flex items-center gap-1">
                          {mods.slice(0, 3).map((m) => <span key={m} title={`${m}: ${usage[m] ?? 0} camera đang bật`} className="rounded border border-purple-500/20 bg-purple-500/10 px-1.5 py-0.5 font-mono text-2xs font-semibold text-purple-700 dark:text-purple-400">{m} ({usage[m] ?? 0})</span>)}
                          {mods.length > 3 && <button type="button" onClick={() => onDetail(l)} className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-2xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-300">+{mods.length - 3}</button>}
                        </div>
                      )}
                    </div>
                  </Td>
                  <Td>
                    <div className="flex flex-col gap-0.5 text-xs">
                      {l.is_permanent || !l.valid_to
                        ? <span className="inline-flex w-fit items-center rounded-full border border-emerald-500/20 bg-emerald-500/10 px-2 py-0.5 text-2xs font-bold text-emerald-700 dark:text-emerald-300">Vĩnh viễn</span>
                        : <>
                          <span className="font-medium text-slate-900 dark:text-slate-100">{l.valid_days ? `${l.valid_days} ngày` : 'Vĩnh viễn'}</span>
                          <span className="font-mono text-2xs text-slate-500 dark:text-slate-400">Hết hạn: {fmtDate(l.valid_to)}</span>
                          {l.is_expiring_soon && <span className="mt-0.5 inline-flex w-fit items-center gap-1 rounded border border-amber-500/30 bg-amber-500/15 px-1.5 py-0.5 text-2xs font-bold text-amber-700 dark:text-amber-300"><AlertTriangle className="h-3 w-3" />Còn {l.days_remaining} ngày</span>}
                        </>}
                    </div>
                  </Td>
                  <Td><LicenseStatus status={l.status} /></Td>
                  <Td className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    {l.company_name ? (
                      <div className="flex flex-col gap-0.5">
                        <span className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-2 py-1 font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-white"><Building2 className="h-3.5 w-3.5 text-blue-500" />{l.company_name}</span>
                        {l.total_org_cameras > 0 && <span className="pl-1 font-mono text-2xs text-slate-500 dark:text-slate-400">Tổng hệ thống: {l.total_org_cameras} cam</span>}
                      </div>
                    ) : <span className="text-2xs italic text-slate-500 dark:text-slate-400">Chưa gán tổ chức</span>}
                  </Td>
                  <Td align="right">
                    <div className="flex items-center justify-end gap-1">
                      <button type="button" className={clsx(iconBtn, 'hover:text-blue-700')} title="Sao chép mã Key" onClick={() => doCopy(key, 'Đã sao chép mã License Key vào bộ nhớ tạm!')}>{copied === key ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}</button>
                      <button type="button" className={clsx(iconBtn, 'hover:text-purple-700')} title="Sao chép tóm tắt bản quyền" onClick={() => doCopy(summaryText(l), 'Đã sao chép toàn bộ thông tin bản quyền.')}><ClipboardList className="h-3.5 w-3.5" /></button>
                      <button type="button" className={clsx(iconBtn, 'hover:text-blue-700')} title="Xem chi tiết & mức dùng" onClick={() => onDetail(l)}><Info className="h-3.5 w-3.5" /></button>
                      <button type="button" className={clsx(smallBtn, 'border-amber-300 bg-amber-50/70 text-amber-700 hover:bg-amber-100/80 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-300')} title="Chỉnh sửa gói & gia hạn bản quyền" onClick={() => onEdit(l)}><Pencil className="h-3 w-3" />Sửa / Gia hạn</button>
                      {l.status === 'UNUSED' && <button type="button" className={clsx(smallBtn, 'border-blue-200 bg-white text-blue-700 dark:text-blue-300 dark:border-blue-800 dark:bg-slate-900')} title="Gán trực tiếp cho tổ chức" onClick={() => onAssign(l)}><Link2 className="h-3 w-3" />Gán tổ chức</button>}
                      {l.status !== 'REVOKED' && <button type="button" className={clsx(smallBtn, 'border-transparent bg-rose-600 text-white hover:bg-rose-700')} title="Thu hồi License" onClick={() => onRevoke(l)}>Thu hồi</button>}
                    </div>
                  </Td>
                </Tr>
              );
            })}
      </tbody>
    </TableBox>
  );
}
