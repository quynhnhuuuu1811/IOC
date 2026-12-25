import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { GitBranch, Server, ShieldCheck, Layers, Search, Copy, Check, RefreshCw, Loader2, Sparkles, Bug, Zap, Database, KeyRound, Shield } from 'lucide-react';
import { useApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/Button';
import { objOf } from './components/AdminKit';

const box = 'rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-[#0f172a]';
const seg = 'inline-flex rounded-lg border border-slate-200 bg-slate-100 p-0.5 dark:border-slate-700 dark:bg-slate-800';
const sub = 'flex flex-col gap-1.5 rounded-lg border border-slate-200/70 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-900/60';
const STAGE = {
  prod_ready: ['Prod Ready', 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'],
  staging_verified: ['Staging Verified', 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-950/60 dark:text-sky-300'],
  dev: ['Dev', 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-300'],
};
const StageBadge = ({ stage }) => { const [l, c] = STAGE[stage] ?? STAGE.dev; return <span className={clsx('rounded-md border px-2 py-0.5 text-2xs font-bold', c)}>{l}</span>; };

function Kpi({ label, value, icon: Icon, valueClass, iconClass }) {
  return (
    <div className={clsx(box, 'flex items-center justify-between p-3.5')}>
      <div className="flex flex-col gap-0.5">
        <span className="text-2xs font-semibold uppercase text-slate-500 dark:text-slate-400">{label}</span>
        <span className={clsx('text-lg font-bold', valueClass)}>{value}</span>
      </div>
      <Icon className={clsx('h-5 w-5 shrink-0', iconClass)} aria-hidden />
    </div>
  );
}

const Section = ({ icon: Icon, color, title, items }) => items.length > 0 && (
  <div className="flex flex-col gap-1.5">
    <div className={clsx('flex items-center gap-1.5 text-xs font-bold', color)}><Icon className="h-3.5 w-3.5" />{title}</div>
    <ul className="m-0 flex list-disc flex-col gap-1 pl-5 text-xs text-slate-600 dark:text-slate-100">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
  </div>
);
const SubTitle = ({ icon: Icon, color, children }) => (
  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100"><Icon className={clsx('h-3.5 w-3.5', color)} />{children}</div>
);
const Chip = ({ children, tone }) => <span className={clsx('rounded border px-2 py-0.5 font-mono text-2xs font-semibold', tone)}>{children}</span>;

export default function AdminChangelog() {
  const { isSuperAdmin } = useAuth();
  const navigate = useNavigate();
  const [tab, setTab] = useState('product');
  const [stage, setStage] = useState('all');
  const [q, setQ] = useState('');
  const [copied, setCopied] = useState('');
  const query = useApi(isSuperAdmin ? '/system/changelog' : null);
  const denied = !isSuperAdmin || [401, 403].includes(query.error?.status);
  const o = objOf(query.data);

  const copy = (key, text) => {
    if (!text) return;
    navigator.clipboard?.writeText(String(text));
    setCopied(key);
    setTimeout(() => setCopied((c) => (c === key ? '' : c)), 1800);
  };

  const releases = useMemo(() => {
    const all = Array.isArray(o.releases) ? o.releases : [];
    const s = q.trim().toLowerCase();
    return all.filter((r) => {
      if (stage === 'prod' && r.stage !== 'prod_ready' && r.stage !== 'staging_verified') return false;
      if (stage === 'dev' && r.stage !== 'dev') return false;
      if (!s) return true;
      const t = r.technical ?? {}; const c = r.changes ?? {};
      return [r.version, r.title, r.date, ...(c.features || []), ...(c.fixes || []), ...(c.improvements || []), ...(t.migrations || []), ...(t.env_keys || []), ...(t.services_impacted || []), ...Object.values(t.submodules || {})]
        .some((v) => String(v || '').toLowerCase().includes(s));
    });
  }, [o.releases, stage, q]);

  if (denied) {
    return (
      <div className={clsx(box, 'flex flex-col items-center justify-center gap-4 p-8 text-center')}>
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-amber-500/20 bg-amber-500/10 text-amber-700 dark:text-amber-300"><Shield className="h-6 w-6" /></div>
        <h2 className="m-0 text-base font-bold text-slate-900 dark:text-white">Quyền truy cập bị từ chối</h2>
        <Button variant="secondary" size="sm" onClick={() => navigate('/')}>Quay lại</Button>
      </div>
    );
  }

  const tabBtn = (key, Icon, label) => (
    <button type="button" onClick={() => setTab(key)}
      className={clsx('inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-bold transition-colors', tab === key ? 'bg-white text-blue-700 shadow-sm dark:bg-slate-900 dark:text-blue-400' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white')}>
      <Icon className="h-3.5 w-3.5" />{label}
    </button>
  );
  const CopyIcon = ({ k, size = 'h-3.5 w-3.5' }) => (copied === k ? <Check className={clsx(size, 'text-emerald-500')} /> : <Copy className={size} />);

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi label="Phiên bản hiện tại" value={o.tag || 'v1.0.0'} icon={GitBranch} valueClass="font-mono text-blue-700 dark:text-blue-400" iconClass="text-blue-700 dark:text-blue-400" />
        <Kpi label="Môi trường" value={o.environment || 'DEV'} icon={Server} valueClass="uppercase text-slate-900 dark:text-white" iconClass="text-slate-500 dark:text-slate-400" />
        <Kpi label="Bản sẵn sàng Prod" value={o.prod_ready_count ?? 0} icon={ShieldCheck} valueClass="text-emerald-700 dark:text-emerald-400" iconClass="text-emerald-700 dark:text-emerald-400" />
        <Kpi label="Tổng phiên bản" value={o.total_releases ?? 0} icon={Layers} valueClass="text-slate-900 dark:text-white" iconClass="text-indigo-700 dark:text-indigo-400" />
      </div>

      <div className={clsx(box, 'flex flex-col justify-between gap-3 p-3 lg:flex-row lg:items-center')}>
        <div className="flex flex-wrap items-center gap-2">
          <div className={seg}>{tabBtn('product', Layers, 'Changelog Prod')}{tabBtn('technical', ShieldCheck, 'Checklist Kỹ thuật')}</div>
          <div className={seg}>
            {[['all', 'Tất cả'], ['prod', 'Sẵn sàng Prod'], ['dev', 'Đang phát triển (Dev)']].map(([id, label]) => (
              <button key={id} type="button" onClick={() => setStage(id)}
                className={clsx('rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors', stage === id ? 'bg-white text-slate-900 shadow-sm dark:bg-slate-900 dark:text-white' : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white')}>{label}</button>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 sm:w-64">
            <Search className="absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
            <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo phiên bản, tính năng, mã SHA, biến ENV..."
              className="h-8 w-full rounded-lg border border-slate-200 bg-slate-50 pl-8 pr-3 text-xs text-slate-900 focus:border-blue-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100" />
          </div>
          <Button variant="secondary" size="sm" onClick={() => copy('all-prod', o.prod_changelog_markdown)}>
            <CopyIcon k="all-prod" />{copied === 'all-prod' ? 'Đã sao chép' : 'Sao chép Prod Changelog'}
          </Button>
          <Button variant="secondary" size="sm" onClick={() => query.refetch()}>
            <RefreshCw className={clsx('h-3.5 w-3.5', query.isFetching && 'animate-spin')} />Làm mới
          </Button>
        </div>
      </div>

      {query.isLoading ? (
        <div className={clsx(box, 'flex items-center justify-center gap-2 p-8 text-xs text-slate-500 dark:text-slate-400')}><Loader2 className="h-4 w-4 animate-spin text-blue-500" />Đang tải dữ liệu phiên bản...</div>
      ) : releases.length === 0 ? (
        <div className={clsx(box, 'p-8 text-center text-xs font-semibold text-slate-500 dark:text-slate-400')}>Không tìm thấy phiên bản phù hợp</div>
      ) : (
        <div className="flex flex-col gap-3">
          {releases.map((r) => {
            const v = r.version; const c = r.changes ?? {}; const t = r.technical ?? {};
            const key = `card-${v}-${tab}`;
            return (
              <div key={v} className={clsx(box, 'flex flex-col gap-3.5 p-4')}>
                <div className="flex flex-col justify-between gap-2 border-b border-slate-100 pb-3 dark:border-slate-800 sm:flex-row sm:items-center">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-lg bg-blue-600 px-2.5 py-0.5 font-mono text-xs font-bold text-white">{`v${v}`}</span>
                    <StageBadge stage={r.stage} />
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400">{r.date}</span>
                    <h3 className="m-0 text-base font-bold text-slate-900 dark:text-white">{r.title}</h3>
                  </div>
                  <Button variant="ghost" size="sm" className="h-7 self-start px-2.5 sm:self-auto" onClick={() => copy(key, tab === 'product' ? r.prod_markdown : r.technical_markdown)}>
                    <CopyIcon k={key} />{copied === key ? 'Đã sao chép' : tab === 'product' ? 'Sao chép bản Prod' : 'Sao chép Checklist'}
                  </Button>
                </div>
                {tab === 'product' ? (
                  <div className="flex flex-col gap-3">
                    <Section icon={Sparkles} color="text-emerald-700 dark:text-emerald-400" title="Tính năng mới" items={c.features || []} />
                    <Section icon={Bug} color="text-rose-700 dark:text-rose-400" title="Sửa lỗi" items={c.fixes || []} />
                    <Section icon={Zap} color="text-blue-700 dark:text-blue-400" title="Tối ưu & Nâng cấp" items={c.improvements || []} />
                  </div>
                ) : (
                  <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                    <div className={sub}>
                      <SubTitle icon={GitBranch} color="text-blue-700 dark:text-blue-300">Commit SHA 5 Phân hệ</SubTitle>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {Object.entries(t.submodules || {}).map(([name, sha]) => (
                          <button key={name} type="button" onClick={() => copy(`sha-${v}-${name}`, sha)}
                            className="flex items-center justify-between rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-left hover:border-blue-400 dark:border-slate-800 dark:bg-slate-900">
                            <span className="text-2xs font-semibold text-slate-600 dark:text-slate-300">{name}</span>
                            <span className="inline-flex items-center gap-1 font-mono text-2xs font-bold text-blue-700 dark:text-blue-400">{sha}<CopyIcon k={`sha-${v}-${name}`} size="h-3 w-3" /></span>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className={clsx(sub, 'justify-between')}>
                      <div className="flex flex-col gap-1.5">
                        <SubTitle icon={Server} color="text-indigo-700 dark:text-indigo-300">Dịch vụ ảnh hưởng</SubTitle>
                        <div className="flex flex-wrap gap-1.5">
                          {(t.services_impacted || []).length ? t.services_impacted.map((s) => <Chip key={s} tone="border-indigo-200 bg-indigo-50 text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">{s}</Chip>)
                            : <span className="text-xs text-slate-500 dark:text-slate-400">Không có</span>}
                        </div>
                      </div>
                      {t.staging_sync?.verified && (
                        <div className="flex items-center justify-between border-t border-slate-200/60 pt-2 text-2xs dark:border-slate-800">
                          <span className="font-semibold text-slate-500 dark:text-slate-400">Staging xác thực</span>
                          <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">{t.staging_sync.synced_at}</span>
                        </div>
                      )}
                    </div>
                    <div className={sub}>
                      <SubTitle icon={Database} color="text-amber-700 dark:text-amber-300">SQL Migrations</SubTitle>
                      {(t.migrations || []).length ? <ul className="m-0 flex list-disc flex-col gap-1 pl-4 font-mono text-2xs text-slate-600 dark:text-slate-100">{t.migrations.map((m) => <li key={m}>{m}</li>)}</ul>
                        : <span className="text-xs text-slate-500 dark:text-slate-400">Không có migration mới</span>}
                    </div>
                    <div className={sub}>
                      <SubTitle icon={KeyRound} color="text-emerald-700 dark:text-emerald-300">Biến .env mới</SubTitle>
                      {(t.env_keys || []).length ? <div className="flex flex-wrap gap-1.5">{t.env_keys.map((k) => <Chip key={k} tone="border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300">{k}</Chip>)}</div>
                        : <span className="text-xs text-slate-500 dark:text-slate-400">Không có biến .env mới</span>}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
