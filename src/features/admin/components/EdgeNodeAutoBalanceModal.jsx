// Modal "Tự chia tải AI" (Auto-Balance) — đếm node AUTO sẵn sàng theo module, giống bản gốc.
import { useMemo } from 'react';
import clsx from 'clsx';
import { Shuffle, Layers, Check, Server, AlertTriangle } from 'lucide-react';
import { LBtn, LCheck, LModal } from './AdminEdgeNodesUi';
import { AI_MODULES } from './EdgeNodeShared';

const mods = (n) => (Array.isArray(n?.ai_modules) ? n.ai_modules.map((m) => String(m).toUpperCase()).filter(Boolean) : []);

export default function EdgeNodeAutoBalanceModal({ nodes, module, setModule, rebalanceManual, setRebalanceManual, includeOffline, setIncludeOffline, busy, onClose, onSubmit }) {
  const auto = nodes.filter((n) => String(n?.dispatch_mode).toUpperCase() === 'AUTO');
  const eligible = auto.filter((n) => { const s = String(n?.status).toUpperCase(); return !(s === 'DISABLED' || s === 'MAINTENANCE' || (!includeOffline && s !== 'ONLINE')); });
  const offline = auto.filter((n) => String(n?.status).toUpperCase() === 'OFFLINE');
  const grid = useMemo(() => {
    const codes = [...new Set([...AI_MODULES, ...auto.flatMap(mods)])];
    const cnt = (list, c) => list.filter((n) => { const m = mods(n); return !m.length || m.includes(c); }).length;
    return codes.map((code, i) => ({ code, e: cnt(eligible, code), o: cnt(offline, code), i }))
      .sort((a, b) => (a.e > 0 ? 0 : 1) - (b.e > 0 ? 0 : 1) || b.e - a.e || a.i - b.i);
  }, [auto, eligible, offline]);
  const cur = module === 'ALL' ? { e: eligible.length, o: offline.length } : grid.find((g) => g.code === module) ?? { e: 0, o: 0 };
  const card = (on) => clsx('flex w-full flex-col gap-1 rounded-xl border p-3 text-left transition-colors',
    on ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-500/20 dark:bg-blue-950/40' : 'border-slate-200 bg-white hover:border-blue-300 dark:border-slate-800 dark:bg-slate-900/60');

  return (
    <LModal open onClose={() => !busy && onClose()} size="lg" icon={Shuffle} title="Tự động phân bổ camera AI (Auto-Balance)"
      description="Phân chia đều các camera đang bật chức năng AI cho các Edge Node ở chế độ AUTO, đảm bảo mỗi camera chỉ có duy nhất 1 node PRIMARY."
      footer={<><LBtn onClick={onClose} disabled={busy}>Hủy</LBtn><LBtn variant="primary" icon={Shuffle} loading={busy} onClick={onSubmit}>Chạy phân bổ ngay</LBtn></>}>
      <div className="flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <span className="text-2xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Module AI cần phân bổ</span>
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2 py-0.5 text-2xs font-semibold text-emerald-700 dark:text-emerald-300"><Server size={12} />{eligible.length} node AUTO sẵn sàng</span>
        </div>
        <button type="button" aria-pressed={module === 'ALL'} onClick={() => setModule('ALL')} className={clsx(card(module === 'ALL'), '!flex-row items-center justify-between')}>
          <div className="flex items-center gap-3">
            <span className="grid h-9 w-9 place-items-center rounded-lg bg-blue-600/10 text-blue-700"><Layers size={16} /></span>
            <div className="flex flex-col"><span className="text-sm font-semibold text-slate-900 dark:text-white">Tất cả module AI đang hoạt động</span>
              <span className="text-xs text-slate-500 dark:text-slate-400">Tự động phân bổ đồng thời mọi module AI có Edge Node AUTO sẵn sàng</span></div>
          </div>
          <span className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">{eligible.length} node{module === 'ALL' && <Check size={16} className="text-blue-600" />}</span>
        </button>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4">
          {grid.map((g) => (
            <button key={g.code} type="button" aria-pressed={module === g.code} onClick={() => setModule(g.code)} className={clsx(card(module === g.code), !g.e && 'opacity-60')}>
              <div className="flex items-center justify-between gap-2"><span className="font-mono text-xs font-bold text-slate-900 dark:text-white">{g.code}</span>
                <span className="flex items-center gap-1 text-2xs text-slate-500 dark:text-slate-400">{g.e} node{module === g.code && <Check size={13} className="text-blue-600" />}</span></div>
            </button>
          ))}
        </div>
        {cur.e === 0 && (
          <div className="flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 p-3 text-xs text-amber-800 dark:border-amber-800 dark:bg-amber-950/30 dark:text-amber-300">
            <AlertTriangle size={15} className="mt-0.5 shrink-0" />
            <span>{!includeOffline && cur.o > 0
              ? `Hiện chưa có node AUTO trực tuyến cho module này, nhưng có ${cur.o} node AUTO đang ngoại tuyến. Bật tùy chọn "Bao gồm cả node AUTO đang ngoại tuyến" để phân bổ trước.`
              : 'Chưa có Edge Node nào ở chế độ AUTO hỗ trợ module này. Hãy chuyển ít nhất 1 node sang chế độ AUTO và bật module tương ứng trước khi phân bổ.'}</span>
          </div>
        )}
        <div className="flex flex-col gap-2 rounded-xl border border-slate-200 p-3 dark:border-slate-800">
          <LCheck checked={rebalanceManual} onChange={setRebalanceManual}>Chia lại cả các camera đã gán thủ công (MANUAL)</LCheck>
          <LCheck checked={includeOffline} onChange={setIncludeOffline}>Bao gồm cả node AUTO đang ngoại tuyến (chuẩn bị trước)</LCheck>
        </div>
      </div>
    </LModal>
  );
}
