import OrgChart from '../OrgChart';
import { EmployeeDialog } from './Face';

/** Sơ đồ cấp bậc nhân sự, dùng chung form sửa nhân viên với trang Nhận diện khuôn mặt */
export default function Staff() { return <div className="pb-16"><OrgChart dialog={EmployeeDialog} /></div>; }
