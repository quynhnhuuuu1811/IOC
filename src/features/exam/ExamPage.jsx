import { Navigate, useLocation, useNavigationType } from "react-router-dom";
import { EXAM_BASE, examPath, findPage } from "./examNavigation";
import { ExamLayout } from "./ExamLayout";
import Dashboard from "./screens/Dashboard";
import ExamsScreen from "./screens/ExamsScreen";
import CandidatesScreen from "./screens/CandidatesScreen";
import AreasScreen from "./screens/AreasScreen";
import LiveScreen from "./screens/LiveScreen";
import HistoryScreen from "./screens/HistoryScreen";
import ReviewScreen from "./screens/ReviewScreen";
import CamerasScreen from "./screens/CamerasScreen";
import AuditLogScreen from "./screens/AuditLogScreen";
import ReportsScreen from "./screens/ReportsScreen";

/** Màn hình theo đoạn đường dẫn sau /sat-hach/. src/app/routes.jsx đã trỏ mọi đường dẫn con về đây. */
const SCREENS = {
  dashboard: Dashboard,
  "ky-thi": ExamsScreen,
  "thi-sinh": CandidatesScreen,
  "khu-vuc": AreasScreen,
  "giam-sat-truc-tiep": LiveScreen,
  "theo-doi-nhan-dien": HistoryScreen,
  "hau-kiem": ReviewScreen,
  "thiet-bi-camera": CamerasScreen,
  "bao-cao": ReportsScreen,
  "nhat-ky-he-thong": AuditLogScreen,
};

export default function ExamPage() {
  const { pathname, state, key } = useLocation();
  const navigation = useNavigationType();
  const section = pathname.slice(EXAM_BASE.length + 1).split("/")[0];

  if (section === "theo-doi")
    return (
      <Navigate
        to={examPath(
          navigation === "REPLACE" ? "dashboard" : "theo-doi-nhan-dien",
        )}
        replace
      />
    );

  const Screen = Object.hasOwn(SCREENS, section) ? SCREENS[section] : null;
  if (!Screen) return <Navigate to={examPath("dashboard")} replace />;
  const page = findPage(section);
  return (
    <ExamLayout>
      <Screen key={state?.focus ? key : section} page={page} />
    </ExamLayout>
  );
}
