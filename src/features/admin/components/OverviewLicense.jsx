// Thẻ "Tổng Quan Bản Quyền (License)" của màn Tổng quan hệ thống — tính số liệu như bản gốc.
import clsx from 'clsx';
import { KeyRound, ArrowUpRight, CheckCircle2, AlertTriangle, Clock, XCircle, Camera, Brain, Video, Building2, ShieldCheck, RefreshCw } from 'lucide-react';
import { CARD, HEAD, H2, LINK, SUBBOX, INNER } from './OverviewParts';

const int = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) && n >= 0 ? Math.trunc(n) : d; };
const up = (v) => String(v || '').trim().toUpperCase();

export function licenseStats(body) {
  const items = Array.isArray(body?.items) ? body.items : Array.isArray(body?.data) ? body.data : Array.isArray(body) ? body : [];
  const sm = body?.summary && typeof body.summary === 'object' ? body.summary : {};
  const hasSm = Object.keys(sm).length > 0;
  const active = items.filter((l) => l && typeof l === 'object' && (!up(l.status || (l.is_active ? 'ACTIVE' : '')) || up(l.status) === 'ACTIVE'));
  const count = (st) => items.filter((l) => up(l?.status) === st).length;
  const activeCount = hasSm ? int(sm.active_count ?? sm.active, active.length) : active.length;
  const expiringSoonCount = hasSm ? int(sm.expiring_soon_count ?? sm.expiring_soon, active.filter((l) => l.is_expiring_soon).length) : active.filter((l) => l.is_expiring_soon).length;
  const unusedCount = hasSm ? int(sm.unused_count ?? sm.unused) : count('UNUSED');
  const expiredCount = hasSm ? int(sm.expired_count ?? sm.expired) : count('EXPIRED');
  const revokedCount = hasSm ? int(sm.revoked_count ?? sm.revoked) : count('REVOKED');
  const base = Math.max(int(body?.total), activeCount + unusedCount + expiredCount + revokedCount, items.length);
  const totalAll = hasSm ? int(sm.total_all ?? sm.total, base) : base;
  const orgs = new Set(); const ai = new Map(); const rec = new Map();
  let aiCount = 0; let recCount = 0; let basic = 0; let permanent = 0; let over = 0;
  const attention = []; const preview = [];
  active.forEach((l, i) => {
    const isRec = up(l.subject_type) === 'RECORDING';
    const lim = l.limits && typeof l.limits === 'object' ? l.limits : {};
    const max = int(l.max_cameras ?? (isRec ? lim.max_recording_cameras : null) ?? lim.max_cameras ?? 0);
    const used = int(l.used_cameras);
    const usage = max > 0 ? Math.round((used / max) * 100) : int(l.usage_percent);
    const isOver = !!l.is_over_limit || (max > 0 && used > max);
    const orgId = l.company_id ?? l.organization_id ?? l.subject_id ?? null;
    const name = String(l.company_name || l.organization_name || '').trim();
    const key = orgId != null && String(orgId).trim() ? `id:${orgId}` : name ? `name:${name.toLowerCase()}` : `lic:${l.id || i}`;
    if ((orgId != null && String(orgId).trim()) || name) orgs.add(key);
    if (isRec) { recCount++; const a = rec.get(key) || { used: 0, max: 0 }; a.used = Math.max(a.used, used); a.max += max; rec.set(key, a); }
    else { aiCount++; const a = ai.get(key) || { used: 0, max: 0, org: 0 }; a.used += used; a.max += max; a.org = Math.max(a.org, int(l.total_org_cameras)); ai.set(key, a); }
    if (l.is_basic_package || up(l.plan_code) === 'BASIC_PERMANENT') basic++;
    const isPerm = !!l.is_permanent || !l.valid_to; if (isPerm) permanent++;
    if (isOver) over++;
    const row = { id: String(l.id || l.license_id || `lic-${i}`), companyName: name, subjectDisplay: String(l.subject_display || l.plan_code || l.subject_type || 'License').trim(), isPermanent: isPerm, usedCameras: used, maxCameras: max, usagePercent: usage, isOverLimit: isOver, isExpiringSoon: !!l.is_expiring_soon, daysRemaining: l.days_remaining != null && Number.isFinite(Number(l.days_remaining)) ? Math.max(0, Math.trunc(Number(l.days_remaining))) : null, validTo: l.valid_to || null };
    preview.push(row);
    if (isOver || row.isExpiringSoon || (max > 0 && usage >= 80)) attention.push(row);
  });
  let aiUsed = 0; let aiMax = 0; ai.forEach((a) => { aiMax += a.max; aiUsed += a.org > 0 ? Math.min(a.used, a.org) : a.used; });
  let recUsed = 0; let recMax = 0; rec.forEach((a) => { recMax += a.max; recUsed += a.used; });
  attention.sort((a, b) => (a.isOverLimit !== b.isOverLimit ? (a.isOverLimit ? -1 : 1) : a.isExpiringSoon !== b.isExpiringSoon ? (a.isExpiringSoon ? -1 : 1) : (a.daysRemaining ?? 1e15) - (b.daysRemaining ?? 1e15) || b.usagePercent - a.usagePercent));
  return {
    totalAll, activeCount, expiringSoonCount, unusedCount, expiredCount, revokedCount, inactiveCount: expiredCount + revokedCount,
    activeRate: totalAll > 0 ? Math.round((activeCount / totalAll) * 100) : 0, licensedOrgsCount: orgs.size,
    aiLicensesCount: aiCount, recordingLicensesCount: recCount, basicPackagesCount: basic, permanentCount: permanent, overLimitCount: over,
    aiUsedCameras: aiUsed, aiMaxCameras: aiMax, aiUsagePercent: aiMax > 0 ? Math.round((aiUsed / aiMax) * 100) : 0,
    recordingUsedCameras: recUsed, recordingMaxCameras: recMax, recordingUsagePercent: recMax > 0 ? Math.round((recUsed / recMax) * 100) : 0,
    attentionLicenses: attention.slice(0, 4), activePreviewLicenses: preview.slice(0, 3),
  };
}

