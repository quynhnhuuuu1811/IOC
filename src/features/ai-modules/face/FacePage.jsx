import { lazy, Suspense } from 'react';
import { History, UserRoundCheck, Users, Building2, Settings2, CalendarCheck, BarChart3 } from 'lucide-react';
import { ModuleTabs } from './ui';
import { PageLoader } from '@/components/ui/Spinner';

const FaceHistory = lazy(() => import('./FaceHistory'));
const FaceVisitors = lazy(() => import('./FaceVisitors'));
const FaceEmployees = lazy(() => import('./FaceEmployees'));
const FaceDepartments = lazy(() => import('./FaceDepartments'));
const FaceAttendanceConfig = lazy(() => import('./FaceAttendanceConfig'));
const FaceAttendance = lazy(() => import('./FaceAttendance'));
const FaceStatistics = lazy(() => import('./FaceStatistics'));

const wrap = (C, module) => <Suspense fallback={<PageLoader />}><C module={module} /></Suspense>;

/** Màn module FACE (Nhận diện khuôn mặt). Props: { module } — bản ghi từ /ai-modules/by-code/FACE. Thứ tự tab theo aiModuleTabs gốc. */
export default function FacePage({ module }) {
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
