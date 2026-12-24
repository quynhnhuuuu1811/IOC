import { useMemo, useState } from 'react';
import { Building2, CalendarDays, Car, ChartColumn, Layers, MapPin, Users, Workflow } from 'lucide-react';
import clsx from 'clsx';
import { PageTabs } from '../components/DeviceTabs';
import { SearchFilter, SelectFilter } from '../components/filters';
import { PANEL } from '../components/parts';
import { ReportPreview } from '../components/ReportPreview';
import { RangeFilters, SearchForm } from '../components/SearchForm';
import { useSearchView } from '../components/useSearchView';
import { EXAM_TYPES, STAGES, TURN_STATE } from '../data/mockData';
import { REPORT_TYPES, buildReport, narrow, reportOptions } from '../data/report';
import { FORMATS, saveReport } from '../data/reportFiles';
import { logReport, useExamData } from '../data/examStore';
import { emptyView } from '../data/turns';

const TABS = [['summary', REPORT_TYPES.summary, Workflow], ['detail', REPORT_TYPES.detail, Users]];
// shown: đã bấm Xem báo cáo. Mở màn, đổi tab hoặc Làm mới thì chỉ có bộ lọc. Không chọn ngày thì tính mọi ngày.
const initialView = (db) => ({ ...emptyView(db), from: '', type: 'summary', shown: false, vehicle: '', status: '' });
const FILTERS = ['type', 'query', 'centerId', 'vehicle', 'examId', 'stage', 'areaId', 'status', 'from', 'to'];
const same = (a, b) => FILTERS.every((key) => a[key] === b[key]);

export default function ReportsScreen({ page }) {
  const db = useExamData();
  const form = useSearchView('reports', initialView(db));
  const { view, draft, edit, wrongRange } = form;
  const options = reportOptions(db, draft);
  const [filtering, setFiltering] = useState(true);
  const [trail, setTrail] = useState({ list: view.shown ? [view] : [], at: view.shown ? 0 : -1 }); // các báo cáo đã xem, để lùi và tiến
  const report = useMemo(() => (view.shown ? buildReport(db, view) : null), [db, view]);
  const run = () => {
    const next = { ...draft, shown: true };
    form.pick(next);
    if (!trail.list[trail.at] || !same(trail.list[trail.at], next)) setTrail({ list: [...trail.list.slice(0, trail.at + 1), next], at: trail.at + 1 });
  };
  const close = (values) => { form.pick({ ...values, shown: false }); setFiltering(true); };
  const travel = (by) => {
    const next = trail.list[trail.at + by];
    if (!next) return by < 0 ? 'Chưa có báo cáo nào trước đó.' : 'Đây là báo cáo mới nhất.';
    form.pick(next);
    setTrail({ ...trail, at: trail.at + by });
    return by < 0 ? 'Đã quay lại báo cáo trước đó.' : 'Đã mở báo cáo kế tiếp.';
  };
  const refresh = () => {
    if (wrongRange) return 'Từ ngày phải trước Đến ngày.';
    run();
    return `Đã cập nhật lúc ${new Date().toLocaleTimeString('vi-VN')}.`;
  };
  const pick = (key) => (value) => edit(narrow(db, draft, { [key]: value }));
  const centerName = (id) => db.centers.find((c) => c.id === id).name;
  const save = async (format, sheets) => {
    const name = await saveReport(format, report, sheets);
    logReport(`Báo cáo ${REPORT_TYPES[report.type].toLowerCase()}`, FORMATS[format], report.lines.length, report.type === 'summary' ? 'khu vực' : 'thí sinh');
    return `Đã tải ${name}.`;
  };
  // Trình duyệt không được tự đính kèm file vào thư, nên tải PDF về rồi mở thư soạn sẵn
  const mail = async (sheets) => {
    await save('pdf', sheets);
    const body = report.conditions.map(([label, value]) => `${label}: ${value}`).join('\r\n');
    window.location.href = `mailto:?subject=${encodeURIComponent(report.title)}&body=${encodeURIComponent(body)}`;
    return 'Đã tải file PDF và mở thư soạn sẵn. Đính kèm file PDF vào thư trước khi gửi.';
  };
  return (
    <>
      <PageTabs label="Loại báo cáo" tabs={TABS} value={view.type} onChange={(type) => type !== view.type && close({ type })} />
      <section className={clsx(PANEL, 'min-w-0 overflow-hidden')} aria-label={page.label}>
        <SearchForm form={{ ...form, search: run, reset: () => close({ ...initialView(db), type: view.type }) }} hidden={view.shown && !filtering} submit={['Xem báo cáo', ChartColumn]} wideFirst={view.type === 'detail'}
          moreKeys={['vehicle', 'stage', 'areaId', 'status']} moreCols="lg:grid-cols-4" more={(
            <>
              <SelectFilter label="Loại kỳ thi" labelIcon={Car} value={draft.vehicle} onChange={pick('vehicle')} options={EXAM_TYPES} />
              <SelectFilter label="Phần thi" labelIcon={Layers} value={draft.stage} onChange={pick('stage')} options={options.stages.map((s) => [s, STAGES[s].name])} />
              <SelectFilter label="Khu vực" labelIcon={MapPin} value={draft.areaId} onChange={pick('areaId')} options={options.areas.map((a) => [a.id, draft.centerId ? a.name : `${centerName(a.centerId)}, ${a.name.toLowerCase()}`])} />
              <SelectFilter label="Trạng thái" value={draft.status} onChange={pick('status')} options={Object.entries(TURN_STATE).map(([key, x]) => [key, x.label])} />
            </>
          )}>
          {view.type === 'detail' && <SearchFilter label="SBD/tên thí sinh" value={draft.query} onChange={(query) => edit({ query })} placeholder="SBD, họ tên" />}
          <SelectFilter label="Cơ sở" labelIcon={Building2} value={draft.centerId} onChange={pick('centerId')} options={db.centers.map((c) => [c.id, c.name])} />
          <SelectFilter label="Kỳ thi" labelIcon={CalendarDays} value={draft.examId} onChange={pick('examId')} options={options.exams.map((e) => [e.id, e.name])} />
          <RangeFilters form={form} />
        </SearchForm>
        {report && (
          <ReportPreview report={report} page={view.page} onPage={form.goTo} onExport={save} onMail={mail} onRefresh={refresh} onBack={() => travel(-1)} onForward={() => travel(1)}
            onClose={() => close()} filtering={filtering} onFilter={() => setFiltering(!filtering)} backLabel={page.label} />
        )}
      </section>
    </>
  );
}
