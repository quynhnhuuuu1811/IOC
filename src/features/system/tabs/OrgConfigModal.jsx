import { useEffect, useMemo, useState } from 'react';
import { BrainCircuit, ChevronDown, Globe, Layers, Save, Wrench } from 'lucide-react';
import clsx from 'clsx';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi, listOf } from '@/lib/api';
import { Button, Dialog, FormField, Input, Toggle, toast } from '../components/ui';
import { errMsg } from '../data';

const TABS = [
  { id: 'branding', label: 'Thương hiệu & Logo', icon: Globe },
  { id: 'ai', label: 'Cấu hình AI / Modules', icon: BrainCircuit },
  { id: 'features', label: 'Tính năng', icon: Wrench },
];
const CATEGORY_LABEL = { ANOMALY: 'Phát hiện bất thường', RETAIL: 'Trí tuệ bán lẻ & chuỗi cửa hàng' };

/** Cấu hình đơn vị: branding, bật/tắt module AI và tính năng đã được cấp phát (System → OrgConfig). */
export function OrgConfigModal({ org, branding, onClose }) {
  const open = !!org;
  const qc = useQueryClient();
  const [tab, setTab] = useState('ai');
  const [title, setTitle] = useState('');
  const [mods, setMods] = useState({});
  const [feats, setFeats] = useState({});
  const [openCat, setOpenCat] = useState({});
  const [saving, setSaving] = useState(false);

  const modulesQ = useApi(open ? '/ai-modules' : null, { include_categories: true, limit: 500, organization_id: org?.id });
  const featuresQ = useApi(open ? `/organization-features/${org?.id}` : null);
  const businessQ = useApi(open ? `/organization-business/${org?.id}` : null);
  const modules = listOf(modulesQ.data);
  const features = featuresQ.data ?? {};
  const menu = useMemo(() => (businessQ.data?.menu_items ?? []).filter((m) => m.required_feature || m.id), [businessQ.data]);

  useEffect(() => {
    if (!open) return;
    setTitle(branding?.title ?? '');
    const disabledAi = new Set(features.disabled_ai_modules ?? []);
    setMods(Object.fromEntries(modules.map((m) => [m.id, m.company_is_enabled !== false && !disabledAi.has(m.code)])));
    const disabled = new Set(features.disabled_features ?? []);
    setFeats(Object.fromEntries(menu.map((m) => { const k = m.required_feature || m.id; return [k, !disabled.has(k)]; })));
  }, [open, branding, modulesQ.data, featuresQ.data, menu]); // eslint-disable-line react-hooks/exhaustive-deps

  const { groups, standalone } = useMemo(() => {
    const cats = modules.filter((m) => m.module_type === 'CATEGORY');
    const g = cats.map((c) => ({ ...c, children: modules.filter((m) => m.parent_id === c.id && m.module_type !== 'CATEGORY') })).filter((c) => c.children.length);
    const inGroup = new Set(g.flatMap((c) => [c.id, ...c.children.map((x) => x.id)]));
    return { groups: g, standalone: modules.filter((m) => !inGroup.has(m.id) && m.module_type !== 'CATEGORY') };
  }, [modules]);

  const save = async () => {
    setSaving(true);
    try {
      if (tab === 'branding') {
        await api.post('/organization-branding', { organization_id: org.id, title: title.trim() || null });
        qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith('/organization-branding') });
        toast('Lưu thông tin thương hiệu thành công.');
      } else if (tab === 'ai') {
        await api.patch('/ai-modules/organization-settings/bulk', { organization_id: Number(org.id), settings: Object.entries(mods).map(([id, on]) => ({ ai_module_id: id, is_enabled: on })) });
        toast('Lưu cấu hình AI Modules thành công.');
      } else {
        await api.patch('/ai-modules/organization-feature-settings/bulk', { organization_id: Number(org.id), settings: Object.entries(feats).map(([k, on]) => ({ feature_key: k, is_enabled: on })) });
        toast('Lưu cấu hình tính năng thành công.');
      }
    } catch (e) {
      toast(errMsg(e, 'Không lưu được cấu hình'), 'error');
    } finally { setSaving(false); }
  };

  const ModRow = ({ m }) => (
    <label className="flex cursor-pointer items-center justify-between gap-3 px-3 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800/50">
      <span className="flex items-center gap-2.5">
        <input type="checkbox" checked={!!mods[m.id]} onChange={(e) => setMods((s) => ({ ...s, [m.id]: e.target.checked }))} className="h-4 w-4 rounded border-slate-300 accent-blue-600" />
        <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{m.name}</span>
        <span className="font-mono text-2xs text-slate-500 dark:text-slate-400">{m.code}</span>
      </span>
      <span className={clsx('rounded-md border px-2 py-0.5 text-2xs font-bold uppercase', mods[m.id] ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300' : 'border-slate-200 bg-slate-100 text-slate-600 dark:text-slate-300 dark:border-slate-700 dark:bg-slate-800')}>
        {mods[m.id] ? 'Đang bật' : 'Đã tắt'}
      </span>
    </label>
  );

  return (
    <Dialog open={open} onClose={onClose} size="xl" title="Cấu hình đơn vị" description={org?.name} icon={<Globe size={20} />} busy={saving}
      footer={<>
        <Button variant="secondary" size="sm" onClick={onClose}>Đóng</Button>
        <Button size="sm" onClick={save} loading={saving}>{!saving && <Save size={15} />}{tab === 'branding' ? 'Lưu thương hiệu' : tab === 'ai' ? 'Lưu AI/Modules' : 'Lưu tính năng'}</Button>
      </>}>
      <div className="mb-5 grid grid-cols-3 gap-1 rounded-xl border border-slate-200 p-1 dark:border-slate-700">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className={clsx('inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition-all',
              tab === t.id ? 'border border-slate-200 bg-white font-semibold text-blue-700 shadow-sm dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400' : 'border border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400')}>
            <t.icon size={15} />{t.label}
          </button>
        ))}
      </div>

      {tab === 'branding' && (
        <div className="flex flex-col gap-4 px-1">
          <p className="m-0 text-xs text-slate-500 dark:text-slate-400">Cập nhật logo và tiêu đề hiển thị theo đơn vị</p>
          <div className="flex items-center gap-3">
            <span className="flex h-14 w-14 items-center justify-center rounded-xl border border-blue-500/20 bg-blue-500/10 text-lg font-bold text-blue-700 dark:text-blue-300">{org?.name?.slice(0, 1)}</span>
            <span className="flex h-14 w-14 items-center justify-center rounded-full border border-purple-500/20 bg-purple-500/10 text-lg font-bold text-purple-700 dark:text-purple-300">{org?.name?.slice(0, 1)}</span>
          </div>
          <FormField label="Tiêu đề hiển thị"><Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Nhập tiêu đề hiển thị..." maxLength={255} /></FormField>
        </div>
      )}

      {tab === 'ai' && (
        <div className="flex flex-col gap-3 px-1">
          <div className="rounded-xl border border-slate-200 px-3 py-2.5 text-xs text-slate-600 dark:border-slate-700 dark:text-slate-300">
            Quản trị viên đơn vị: Bạn có thể bật/tắt các Module AI và tính năng con trong phạm vi đã được Quản trị viên hệ thống cấp phép.
          </div>
          {modulesQ.isLoading && <p className="animate-pulse text-sm text-slate-500 dark:text-slate-400">Đang tải...</p>}
          {groups.map((g) => {
            const on = g.children.filter((c) => mods[c.id]).length;
            return (
              <div key={g.id} className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 dark:border-slate-700 dark:bg-slate-800/40">
                <div className="flex items-center gap-3 px-4 py-3">
                  <Layers size={18} className="text-blue-600" />
                  <div className="min-w-0 flex-1">
                    <p className="m-0 text-sm font-semibold text-slate-900 dark:text-slate-100">{CATEGORY_LABEL[g.code] ?? g.name}</p>
                    <p className="m-0 text-xs text-slate-500 dark:text-slate-400">{on ? `Đang bật ${on}/${g.children.length} submodule` : 'Đang tắt tất cả submodule'}</p>
                  </div>
                  <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300">
                    <input type="checkbox" checked={on === g.children.length} onChange={(e) => setMods((s) => ({ ...s, ...Object.fromEntries(g.children.map((c) => [c.id, e.target.checked])) }))} className="h-4 w-4 accent-blue-600" />
                    {on === g.children.length ? 'Bật' : 'Tắt'}
                  </label>
                  <button type="button" onClick={() => setOpenCat((s) => ({ ...s, [g.id]: !s[g.id] }))} aria-label="Mở rộng" className="rounded p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700">
                    <ChevronDown size={16} className={clsx('transition-transform', openCat[g.id] && 'rotate-180')} />
                  </button>
                </div>
                {openCat[g.id] && <div className="divide-y divide-slate-200 border-t border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-700 dark:bg-[#0f172a]">{g.children.map((m) => <ModRow key={m.id} m={m} />)}</div>}
              </div>
            );
          })}
          {standalone.length > 0 && <p className="m-0 mt-1 text-2xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Module độc lập ({standalone.length})</p>}
          <div className="divide-y divide-slate-200 overflow-hidden rounded-xl border border-slate-200 dark:divide-slate-800 dark:border-slate-700">{standalone.map((m) => <ModRow key={m.id} m={m} />)}</div>
        </div>
      )}

      {tab === 'features' && (
        <div className="flex flex-col gap-3 px-1">
          <p className="m-0 text-2xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Tính năng cấp Trang & Module</p>
          {!menu.length && <p className="text-sm italic text-slate-500 dark:text-slate-400">Chưa có tính năng</p>}
          <div className="grid gap-2 sm:grid-cols-2">
            {menu.map((m) => {
              const k = m.required_feature || m.id;
              return (
                <div key={m.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 px-3 py-2.5 dark:border-slate-700">
                  <div className="min-w-0">
                    <p className="m-0 truncate text-sm font-semibold text-slate-900 dark:text-slate-100">{m.label_vi || m.label}</p>
                    <p className="m-0 truncate font-mono text-2xs text-slate-500 dark:text-slate-400">{k}</p>
                  </div>
                  <Toggle checked={!!feats[k]} onChange={(v) => setFeats((s) => ({ ...s, [k]: v }))} label={m.label} />
                </div>
              );
            })}
          </div>
        </div>
      )}
    </Dialog>
  );
}
