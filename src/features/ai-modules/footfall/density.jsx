// Ngưỡng mật độ (rule DENSITY_THRESHOLD của /alerts/ai-modules/FOOTFALL/config), dùng chung cho Lịch sử và Thống kê.
import { useEffect, useState } from 'react';
import { api, useApi, listOf, unwrap } from '@/lib/api';

const DEFAULT = { maxThreshold: 50, minThreshold: 5 };

export function useDensityConfig() {
  const q = useApi('/alerts/ai-modules/FOOTFALL/config');
  const [cfg, setCfg] = useState(DEFAULT);
  useEffect(() => {
    const d = unwrap(q.data);
    const list = Array.isArray(d?.configs) ? d.configs : listOf(q.data);
    const c = (list.find((x) => x.rule_code === 'DENSITY_THRESHOLD') || list[0])?.config_json;
    if (c && typeof c === 'object') setCfg({ maxThreshold: Number(c.maxThreshold) || 50, minThreshold: Number(c.minThreshold) >= 0 ? Number(c.minThreshold) : 5 });
  }, [q.data]);
  const save = (patch) => setCfg((prev) => {
    const next = { ...prev, ...patch };
    api.put('/alerts/ai-modules/FOOTFALL/config?rule_code=DENSITY_THRESHOLD', { config_json: next, severity: 'WARNING', is_enabled: true }).catch(() => {});
    return next;
  });
  return { cfg, save };
}

export function DensityConfigPanel({ density, title = 'Cấu hình ngưỡng phát hiện mật độ khu vực' }) {
  const { cfg, save } = density;
  const NUM = 'w-20 rounded-md border border-slate-300 bg-white px-2 py-1 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200/70 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-900/30">
      <span className="text-xs font-bold text-slate-600 dark:text-slate-100">{title}</span>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Ngưỡng quá đông (≥):
          <input type="number" min={1} value={cfg.maxThreshold} onChange={(e) => save({ maxThreshold: Math.max(1, Number(e.target.value) || 1) })} className={NUM} /></label>
        <label className="flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300">Ngưỡng quá vắng (≤):
          <input type="number" min={0} value={cfg.minThreshold} onChange={(e) => save({ minThreshold: Math.max(0, Number(e.target.value) || 0) })} className={NUM} /></label>
      </div>
    </div>
  );
}
