import { lazy, Suspense } from 'react';
import { useSearchParams } from 'react-router-dom';
import { History, UserRoundCheck, Users, Building2, Settings2, CalendarCheck, BarChart3, Clock, Calendar, ClipboardList, CalendarDays, Settings, PieChart, UserCheck } from 'lucide-react';
import { ModuleTabs } from './ui';
import { PageLoader } from '@/components/ui/Spinner';
import { useTab } from '@/components/ui/Tabs';
import { HeaderTabs } from '@/components/layout/HeaderSlot';
import { useAuth } from '@/lib/auth';

const FaceHistory = lazy(() => import('./FaceHistory'));
const FaceVisitors = lazy(() => import('./FaceVisitors'));
const FaceEmployees = lazy(() => import('./FaceEmployees'));
const FaceDepartments = lazy(() => import('./FaceDepartments'));
const FaceRegistrationApproval = lazy(() => import('./FaceRegistrationApproval'));
const FaceAttendanceConfig = lazy(() => import('./FaceAttendanceConfig'));
const FaceAttendance = lazy(() => import('./FaceAttendance'));
const FaceStatistics = lazy(() => import('./FaceStatistics'));

// Bản HRM (public-hrm v1.0.0): bộ tab riêng, đặt trên header.
const HrmAttendance = lazy(() => import('./hrm/HrmAttendance'));
const HrmTimesheet = lazy(() => import('./hrm/HrmTimesheet'));
const HrmLeaveRequests = lazy(() => import('./hrm/HrmLeaveRequests'));
const HrmHolidays = lazy(() => import('./hrm/HrmHolidays'));
const HrmAttendanceConfig = lazy(() => import('./hrm/HrmAttendanceConfig'));
const HrmStatistics = lazy(() => import('./hrm/HrmStatistics'));

const wrap = (C, module) => <Suspense fallback={<PageLoader />}><C module={module} /></Suspense>;

const HRM_TABS = [
  { key: 'attendance', label: 'Bảng công ngày', icon: Clock, C: HrmAttendance },
  { key: 'timesheet', label: 'Bảng công tháng', icon: Calendar, C: HrmTimesheet },
  { key: 'leave-requests', label: 'Duyệt đơn HR', icon: ClipboardList, C: HrmLeaveRequests },
  { key: 'holidays', label: 'Nghỉ lễ', icon: CalendarDays, C: HrmHolidays },
  { key: 'attendance-config', label: 'Cấu hình chấm công', icon: Settings, C: HrmAttendanceConfig },
  { key: 'statistics', label: 'Thống kê', icon: PieChart, C: HrmStatistics },
];

/** Thanh tab trên header (MainLayout bản gốc: nav + button.header-tab.ioc-tab). */
function FaceHeaderTabs({ tabs, value, onChange }) {
  return (
    <HeaderTabs>
      <nav className="relative flex items-center justify-start gap-1 min-h-[36px] p-[2px] bg-slate-100/60 dark:bg-ioc-panel2 border border-slate-200/50 dark:border-ioc-border rounded-xl min-w-max">
        {tabs.map(({ key, label, icon: Icon }) => {
          const on = key === value;
          return (
            <span key={key} className="inline-flex items-center">
              <button type="button" data-tab-id={key} aria-pressed={on} onClick={() => onChange(key)}
                className={`header-tab ioc-tab relative z-[1] min-h-[30px] px-3 text-xs rounded-lg cursor-pointer whitespace-nowrap transition-all duration-150 inline-flex items-center gap-1.5 ${on
                  ? 'font-bold !text-[#0284c7] dark:!text-sky-400 bg-sky-50/90 dark:bg-sky-500/15 shadow-xs border border-sky-400/80 dark:border-sky-500/40'
                  : 'font-semibold text-slate-600 dark:text-ioc-muted border border-transparent hover:!bg-white dark:hover:!bg-ioc-panel2 hover:!text-slate-900 dark:hover:!text-ioc-text hover:shadow-2xs'}`}>
                <Icon size={13} className={`shrink-0 transition-colors ${on ? 'text-[#0284c7] dark:text-sky-400' : 'text-slate-400 dark:text-ioc-muted'}`} />
                <span>{label}</span>
              </button>
            </span>
          );
        })}
      </nav>
    </HeaderTabs>
  );
}

const HRM_EMP_TABS = [
  { key: 'employees', label: 'Nhân viên', icon: Users, C: FaceEmployees },
  { key: 'departments', label: 'Phòng ban', icon: Building2, C: FaceDepartments },
  { key: 'registration-approval', label: 'Duyệt đăng ký', icon: UserCheck, C: FaceRegistrationApproval },
];

function HrmFacePage({ module }) {
  const [sp, setSp] = useSearchParams();
  const rawTab = sp.get('tab');
  const [attTab, setAttTab] = useTab(HRM_TABS);

  // Lịch sử nhận diện (/cham-cong?tab=history): không hiện thanh tab trên header (giống hrm.atin.vn).
  if (rawTab === 'history') return wrap(FaceHistory, module);

  // Nhóm Nhân viên (/cham-cong?tab=employees | departments | registration-approval): 3 tab trên header.
  if (HRM_EMP_TABS.some((t) => t.key === rawTab)) {
    const activeEmp = HRM_EMP_TABS.find((t) => t.key === rawTab) ?? HRM_EMP_TABS[0];
    const setEmpTab = (next) => {
      const n = new URLSearchParams(sp);
      n.set('tab', next);
      setSp(n, { replace: true });
    };
    return (
      <>
        <FaceHeaderTabs tabs={HRM_EMP_TABS} value={activeEmp.key} onChange={setEmpTab} />
        {wrap(activeEmp.C, module)}
      </>
    );
  }

  // Nhóm Chấm công (/cham-cong?tab=attendance | timesheet | ...): 6 tab trên header.
  const active = HRM_TABS.find((t) => t.key === attTab);
  return (
    <>
      <FaceHeaderTabs tabs={HRM_TABS} value={attTab} onChange={setAttTab} />
      {active && wrap(active.C, module)}
    </>
  );
}

/** Màn module FACE (Nhận diện khuôn mặt). Props: { module } — bản ghi từ /ai-modules/by-code/FACE. Thứ tự tab theo aiModuleTabs gốc. */
export default function FacePage({ module }) {
  const { isHrm } = useAuth();
  if (isHrm) return <HrmFacePage module={module} />;
  const tabs = [
    { key: 'history', label: 'Lịch sử nhận diện', icon: History, element: wrap(FaceHistory, module) },
    { key: 'visitors', label: 'Khách ra vào', icon: UserRoundCheck, element: wrap(FaceVisitors, module) },
    { key: 'employees', label: 'Nhân viên', icon: Users, element: wrap(FaceEmployees, module) },
    { key: 'departments', label: 'Phòng ban', icon: Building2, element: wrap(FaceDepartments, module) },
    { key: 'attendance-config', label: 'Cấu hình chấm công', icon: Settings2, element: wrap(FaceAttendanceConfig, module) },
    { key: 'attendance', label: 'Chấm công', icon: CalendarCheck, element: wrap(FaceAttendance, module) },
    { key: 'statistics', label: 'Thống kê', icon: BarChart3, element: wrap(FaceStatistics, module) },
  ];
  return <ModuleTabs tabs={tabs} />;
}
