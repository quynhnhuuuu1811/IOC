// /system — Quản Trị Hệ Thống (bản gốc: System): 7 tab Me, Doanh nghiệp, Phòng ban, Người dùng, Vai trò, Bản quyền, Cảnh báo.
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { UserCircle, Building2, Layers, Users, Shield, KeyRound, Bell, Save, Volume2, CheckCircle2 } from 'lucide-react';
import { api, useApi, listOf, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { fmtDate } from '@/lib/format';
import { Button, Panel, PanelHeader, Table, THead, Th, TBody, Tr, Td, TableMessage, toast } from './components/ui';
import { useOrgId, useRoles } from './data';
import OrganizationTab from './tabs/OrganizationTab';
import DepartmentsTab from './tabs/DepartmentsTab';
import UsersTab from './tabs/UsersTab';

const TABS = [
  { id: 'me', label: 'Tài khoản cá nhân', icon: UserCircle },
  { id: 'organization', label: 'Doanh nghiệp', icon: Building2 },
  { id: 'departments', label: 'Phòng ban', icon: Layers },
  { id: 'users', label: 'Người dùng', icon: Users },
  { id: 'roles', label: 'Vai trò & Phân quyền', icon: Shield },
  { id: 'license', label: 'Bản quyền & Giấy phép', icon: KeyRound },
  { id: 'alerts', label: 'Cấu hình Cảnh báo', icon: Bell },
];

function MeTab() {
  const { user } = useAuth();
  return (
    <Panel>
      <PanelHeader icon={UserCircle} title="Thông tin tài khoản cá nhân" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[
          ['Tên đăng nhập', user?.keycloak_username || user?.username],
          ['Họ và tên', user?.full_name || user?.display_name],
          ['Email', user?.keycloak_email || user?.email],
          ['Vai trò', user?.role_name || user?.role_code],
          ['Mã tổ chức', user?.organization_id ? `#${user.organization_id}` : '—'],
          ['Phạm vi', user?.scope?.unrestricted ? 'Toàn hệ thống' : 'Trong tổ chức'],
        ].map(([k, v]) => (
          <div key={k} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-900/50">
            <div className="text-xs font-semibold text-slate-500 dark:text-slate-400">{k}</div>
            <div className="mt-1 text-sm font-bold text-slate-900 dark:text-white">{v || '—'}</div>
          </div>
        ))}
      </div>
    </Panel>
  );
}

function RolesTab() {
  const orgId = useOrgId();
  const roles = useRoles(orgId);
  return (
    <Panel>
      <PanelHeader icon={Shield} title="Vai trò & Phân quyền" />
      <Table>
        <THead><Th>Mã vai trò</Th><Th>Tên vai trò</Th><Th>Mô tả</Th><Th align="center">Loại</Th></THead>
        <TBody>
          {roles.isLoading ? <TableMessage colSpan={4}>Đang tải danh sách vai trò...</TableMessage>
            : roles.items.length === 0 ? <TableMessage colSpan={4}>Chưa có vai trò nào trong tổ chức.</TableMessage>
              : roles.items.map((r) => (
                <Tr key={r.id}>
                  <Td className="font-mono text-xs font-bold text-sky-700 dark:text-sky-400">{r.code || `ROLE_${r.id}`}</Td>
                  <Td className="font-semibold">{r.name}</Td>
                  <Td className="max-w-md truncate text-xs text-slate-500 dark:text-slate-400">{r.description || '—'}</Td>
                  <Td align="center"><span className="rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">{r.is_system ? 'Hệ thống' : 'Tổ chức'}</span></Td>
                </Tr>
              ))}
        </TBody>
      </Table>
    </Panel>
  );
}

function LicenseTab() {
  const entQ = useApi('/licenses/my-entitlements');
  const items = listOf(entQ.data);
  return (
    <Panel>
      <PanelHeader icon={KeyRound} title="Bản quyền & Giấy phép đang áp dụng" />
      <Table>
        <THead><Th>Gói bản quyền</Th><Th>Trạng thái</Th><Th align="center">Camera sử dụng</Th><Th>Hiệu lực</Th><Th>Mã giấy phép</Th></THead>
        <TBody>
          {entQ.isLoading ? <TableMessage colSpan={5}>Đang tải thông tin bản quyền...</TableMessage>
            : items.length === 0 ? <TableMessage colSpan={5}>Chưa có giấy phép nào được gán cho tổ chức.</TableMessage>
              : items.map((l) => (
                <Tr key={l.id || l.license_id}>
                  <Td className="font-bold">{l.subject_display || l.plan_code || 'Gói tiêu chuẩn'}</Td>
                  <Td><span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"><CheckCircle2 size={12} />{l.assignment_status || l.status || 'ACTIVE'}</span></Td>
                  <Td align="center" className="font-mono text-xs font-bold">{l.used_cameras ?? 0} / {l.max_cameras ?? l.limits?.max_cameras ?? '∞'}</Td>
                  <Td className="font-mono text-xs">{l.is_permanent || !l.valid_to ? 'Vĩnh viễn' : fmtDate(l.valid_to)}</Td>
                  <Td className="max-w-[200px] truncate font-mono text-xs text-slate-500 dark:text-slate-400">{l.license_key || l.license_id || '—'}</Td>
                </Tr>
              ))}
        </TBody>
      </Table>
    </Panel>
  );
}

