// /system — Quản Trị Hệ Thống (bản gốc: System). Tab nằm trên header (?tab=), mặc định "Tài khoản hiện tại".
import { useSearchParams } from 'react-router-dom';
import { User, Mail, Clock, Building2, Layers, Users, Shield, Cpu, Bell } from 'lucide-react';
import { KeyIcon } from './tabs/license/icons';
import { useAuth } from '@/lib/auth';
import { PageHeaderTabs } from '@/components/layout/PageHeaderTabs';
import { StatusBadge } from './components/ui';
import { useOrgs, useDepartments } from './data';
import OrganizationTab from './tabs/OrganizationTab';
import DepartmentsTab from './tabs/DepartmentsTab';
import UsersTab from './tabs/UsersTab';
import RolesTab from './tabs/RolesTab';
import LicenseTab from './tabs/LicenseTab';
import IntegrationTab from './tabs/IntegrationTab';
import AlertsTab from './tabs/alerts/AlertsTab';

const TABS = [
  { id: 'me', label: 'Tài khoản hiện tại', icon: User },
  { id: 'organization', label: 'Quản lý Tổ chức', icon: Building2 },
  { id: 'departments', label: 'Quản lý Phòng ban', icon: Building2 },
  { id: 'users', label: 'Quản lý Người dùng', icon: Users },
  { id: 'roles', label: 'Vai trò & Phân quyền', icon: Shield },
  { id: 'license', label: 'Bản quyền & Giấy phép', icon: KeyIcon },
  { id: 'integration', label: 'Tích hợp & API', icon: Cpu },
  { id: 'alerts', label: 'Cấu hình Cảnh báo', icon: Bell },
];
const ALIAS = { companies: 'organization', organizations: 'organization' };

const fmtDateTime = (v) => (v ? new Date(v).toLocaleString('vi-VN') : '—');

function InfoItem({ icon: Icon, label, value }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900/50">
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-blue-500 dark:border-slate-800 dark:bg-[#0f172a]"><Icon size={18} /></div>
      <div className="flex min-w-0 flex-col">
        <span className="text-[11px] font-semibold uppercase text-slate-500 dark:text-slate-400">{label}</span>
        <span className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">{value}</span>
      </div>
    </div>
  );
}

function MeTab() {
  const { user: me, isLoading, organizationId } = useAuth();
  const orgs = useOrgs();
  const depts = useDepartments(organizationId);
  const orgId = me?.organization_id;
  const deptId = me?.department_id;
  return (
    <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
      <div className="border-b border-slate-200 pb-3 dark:border-slate-800">
        <h2 className="m-0 flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-slate-100"><User className="text-blue-600" size={22} />Tài khoản hiện tại</h2>
      </div>
      {isLoading && <div className="flex items-center justify-center gap-2 py-8 text-sm text-slate-500">Đang tải thông tin...</div>}
      {me && !isLoading && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-[#f4f7fc] p-4 dark:border-slate-800 dark:bg-slate-900">
            <div className="flex items-center gap-3.5">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-[#0284c7] text-xl font-bold text-white shadow-sm"><User size={28} /></div>
              <div className="flex flex-col">
                <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">{me.full_name || me.keycloak_username}</h3>
                <span className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"><Mail size={13} className="text-blue-500" /> {me.keycloak_email || 'Chưa có email'}</span>
              </div>
            </div>
            <StatusBadge status={me.status ?? 'active'} />
          </div>
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <InfoItem icon={User} label="Tên đăng nhập" value={me.keycloak_username} />
            <InfoItem icon={Clock} label="Đăng nhập gần nhất" value={fmtDateTime(me.last_login_at)} />
            <InfoItem icon={Building2} label="Đơn vị" value={orgId != null ? orgs.items.find((o) => o.id === orgId)?.name || orgId : '—'} />
            <InfoItem icon={Layers} label="Phòng ban" value={deptId != null ? depts.items.find((d) => d.id === deptId)?.name || deptId : '—'} />
          </div>
        </div>
      )}
    </div>
  );
}

const PANELS = { me: MeTab, organization: OrganizationTab, departments: DepartmentsTab, users: UsersTab, roles: RolesTab, license: LicenseTab, integration: IntegrationTab, alerts: AlertsTab };

export default function SystemPage() {
  const [sp, setSp] = useSearchParams();
  const raw = sp.get('tab') || 'me';
  const tab = ALIAS[raw] || raw;
  const active = PANELS[tab] ? tab : 'me';
  const Panel = PANELS[active];

  return (
    <div className="box-border flex w-full min-w-0 min-h-0 flex-col gap-4 bg-[#eef2f8] pb-20 dark:bg-transparent sm:pb-24">
      <PageHeaderTabs label="Quản Trị Hệ Thống" tabs={TABS} value={active} onChange={(id) => setSp({ tab: id })} />
      <div className="min-w-0 flex-1"><Panel /></div>
    </div>
  );
}
