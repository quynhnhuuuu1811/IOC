import { useMemo, useState } from 'react';
import { ChartColumn } from 'lucide-react';
import clsx from 'clsx';
import { PageHeader } from '@/components/ui/PageHeader';
import { SelectFilter } from '../components/filters';
import { FOCUS, PANEL } from '../components/parts';
import { ReportPreview } from '../components/ReportPreview';
import { RangeFilters } from '../components/SearchForm';
import { useSearchView } from '../components/useSearchView';
import { EXAM_TYPES, STAGES } from '../data/mockData';
import { REPORT_STATUS, REPORT_TYPES, buildReport, narrow, reportOptions } from '../data/report';
import { FORMATS, saveReport } from '../data/reportFiles';
import { logReport, useExamData } from '../data/examStore';
import { emptyView } from '../data/turns';

// Báo cáo mặc định tính mọi ngày để thấy đủ các bước của kỳ thi
const initialView = (db) => ({ ...emptyView(db), from: '', type: 'summary', vehicle: '', status: '' });
const FILTERS = ['type', 'centerId', 'vehicle', 'examId', 'stage', 'areaId', 'status', 'from', 'to'];

export default function ReportsScreen({ page }) {
  const db = useExamData();
  const form = useSearchView('reports', initialView(db));
  const { view, draft, edit, wrongRange } = form;
  const options = reportOptions(db, draft);
  const [asked, setAsked] = useState(false); // bấm Báo cáo rồi mới hiện bản xem trước
  const [filtering, setFiltering] = useState(true);
  const [trail, setTrail] = useState({ list: [], at: -1 }); // các báo cáo đã xem, để lùi và tiến
  const report = useMemo(() => (asked ? buildReport(db, view) : null), [asked, db, view]);
  const same = (a, b) => FILTERS.every((key) => a[key] === b[key]);
  const run = () => {
    form.search();
    setAsked(true);
    if (!trail.list[trail.at] || !same(trail.list[trail.at], draft)) setTrail({ list: [...trail.list.slice(0, trail.at + 1), draft], at: trail.at + 1 });
  };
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
    const count = report.lines.filter((x) => x.kind === 'row').length;
    const name = await saveReport(format, report, sheets);
    logReport(REPORT_TYPES[report.type], FORMATS[format], count, report.type === 'summary' ? 'khu vực' : 'lượt thi');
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
      <PageHeader title={page.label} />
      <form hidden={Boolean(report) && !filtering} className={clsx(PANEL, 'mb-4')} aria-labelledby="report-title" onSubmit={(e) => { e.preventDefault(); if (!wrongRange) run(); }}>
        <h2 id="report-title" className="border-b border-line px-5 py-4 text-[16px] font-semibold text-ink lg:px-6">Báo cáo xác thực sát hạch</h2>
        <div className="p-5 lg:p-6">
          <div className="grid items-start gap-x-8 gap-y-4 md:grid-cols-2 xl:grid-cols-3">
            <SelectFilter label="Loại báo cáo" all={null} value={draft.type} onChange={pick('type')} options={Object.entries(REPORT_TYPES)} />
            <SelectFilter label="Cơ sở" value={draft.centerId} onChange={pick('centerId')} options={db.centers.map((c) => [c.id, c.name])} />
            <SelectFilter label="Loại kỳ thi" value={draft.vehicle} onChange={pick('vehicle')} options={EXAM_TYPES} />
            <SelectFilter label="Kỳ thi" value={draft.examId} onChange={pick('examId')} options={options.exams.map((e) => [e.id, e.name])} />
            <SelectFilter label="Bước quy trình" all="Tất cả các bước" value={draft.stage} onChange={pick('stage')} options={options.stages.map((s) => [s, STAGES[s].name])} />
            <SelectFilter label="Khu vực" value={draft.areaId} onChange={pick('areaId')} options={options.areas.map((a) => [a.id, draft.centerId ? a.name : `${centerName(a.centerId)}, ${a.name.toLowerCase()}`])} />
            <SelectFilter label="Trạng thái" value={draft.status} onChange={pick('status')} options={Object.entries(REPORT_STATUS)} />
            <RangeFilters form={form} />
          </div>
          <div className="mt-6 flex justify-center">
            <button type="submit" disabled={wrongRange} className={clsx(FOCUS, 'inline-flex h-10 min-w-[140px] items-center justify-center gap-2 rounded-lg border border-sky-300 bg-sky-100 px-5 text-[14px] font-medium text-sky-800 transition-colors enabled:hover:bg-sky-200 disabled:cursor-not-allowed disabled:opacity-45 dark:border-sky-800 dark:bg-sky-900/50 dark:text-sky-200 dark:enabled:hover:bg-sky-900')}><ChartColumn size={17} aria-hidden />Báo cáo</button>
          </div>
        </div>
      </form>
      {report && (
        <ReportPreview report={report} page={view.page} onPage={form.goTo} onExport={save} onMail={mail} onRefresh={refresh} onBack={() => travel(-1)} onForward={() => travel(1)}
          onClose={() => { setAsked(false); setFiltering(true); }} filtering={filtering} onFilter={() => setFiltering(!filtering)} stale={!same(draft, view)} />
      )}
    </>
  );
}