const Tag = ({ tone, children }) => <span className={clsx('rounded-full border px-2 py-0.5 text-xs font-bold', tone)}>{children}</span>;
const AMBER = 'border-amber-200 bg-amber-50 text-amber-700'; const ROSE = 'border-rose-200 bg-rose-50 text-rose-700';

function Quota({ icon: Icon, iconCls, label, count, used, max, pct, base }) {
  const over = max > 0 && used > max;
  return (
    <div className={clsx(INNER, 'flex flex-col gap-1.5 p-2.5')}>
      <div className="flex items-center justify-between gap-2 text-xs">
        <span className="flex min-w-0 items-center gap-1.5 font-semibold text-slate-900 dark:text-slate-100"><Icon className={clsx('h-3.5 w-3.5 shrink-0', iconCls)} /><span className="truncate">{label}</span><span className="shrink-0 font-mono text-slate-500 dark:text-slate-400">({count})</span></span>
        <span className={clsx('shrink-0 font-mono font-bold', over ? 'text-rose-700 dark:text-rose-300' : pct >= 80 ? 'text-amber-700 dark:text-amber-300' : 'text-slate-900 dark:text-slate-100')}>{max > 0 ? `${used} / ${max} cam (${pct}%)` : 'Chưa cấu hình hạn mức'}</span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800"><div className={clsx('h-full rounded-full', over ? 'bg-rose-500' : pct >= 80 ? 'bg-amber-500' : base)} style={{ width: `${max > 0 ? Math.min(100, pct) : 0}%` }} /></div>
    </div>
  );
}