function AlertsTab() {
  const orgId = useOrgId();
  const prefQ = useApi('/alerts/preferences', { org_id: orgId });
  const soundsQ = useApi('/alerts/sound/list', { organization_id: orgId });
  const pref = unwrap(prefQ.data) ?? {};
  const sounds = listOf(soundsQ.data);
  const [soundEnabled, setSoundEnabled] = useState(pref.sound_enabled ?? true);
  const [telegramEnabled, setTelegramEnabled] = useState(pref.telegram_enabled ?? false);
  const [zaloEnabled, setZaloEnabled] = useState(pref.zalo_enabled ?? false);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    setSaving(true);
    try {
      await api.patch('/alerts/preferences', { org_id: orgId, sound_enabled: soundEnabled, telegram_enabled: telegramEnabled, zalo_enabled: zaloEnabled });
      toast('Đã lưu cấu hình cảnh báo');
    } catch { toast('Không thể lưu cấu hình cảnh báo', 'error'); } finally { setSaving(false); }
  };

  return (
    <Panel>
      <PanelHeader icon={Bell} title="Cấu hình Cảnh báo & Âm thanh" actions={<Button loading={saving} onClick={save}><Save size={15} /><span>Lưu cấu hình</span></Button>} />
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        {[
          ['Âm thanh cảnh báo trình duyệt', 'Phát còi/chuông khi có sự kiện khẩn cấp', soundEnabled, setSoundEnabled],
          ['Cảnh báo qua Telegram Bot', 'Gửi thông báo tức thời tới nhóm Telegram trực ban', telegramEnabled, setTelegramEnabled],
          ['Cảnh báo qua Zalo OA', 'Gửi tin nhắn cảnh báo qua Zalo Bot doanh nghiệp', zaloEnabled, setZaloEnabled],
        ].map(([title, desc, val, setVal]) => (
          <label key={title} className="flex cursor-pointer items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 dark:border-slate-800 dark:bg-slate-900/50">
            <div><div className="text-sm font-bold text-slate-900 dark:text-white">{title}</div><div className="mt-1 text-xs text-slate-500 dark:text-slate-400">{desc}</div></div>
            <input type="checkbox" checked={val} onChange={(e) => setVal(e.target.checked)} className="mt-1 h-4 w-4 accent-blue-600" />
          </label>
        ))}
      </div>
      {sounds.length > 0 && (
        <div className="mt-2 space-y-2">
          <div className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400"><Volume2 size={14} />Danh sách âm thanh ({sounds.length})</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {sounds.map((s, i) => (
              <div key={s.id || i} className="flex items-center justify-between rounded-xl border border-slate-200 px-3 py-2 text-xs dark:border-slate-800">
                <span className="truncate font-semibold">{s.name || s.label || s.file_name}</span>
                <span className="font-mono text-slate-500 dark:text-slate-400">{s.code || s.type || 'mp3'}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </Panel>
  );
}

export default function SystemPage() {
  const [sp, setSp] = useSearchParams();
  const active = TABS.some((t) => t.id === sp.get('tab')) ? sp.get('tab') : 'organization';
  const setTab = (id) => setSp({ tab: id }, { replace: true });

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <nav role="tablist" className="inline-flex w-fit max-w-full flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-slate-700/80 dark:bg-slate-800/80">
        {TABS.map((t) => {
          const on = active === t.id;
          return (
            <button key={t.id} type="button" role="tab" aria-selected={on} onClick={() => setTab(t.id)}
              className={clsx('flex cursor-pointer items-center gap-2 whitespace-nowrap rounded-lg border px-3 py-1.5 text-sm transition-all',
                on ? 'border-brand bg-sky-50 font-semibold text-sky-700 dark:text-sky-400 shadow-sm dark:bg-sky-500/10' : 'border-transparent font-medium text-slate-500 hover:bg-slate-200/50 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-700/50 dark:hover:text-slate-100')}>
              <t.icon size={15} className={on ? 'text-sky-700 dark:text-sky-400' : 'text-slate-500 dark:text-slate-400'} />{t.label}
            </button>
          );
        })}
      </nav>
      {active === 'me' && <MeTab />}
      {active === 'organization' && <OrganizationTab />}
      {active === 'departments' && <DepartmentsTab />}
      {active === 'users' && <UsersTab />}
      {active === 'roles' && <RolesTab />}
      {active === 'license' && <LicenseTab />}
      {active === 'alerts' && <AlertsTab />}
    </div>
  );
}
