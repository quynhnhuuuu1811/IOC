// /admin/features — Phân quyền Tính năng & Module AI theo Tổ chức (chunk gốc: AdminFeatures).
import { useEffect, useMemo, useState } from 'react';
import { Building2, RefreshCw, Save, ToggleRight } from 'lucide-react';
import { api, useApi, listOf } from '@/lib/api';
import { objOf, useFlash } from './components/AdminKit';
import { Btn, Panel, SelectBox } from './components/AdminDevicesUi';
import { useOrganizations } from './components/AdminLicensesData';
import { AiModulesSection, SystemFeaturesSection, PagesSection, SYSTEM_FEATURES, ALL_TABS } from './components/AdminFeaturesSections';

export default function AdminFeatures() {
  const [flash, flashNode] = useFlash();
  const orgs = useOrganizations();
  const [orgId, setOrgId] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!orgId && orgs.length) setOrgId(String(orgs[0].id));
  }, [orgs, orgId]);

  const modsQ = useApi('/ai-modules', { include_categories: true, include_disabled: true, limit: 500 });
  const featQ = useApi(orgId ? `/organization-features/${orgId}` : null);
  const orgSetQ = useApi(orgId ? '/ai-modules/organization-settings/list' : null, orgId ? { organization_id: orgId } : undefined);
  const licQ = useApi(orgId ? '/admin/licenses' : null, orgId ? { company_id: orgId, limit: 100 } : undefined);

  const modules = useMemo(() => listOf(modsQ.data).filter((m) => !m.parent_id && m.module_type !== 'IOT'), [modsQ.data]);
  const [master, setMaster] = useState(true);
  const [enabled, setEnabled] = useState({});
  const [features, setFeatures] = useState({});
  const [tabs, setTabs] = useState({});

  useEffect(() => {
    const f = objOf(featQ.data);
    const settings = listOf(orgSetQ.data);
    const on = {};
    for (const m of modules) {
      const s = settings.find((x) => x.ai_module_id === m.id || x.code === m.code);
      on[m.id] = s ? !!s.is_enabled : (f.enabled_ai_modules ? f.enabled_ai_modules.includes(m.code) : m.company_is_enabled !== false);
    }
    setEnabled(on);
    setMaster(!f.ai_modules_explicitly_disabled);

    const disabledFeats = new Set(f.disabled_features ?? []);
    setFeatures(Object.fromEntries(SYSTEM_FEATURES.map((k) => [k, !disabledFeats.has(k)])));
    setTabs(Object.fromEntries(ALL_TABS.map((k) => [k, !disabledFeats.has(k)])));
  }, [modules, featQ.data, orgSetQ.data]);

  const licMap = useMemo(() => {
    const map = new Map();
    for (const l of listOf(licQ.data)) {
      for (const k of (l.ai_module_keys || l.modules || [])) {
        map.set(String(k).toUpperCase(), { permanent: !!l.is_permanent || !l.valid_to, validTo: l.valid_to });
      }
    }
    return map;
  }, [licQ.data]);

  const licensed = (code) => licMap.get(String(code || '').toUpperCase()) || null;
  const moduleActive = (secId) => {
    const m = modules.find((x) => String(x.code || '').toLowerCase() === String(secId).toLowerCase());
    if (!m) return null;
    return !!(master && enabled[m.id]);
  };

  const save = async () => {
    if (!orgId) return;
    setSaving(true);
    try {
      const disabled_features = [
        ...SYSTEM_FEATURES.filter((k) => features[k] === false),
        ...ALL_TABS.filter((k) => tabs[k] === false),
      ];
      await api.patch('/ai-modules/organization-settings/bulk', {
        organization_id: Number(orgId),
        ai_modules_explicitly_disabled: !master,
        settings: modules.map((m) => ({ ai_module_id: m.id, is_enabled: !!enabled[m.id] })),
      });
      await api.patch(`/organization-features/${orgId}`, { disabled_features });
      flash('Đã lưu phân quyền tính năng và module AI thành công.');
    } catch (e) {
      flash(e?.body?.detail || e.message || 'Không thể lưu cấu hình tính năng.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex w-full flex-col gap-4 font-sans text-slate-900 dark:text-slate-100">
      <Panel className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <ToggleRight className="h-5 w-5 text-brand" />
            <h1 className="m-0 text-lg font-bold text-slate-900 dark:text-white">Phân quyền Tính năng Tổ chức</h1>
          </div>
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-slate-500 dark:text-slate-400" />
            <SelectBox
              className="w-64"
              value={orgId}
              onChange={setOrgId}
              options={orgs.length ? orgs.map((o) => ({ value: String(o.id), label: `${o.name} (#${o.id})` })) : [{ value: '', label: 'Chưa có tổ chức' }]}
            />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Btn icon={RefreshCw} onClick={() => { featQ.refetch(); orgSetQ.refetch(); modsQ.refetch(); }}>Làm mới</Btn>
          <Btn variant="primary" icon={Save} loading={saving} disabled={!orgId} onClick={save}>Lưu thay đổi</Btn>
        </div>
      </Panel>

      <Panel className="flex flex-col gap-6">
        <AiModulesSection modules={modules} enabled={enabled} setEnabled={setEnabled} master={master} setMaster={setMaster} licensed={licensed} />
        <SystemFeaturesSection features={features} setFeatures={setFeatures} />
        <PagesSection tabs={tabs} setTabs={setTabs} moduleActive={moduleActive} />
      </Panel>
      {flashNode}
    </div>
  );
}