function LicRow({ l, onClick, children }) {
  return (
    <button type="button" onClick={onClick} className={clsx(INNER, 'flex cursor-pointer items-center justify-between gap-2 p-2.5 text-left transition-colors hover:border-blue-400/70')}>
      <div className="flex min-w-0 flex-col"><span className="truncate text-xs font-bold text-slate-900 dark:text-white">{l.companyName || 'Chưa gán tổ chức'}</span><span className="truncate text-xs text-slate-500 dark:text-slate-400">{l.subjectDisplay}</span></div>
      <div className="flex shrink-0 flex-wrap items-center justify-end gap-1.5">{l.maxCameras > 0 && <span className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">{l.usedCameras} / {l.maxCameras} cam</span>}{children}</div>
    </button>
  );
}

export function LicenseCard({ s, loading, error, hasData, onNavigate, onRetry }) {
  const pill = (loading && !hasData) || (error && !hasData) || s.totalAll === 0 ? null
    : s.overLimitCount > 0 ? [ROSE, 'bg-rose-500', `${s.overLimitCount} vượt hạn mức`]
      : s.expiringSoonCount > 0 ? [AMBER, 'bg-amber-500', `${s.expiringSoonCount} sắp hết hạn`]
        : s.expiredCount > 0 ? [AMBER, 'bg-amber-500', `${s.expiredCount} đã hết hạn`] : ['border-emerald-200 bg-emerald-50 text-emerald-700', 'bg-emerald-500', 'Hoạt động ổn định'];
  const kpis = [
    ['', 'Tổng License', s.totalAll, `${s.licensedOrgsCount} tổ chức được cấp phép`, KeyRound, 'text-slate-900 dark:text-white', 'border-blue-200/80 bg-blue-50 text-sky-700 dark:text-sky-400'],
    ['ACTIVE', 'Đang kích hoạt', s.activeCount, `${s.activeRate}% tổng số`, CheckCircle2, 'text-emerald-700 dark:text-emerald-300', 'border-emerald-200/80 bg-emerald-50 text-emerald-700'],
    ['EXPIRING_SOON', 'Sắp hết hạn', s.expiringSoonCount, 'Trong 30 ngày tới', AlertTriangle, s.expiringSoonCount > 0 ? 'text-amber-700 dark:text-amber-300' : 'text-slate-900 dark:text-white', s.expiringSoonCount > 0 ? 'border-amber-200/80 bg-amber-50 text-amber-700' : 'border-slate-200/80 bg-slate-100 text-slate-600'],
    ['UNUSED', 'Chưa kích hoạt', s.unusedCount, 'Mã rời chưa gán', Clock, 'text-sky-700 dark:text-sky-400', 'border-sky-200/80 bg-sky-50 text-sky-700'],
    [s.expiredCount === 0 && s.revokedCount > 0 ? 'REVOKED' : 'EXPIRED', 'Hết hạn / Thu hồi', s.inactiveCount, `${s.expiredCount} hết hạn · ${s.revokedCount} thu hồi`, XCircle, s.inactiveCount > 0 ? 'text-rose-700 dark:text-rose-300' : 'text-slate-900 dark:text-white', s.inactiveCount > 0 ? 'border-rose-200/80 bg-rose-50 text-rose-700' : 'border-slate-200/80 bg-slate-100 text-slate-600'],
  ];
  const fmtD = (d) => (d && !Number.isNaN(new Date(d).getTime()) ? new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—');
  const chip = 'inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300';
  return (
    <section className={clsx(CARD, 'col-span-12 flex flex-col gap-3 p-4')}>
      <div className={HEAD}>
        <div className="flex flex-wrap items-center gap-2">
          <h2 className={H2}><KeyRound className="h-4 w-4 shrink-0 text-brand" />Tổng Quan Bản Quyền (License)</h2>
          {pill && <span className={clsx('inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-semibold', pill[0])}><span className={clsx('h-1.5 w-1.5 rounded-full', pill[1])} />{pill[2]}</span>}
        </div>
        <button type="button" onClick={() => onNavigate('')} className={LINK}>Quản lý bản quyền<ArrowUpRight className="h-3.5 w-3.5" /></button>
      </div>
      {loading && !hasData ? (
        <div className="grid animate-pulse grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">{[0, 1, 2, 3, 4].map((i) => <div key={i} className="h-20 rounded-xl bg-slate-100 dark:bg-slate-800" />)}</div>
      ) : error && !hasData ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50/70 p-4">
          <div className="flex items-center gap-2 text-xs font-medium text-rose-700"><AlertTriangle className="h-4 w-4 shrink-0" />Không thể tải số liệu bản quyền. Vui lòng thử lại.</div>
          <button type="button" onClick={onRetry} className="flex items-center gap-1.5 rounded-lg border border-rose-300 bg-white px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-50"><RefreshCw className="h-3 w-3" />Thử lại</button>
        </div>
      ) : s.totalAll === 0 ? (
        <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 dark:border-slate-700 dark:bg-slate-900/60 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-200/80 bg-blue-50 text-sky-700 dark:text-sky-400 dark:border-slate-700 dark:bg-slate-800"><KeyRound className="h-[18px] w-[18px]" /></div>
            <div className="flex flex-col gap-0.5">
              <span className="text-sm font-bold text-slate-900 dark:text-white">Chưa có bản quyền nào trong hệ thống</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">Phát hành hoặc gán gói bản quyền cho tổ chức để theo dõi hạn mức và thời hạn tại đây.</span>
            </div>
          </div>
          <button type="button" onClick={() => onNavigate('')} className="flex shrink-0 items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-hover">Quản lý bản quyền<ArrowUpRight className="h-3.5 w-3.5" /></button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {kpis.map(([target, label, value, subtitle, Icon, vCls, iCls]) => (
              <button key={label} type="button" onClick={() => onNavigate(target)} className="flex items-center justify-between gap-2 rounded-xl border border-slate-200/80 bg-slate-50/80 p-3 text-left transition-all hover:border-blue-400/70 dark:border-slate-800 dark:bg-slate-900/60">
                <div className="flex min-w-0 flex-col gap-0.5">
                  <span className="truncate text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</span>
                  <span className={clsx('font-mono text-xl font-bold tracking-tight', vCls)}>{Number(value || 0).toLocaleString('vi-VN')}</span>
                  <span className="truncate text-xs text-slate-500 dark:text-slate-400">{subtitle}</span>
                </div>
                <div className={clsx('flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border', iCls)}><Icon className="h-4 w-4" /></div>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
            <div className={clsx(SUBBOX, 'flex flex-col justify-between gap-3 p-3')}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300"><Camera className="h-3.5 w-3.5 shrink-0 text-brand" />Phân Bổ Gói & Hạn Mức Camera</span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{s.aiLicensesCount + s.recordingLicensesCount} gói</span>
              </div>
              <div className="flex flex-col gap-2">
                <Quota icon={Brain} iconCls="text-purple-700 dark:text-purple-300" label="Gói AI & Cơ bản" count={s.aiLicensesCount} used={s.aiUsedCameras} max={s.aiMaxCameras} pct={s.aiUsagePercent} base="bg-purple-600" />
                <Quota icon={Video} iconCls="text-sky-700 dark:text-sky-400" label="Gói Ghi hình (Recording)" count={s.recordingLicensesCount} used={s.recordingUsedCameras} max={s.recordingMaxCameras} pct={s.recordingUsagePercent} base="bg-brand" />
              </div>
              <div className="flex flex-wrap items-center gap-2 border-t border-slate-200/70 pt-1 dark:border-slate-800">
                <span className={chip}><Building2 className="h-3 w-3 shrink-0 text-blue-500" />{s.licensedOrgsCount} tổ chức</span>
                <span className={chip}><ShieldCheck className="h-3 w-3 shrink-0 text-emerald-500" />{s.permanentCount} vĩnh viễn</span>
                <span className={chip}>{s.basicPackagesCount} gói cơ bản</span>
                {s.overLimitCount > 0 && <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-xs font-bold text-rose-700"><AlertTriangle className="h-3 w-3" />{s.overLimitCount} vượt hạn mức</span>}
              </div>
            </div>
            <div className={clsx(SUBBOX, 'flex flex-col gap-2 p-3')}>
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
                  {s.attentionLicenses.length ? <AlertTriangle className="h-3.5 w-3.5 text-amber-500" /> : <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />}
                  {s.attentionLicenses.length ? 'Bản Quyền Cần Chú Ý' : 'Bản Quyền Đang Hoạt Động'}
                </span>
                <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{s.attentionLicenses.length || s.activeCount}</span>
              </div>
              {s.attentionLicenses.length ? s.attentionLicenses.map((l) => (
                <LicRow key={l.id} l={l} onClick={() => onNavigate(l.isExpiringSoon ? 'EXPIRING_SOON' : 'ACTIVE')}>
                  {l.isOverLimit && <Tag tone={ROSE}>Vượt hạn mức</Tag>}
                  {l.isExpiringSoon && l.daysRemaining != null && <Tag tone={AMBER}>Còn {l.daysRemaining} ngày</Tag>}
                  {!l.isOverLimit && !l.isExpiringSoon && l.usagePercent >= 80 && <Tag tone={AMBER}>Mức dùng {l.usagePercent}%</Tag>}
                </LicRow>
              )) : s.activePreviewLicenses.length ? (
                <>
                  <div className="flex items-center gap-2 rounded-lg border border-emerald-200/80 bg-emerald-50/70 px-2.5 py-2 text-xs font-medium text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5 shrink-0" />Tất cả bản quyền đang hoạt động ổn định, không có gói sắp hết hạn hoặc vượt hạn mức.</div>
                  {s.activePreviewLicenses.map((l) => (
                    <LicRow key={l.id} l={l} onClick={() => onNavigate('ACTIVE')}>
                      <span className="rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-600">{l.isPermanent ? 'Vĩnh viễn' : `Đến ${fmtD(l.validTo)}`}</span>
                    </LicRow>
                  ))}
                </>
              ) : <div className={clsx(INNER, 'p-4 text-center text-xs text-slate-500 dark:text-slate-400')}>Chưa có bản quyền nào đang được kích hoạt cho tổ chức.</div>}
            </div>
          </div>
        </>
      )}
    </section>
  );
}
