import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import {
  FileText, ChevronLeft, ChevronRight, Bell, SlidersHorizontal, Sparkles, RefreshCw,
  FileSpreadsheet, Send, Save, Plus, Trash2, History, Upload, Building2, Users,
  CheckCircle2, AlertTriangle, Layers, Lock, Eye,
} from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { api, useApi } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { hrmScopeFor } from '@/lib/hrmRoles';
import { hrmMock } from '@/mocks/hrmMock';
import { Modal } from '@/components/ui/Modal';
import { Btn, FormField, inputCls, useNotice, downloadCsv, errMsg } from '@/features/ai-modules/face/ui';

function shiftIsoWeek(weekStr, delta) {
  const m = /^(\d{4})-W(\d{2})$/.exec(weekStr);
  if (!m) return '2026-W52';
  let y = Number(m[1]);
  let w = Number(m[2]) + delta;
  if (w < 1) { y -= 1; w = 52; }
  if (w > 52) { y += 1; w = 1; }
  return `${y}-W${String(w).padStart(2, '0')}`;
}

const STATUS_BADGE = {
  empty: { label: 'Chưa viết', cls: 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400' },
  draft: { label: 'Bản nháp', cls: 'border-amber-200 bg-amber-50 text-amber-700 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300' },
  submitted: { label: 'Đã gửi', cls: 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300' },
};

const CARD = 'rounded-xl border border-slate-200 bg-white p-4 shadow-xs dark:border-line dark:bg-bg-card';

export default function WeeklyReportPage() {
  const { user, hrmRole } = useAuth();
  const qc = useQueryClient();
  const [notice, notify] = useNotice();
  const [week, setWeek] = useState('2026-W52');
  const [subTab, setSubTab] = useState(null); // auto-selected per role
  const [selectedDepCode, setSelectedDepCode] = useState(null);
  const [viewMember, setViewMember] = useState(null);
  const [aiSummary, setAiSummary] = useState(null);
  const [aiLoading, setAiLoading] = useState(false);

  const [deadlineOpen, setDeadlineOpen] = useState(false);
  const [deadlineForm, setDeadlineForm] = useState({ day: 'Thứ 6', time: '17:00', remindBefore: '2 giờ' });
  const [askAiOpen, setAskAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiAnswers, setAiAnswers] = useState([]);
  const [historyOpen, setHistoryOpen] = useState(false);

  // Local editable drafts synced with server data
  const [myDraft, setMyDraft] = useState(null);
  const [deptDraft, setDeptDraft] = useState(null);
  const [saving, setSaving] = useState(false);

  const roleKey = hrmRole || 'admin';
  const q = useApi('/smart-face/weekly-reports', { week, role: roleKey });
  const fallbackData = useMemo(
    () => hrmMock('GET', '/api/v1/smart-face/weekly-reports', new URLSearchParams({ week }), {}, hrmScopeFor(roleKey)),
    [week, roleKey],
  );
  const data = q.data?.role_mode ? q.data : fallbackData;
  const roleMode = data?.role_mode; // 'admin' | 'member' | 'lead' | 'boss'

  // Đồng bộ tab mặc định hợp lệ khi đổi vai trò
  const availableTabs = useMemo(() => {
    if (!data) return [];
    const list = [];
    if (data.can_view_company) list.push(['company', 'Tổng quan công ty', Building2]);
    if (data.can_view_dept) list.push(['department', 'Báo cáo phòng ban', Users]);
    if (data.can_write_mine) list.push(['mine', 'Báo cáo của tôi', FileText]);
    return list;
  }, [data, roleMode]);

  useEffect(() => {
    if (!availableTabs.length) { setSubTab(null); return; }
    if (!subTab || !availableTabs.some(([k]) => k === subTab)) {
      setSubTab(availableTabs[0][0]);
    }
  }, [availableTabs, subTab, hrmRole]);

  useEffect(() => {
    if (!data) return;
    if (data.deadline) setDeadlineForm(data.deadline);
    if (data.my_report) setMyDraft(structuredClone(data.my_report));
    if (data.dept_report) setDeptDraft(structuredClone(data.dept_report));
    if (roleMode === 'boss' && data.departments?.length) {
      setSelectedDepCode((cur) => (data.departments.some((d) => d.code === cur) ? cur : data.departments[0].code));
    }
    setAiSummary(null);
  }, [data, roleMode]);

  const invalidate = () => qc.invalidateQueries({ predicate: (qr) => String(qr.queryKey[0]).includes('weekly-reports') });

  const bossDepts = data?.departments || [];
  const bossActiveDept = useMemo(
    () => bossDepts.find((d) => d.code === selectedDepCode) ?? bossDepts[0] ?? null,
    [bossDepts, selectedDepCode],
  );

  // Thống kê tổng quan công ty (chỉ dành cho Sếp)
  const bossStats = useMemo(() => {
    const totalDepts = bossDepts.length;
    const pushedDepts = bossDepts.filter((d) => d.status === 'submitted').length;
    const totalStaff = bossDepts.reduce((a, d) => a + (d.total_members || 0), 0);
    const submittedStaff = bossDepts.reduce((a, d) => a + (d.submitted_members || 0), 0);
    const issuesCount = bossDepts.reduce((a, d) => a + (d.issues_count || 0), 0);
    return { totalDepts, pushedDepts, totalStaff, submittedStaff, issuesCount };
  }, [bossDepts]);

  // Actions
  const saveDeadline = async () => {
    setSaving(true);
    try {
      const res = await api.put('/smart-face/weekly-reports/deadline', deadlineForm);
      if (res?.success === false) { notify(res.message, 'error'); return; }
      notify(`Đã lưu hạn nộp báo cáo tuần: ${deadlineForm.day} lúc ${deadlineForm.time}.`);
      setDeadlineOpen(false);
      invalidate();
    } catch (e) { notify(errMsg(e), 'error'); } finally { setSaving(false); }
  };

  const saveMine = async (status) => {
    if (!myDraft) return;
    setSaving(true);
    try {
      const res = await api.post('/smart-face/weekly-reports/mine', { week, ...myDraft, status });
      if (res?.success === false) { notify(res.message, 'error'); return; }
      notify(status === 'submitted' ? 'Đã gửi báo cáo cá nhân tới Trưởng phòng.' : 'Đã lưu nháp báo cáo cá nhân.');
      invalidate();
    } catch (e) { notify(errMsg(e), 'error'); } finally { setSaving(false); }
  };

  const aggregateTeam = async () => {
    setSaving(true);
    try {
      const res = await api.post('/smart-face/weekly-reports/department/aggregate', { week });
      if (res?.success === false) { notify(res.message, 'error'); return; }
      notify(`Đã tổng hợp từ ${res.aggregated_count ?? 0} thành viên đã nộp trong phòng.`);
      invalidate();
    } catch (e) { notify(errMsg(e), 'error'); } finally { setSaving(false); }
  };

  const saveDept = async (status) => {
    if (!deptDraft) return;
    setSaving(true);
    try {
      const res = await api.post('/smart-face/weekly-reports/department', { week, ...deptDraft, status });
      if (res?.success === false) { notify(res.message, 'error'); return; }
      notify(status === 'submitted' ? 'Đã gửi báo cáo phòng ban tới Giám đốc.' : 'Đã lưu nháp báo cáo phòng ban.');
      invalidate();
    } catch (e) { notify(errMsg(e), 'error'); } finally { setSaving(false); }
  };

  const generateAiSummary = () => {
    setAiLoading(true);
    setTimeout(() => {
      setAiLoading(false);
      const pushedNames = bossDepts.filter((d) => d.status === 'submitted').map((d) => d.name);
      const pendingNames = bossDepts.filter((d) => d.status !== 'submitted').map((d) => d.name);
      setAiSummary(
        `Tuần ${week}: ${bossStats.pushedDepts}/${bossStats.totalDepts} phòng ban đã gửi báo cáo`
        + (pushedNames.length ? ` (${pushedNames.join(', ')})` : '')
        + `. Tổng ${bossStats.submittedStaff}/${bossStats.totalStaff} nhân sự đã nộp báo cáo cá nhân; ghi nhận ${bossStats.issuesCount} khó khăn cần lưu ý.`
        + (pendingNames.length ? ` Phòng ban chưa gửi: ${pendingNames.join(', ')}.` : ''),
      );
      notify('Đã tạo bản tóm tắt AI.');
    }, 450);
  };

  const handleExportExcel = () => {
    if (roleMode === 'boss') {
      downloadCsv(
        `bao-cao-tuan-cong-ty-${week}.csv`,
        ['STT', 'Phòng ban', 'Trưởng phòng', 'Trạng thái báo cáo', 'Nhân sự đã nộp', 'Tổng nhân sự', 'Số khó khăn'],
        bossDepts.map((d, i) => [i + 1, d.name, d.lead_name, d.status === 'submitted' ? 'Đã gửi Giám đốc' : 'Chưa gửi', d.submitted_members, d.total_members, d.issues_count]),
      );
    } else if (roleMode === 'lead' && data?.my_dept) {
      downloadCsv(
        `bao-cao-tuan-${data.my_dept.code}-${week}.csv`,
        ['STT', 'Mã NV', 'Họ tên', 'Chức vụ', 'Trạng thái nộp'],
        (data.members || []).map((m, i) => [i + 1, m.code, m.full_name, m.position, m.status === 'submitted' ? 'Đã nộp' : 'Chưa nộp']),
      );
    }
    notify('Đã xuất báo cáo tuần ra file Excel/CSV.');
  };

  const handleExportWord = (titleText, bodyText) => {
    const content = [`BÁO CÁO TUẦN – ATIN (${week})`, titleText, '', bodyText].join('\n');
    const url = URL.createObjectURL(new Blob([content], { type: 'application/msword;charset=utf-8' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `bao-cao-tuan-${week}.doc` });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    notify('Đã xuất báo cáo tuần ra file Word.');
  };

  const handleAskAi = (e) => {
    e.preventDefault();
    if (!aiPrompt.trim()) return;
    const prompt = aiPrompt.trim();
    const reply = roleMode === 'boss'
      ? `Tuần ${week} có ${bossStats.pushedDepts}/${bossStats.totalDepts} phòng ban đã gửi báo cáo và ${bossStats.issuesCount} khó khăn được ghi nhận.`
      : `Phòng ${data?.my_dept?.name || ''} hiện có ${data?.my_dept?.submitted_members ?? 0}/${data?.my_dept?.total_members ?? 0} nhân sự đã nộp báo cáo tuần ${week}.`;
    setAiAnswers((prev) => [...prev, { q: prompt, a: reply }]);
    setAiPrompt('');
  };

  const roleLine = data
    ? `Vai trò: ${data.role_label}${data.deadline ? ` • Hạn nộp: ${data.deadline.day} ${data.deadline.time}` : ''}`
    : 'Đang tải phân quyền báo cáo tuần...';

  return (
    <div data-cy="face-weekly-report" className="flex w-full flex-col gap-4 font-sans">
      {notice}

      {/* Header card */}
      <div className={clsx(CARD, 'flex flex-col gap-3.5')}>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <FileText size={22} className="mt-0.5 shrink-0 text-[#0284c7] dark:text-sky-400" aria-hidden />
            <div>
              <h2 className="m-0 text-lg font-bold text-slate-900 dark:text-slate-100">Báo cáo tuần – ATIN</h2>
              <p className="m-0 mt-0.5 text-xs font-medium text-slate-500 dark:text-slate-400">{roleLine}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Btn iconOnly icon={ChevronLeft} title="Tuần trước" onClick={() => setWeek((w) => shiftIsoWeek(w, -1))} />
            <input type="week" value={week} onChange={(e) => e.target.value && setWeek(e.target.value)} aria-label="Chọn tuần"
              className="h-8 rounded-lg border border-slate-200 bg-slate-100/90 px-2.5 text-sm font-semibold tabular-nums text-slate-900 outline-none focus:border-[#0284c7] dark:border-line dark:bg-slate-800 dark:text-ink" />
            <Btn iconOnly icon={ChevronRight} title="Tuần sau" onClick={() => setWeek((w) => shiftIsoWeek(w, 1))} />
            {data?.can_config_deadline && <Btn icon={SlidersHorizontal} onClick={() => setDeadlineOpen(true)}>Hạn nộp</Btn>}
            {(roleMode === 'boss' || roleMode === 'lead') && (
              <Btn icon={Sparkles} onClick={() => setAskAiOpen(true)} className="[&_svg]:text-indigo-700">Hỏi AI</Btn>
            )}
            <Btn icon={RefreshCw} onClick={() => q.refetch()} loading={q.isFetching}>Làm mới</Btn>
          </div>
        </div>

        {/* Sub-tab row (hiển thị đúng quyền của từng vai trò) */}
        {availableTabs.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/70 pt-3 dark:border-slate-800">
            <div className="flex flex-wrap items-center gap-2">
              {availableTabs.map(([k, label, Icon]) => {
                const on = subTab === k;
                return (
                  <button key={k} type="button" onClick={() => setSubTab(k)}
                    className={clsx(
                      'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-all',
                      on
                        ? 'bg-[#0284c7] text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-line dark:bg-bg-card dark:text-ink-soft',
                    )}>
                    <Icon size={14} aria-hidden />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>

            {/* Chỉ Sếp mới có dropdown chuyển bộ phận; Lead bị khóa cứng đúng bộ phận mình */}
            {subTab === 'department' && roleMode === 'boss' && bossDepts.length > 0 && (
              <label className="flex items-center gap-2 text-xs font-medium text-slate-600 dark:text-ink-soft">
                <span>Phòng ban:</span>
                <select value={bossActiveDept?.code ?? ''} onChange={(e) => setSelectedDepCode(e.target.value)}
                  className="h-8 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-900 outline-none focus:border-[#0284c7] dark:border-line dark:bg-bg-card dark:text-ink">
                  {bossDepts.map((d) => (
                    <option key={d.code} value={d.code}>{d.name} ({d.submitted_members}/{d.total_members} NS)</option>
                  ))}
                </select>
              </label>
            )}

            {subTab === 'department' && roleMode === 'lead' && data?.my_dept && (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-200 bg-sky-50 px-3 py-1 text-xs font-semibold text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300">
                <Lock size={12} /> Phòng ban: {data.my_dept.name}
              </span>
            )}
          </div>
        )}
      </div>

      {/* CHẾ ĐỘ QUẢN TRỊ HỆ THỐNG (admin): chỉ cấu hình hạn nộp tuần */}
      {roleMode === 'admin' && (
        <div className={clsx(CARD, 'flex max-w-xl flex-col gap-3.5')}>
          <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">Cấu hình hạn nộp báo cáo tuần</h3>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <FormField label="Ngày hạn nộp">
              <select value={deadlineForm.day} onChange={(e) => setDeadlineForm({ ...deadlineForm, day: e.target.value })} className={inputCls}>
                {['Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'].map((d) => <option key={d} value={d}>{d}</option>)}
              </select>
            </FormField>
            <FormField label="Giờ hạn nộp">
              <input type="time" value={deadlineForm.time} onChange={(e) => setDeadlineForm({ ...deadlineForm, time: e.target.value })} className={inputCls} />
            </FormField>
            <FormField label="Nhắc trước">
              <select value={deadlineForm.remindBefore} onChange={(e) => setDeadlineForm({ ...deadlineForm, remindBefore: e.target.value })} className={inputCls}>
                {['1 giờ', '2 giờ', '4 giờ', '1 ngày'].map((x) => <option key={x} value={x}>{x}</option>)}
              </select>
            </FormField>
          </div>
          <div className="flex justify-end">
            <Btn variant="primary" size="md" icon={Save} loading={saving} onClick={saveDeadline}>Lưu cấu hình hạn nộp</Btn>
          </div>
        </div>
      )}

      {/* TAB 1 (CHỈ SẾP): TỔNG QUAN CÔNG TY */}
      {subTab === 'company' && roleMode === 'boss' && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 xl:flex-row xl:items-center">
            <div className="grid flex-1 grid-cols-2 gap-3 lg:grid-cols-4">
              <div className={CARD}>
                <span className="text-xs font-medium text-slate-500 dark:text-ink-soft">Phòng ban đã gửi</span>
                <div className="mt-1.5 text-xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {bossStats.pushedDepts} / {bossStats.totalDepts}
                </div>
              </div>
              <div className={CARD}>
                <span className="text-xs font-medium text-slate-500 dark:text-ink-soft">Nhân sự đã nộp</span>
                <div className="mt-1.5 text-xl font-bold tabular-nums text-sky-700 dark:text-sky-400">
                  {bossStats.submittedStaff} / {bossStats.totalStaff}
                </div>
              </div>
              <div className={CARD}>
                <span className="text-xs font-medium text-slate-500 dark:text-ink-soft">Tỷ lệ hoàn thành</span>
                <div className="mt-1.5 text-xl font-bold tabular-nums text-emerald-700 dark:text-emerald-400">
                  {bossStats.totalDepts ? Math.round((bossStats.pushedDepts / bossStats.totalDepts) * 100) : 0}%
                </div>
              </div>
              <div className={CARD}>
                <span className="text-xs font-medium text-slate-500 dark:text-ink-soft">Khó khăn cần lưu ý</span>
                <div className="mt-1.5 text-xl font-bold tabular-nums text-amber-700 dark:text-amber-400">
                  {bossStats.issuesCount}
                </div>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <Btn size="md" variant="soft" icon={FileText} onClick={() => handleExportWord('Tổng quan Ban lãnh đạo', aiSummary || `Đã gửi ${bossStats.pushedDepts}/${bossStats.totalDepts} phòng ban.`)}>Xuất Word</Btn>
              <Btn size="md" variant="primary" icon={FileSpreadsheet} onClick={handleExportExcel}>Xuất Excel</Btn>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-200/80 bg-indigo-50/40 px-4 py-3.5 dark:border-indigo-500/30 dark:bg-indigo-950/30 sm:flex-row sm:items-center">
            <div>
              <h3 className="m-0 flex items-center gap-1.5 text-base font-bold text-indigo-950 dark:text-indigo-100">
                <Sparkles size={15} className="text-indigo-500" />
                <span>Tóm tắt cho Giám đốc ({week})</span>
              </h3>
              <p className="m-0 mt-1 text-xs leading-relaxed text-slate-600 dark:text-indigo-200/80">
                {aiSummary || 'Tổng hợp tự động từ báo cáo các phòng ban đã gửi trong tuần.'}
              </p>
            </div>
            <Btn icon={Sparkles} loading={aiLoading} onClick={generateAiSummary} className="shrink-0">
              Tạo tóm tắt AI
            </Btn>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
            {bossDepts.map((d) => {
              const pushed = d.status === 'submitted';
              return (
                <button key={d.code} type="button" onClick={() => { setSelectedDepCode(d.code); setSubTab('department'); }}
                  className="flex cursor-pointer flex-col gap-2 rounded-xl border border-slate-200 bg-white p-4 text-left shadow-xs transition-all hover:border-sky-300 hover:shadow-sm dark:border-line dark:bg-bg-card dark:hover:border-sky-500/50">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900 dark:text-slate-100">{d.name}</div>
                      <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">Trưởng phòng: {d.lead_name}</div>
                    </div>
                    <span className={clsx('shrink-0 rounded-full border px-2.5 py-0.5 text-2xs font-semibold',
                      pushed ? STATUS_BADGE.submitted.cls : STATUS_BADGE.empty.cls)}>
                      {pushed ? 'Đã gửi Giám đốc' : 'Chưa gửi'}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-ink-soft">
                    <span>Nhân sự nộp: <strong className="tabular-nums text-slate-900 dark:text-slate-100">{d.submitted_members}/{d.total_members}</strong></span>
                    {d.issues_count > 0 && <span className="font-semibold text-amber-700 dark:text-amber-300">{d.issues_count} vướng mắc</span>}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2A (LEAD BỘ PHẬN): TIẾP NHẬN BÁO CÁO TEAM MÌNH & PUSH LÊN SẾP */}
      {subTab === 'department' && roleMode === 'lead' && data?.my_dept && deptDraft && (
        <div className="flex flex-col gap-4">
          <div className={clsx(CARD, 'flex flex-wrap items-center justify-between gap-3')}>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {data.my_dept.name} — {week}
              </span>
              <span className={clsx('rounded-full border px-2.5 py-0.5 text-xs font-semibold', (STATUS_BADGE[deptDraft.status] || STATUS_BADGE.empty).cls)}>
                {deptDraft.status === 'submitted' ? 'Đã gửi Giám đốc' : (STATUS_BADGE[deptDraft.status] || STATUS_BADGE.empty).label}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                Đã nộp cá nhân: <strong className="text-slate-900 dark:text-slate-100">{data.my_dept.submitted_members}/{data.my_dept.total_members}</strong>
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Btn icon={Layers} loading={saving} onClick={aggregateTeam}>Tổng hợp từ thành viên</Btn>
              <Btn icon={Save} loading={saving} onClick={() => saveDept('draft')}>Lưu nháp</Btn>
              <Btn variant="primary" icon={Send} loading={saving} onClick={() => saveDept('submitted')}>Gửi Giám đốc</Btn>
              <Btn variant="secondary" icon={FileText} onClick={() => handleExportWord(data.my_dept.name, deptDraft.summary)}>Xuất Word</Btn>
              <Btn variant="soft" icon={FileSpreadsheet} onClick={handleExportExcel}>Xuất Excel</Btn>
            </div>
          </div>

          <div className={clsx(CARD, 'flex flex-col gap-3')}>
            <div className="flex items-center justify-between">
              <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">
                Tiến độ nộp báo cáo cá nhân — {data.my_dept.name} ({data.my_dept.submitted_members}/{data.my_dept.total_members})
              </h3>
              <span className="text-xs text-slate-500 dark:text-slate-400">Bấm vào thành viên đã nộp để xem chi tiết</span>
            </div>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 lg:grid-cols-3">
              {(data.members || []).map((m) => {
                const sub = m.status === 'submitted';
                return (
                  <div key={m.code}
                    className={clsx('flex items-center justify-between gap-2 rounded-xl border bg-white px-3.5 py-2.5 dark:bg-slate-900/40',
                      sub ? 'border-emerald-200/90 dark:border-emerald-500/30' : 'border-slate-200/80 dark:border-slate-800')}>
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">{m.full_name}</div>
                      <div className="font-mono text-2xs text-slate-500 dark:text-slate-400">{m.code} · {m.position}</div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <span className={clsx('rounded-full border px-2.5 py-0.5 text-2xs font-semibold',
                        sub ? STATUS_BADGE.submitted.cls : STATUS_BADGE.empty.cls)}>
                        {sub ? 'Đã nộp' : 'Chưa viết'}
                      </span>
                      {sub ? (
                        <button type="button" title={`Xem báo cáo của ${m.full_name}`} onClick={() => setViewMember(m)}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-sky-700 hover:bg-sky-100 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-300">
                          <Eye size={13} />
                        </button>
                      ) : (
                        <button type="button" title={`Nhắc ${m.full_name} nộp báo cáo`}
                          onClick={() => notify(`Đã gửi nhắc nhở nộp báo cáo tuần cho ${m.full_name}.`)}
                          className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg border border-amber-200 bg-amber-50/70 text-amber-700 hover:bg-amber-100 dark:border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-400">
                          <Bell size={13} />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className={clsx(CARD, 'flex flex-col gap-2.5')}>
            <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">
              I. Công việc tổng hợp theo người phụ trách ({data.my_dept.submitted_members} nhân sự) — sửa trực tiếp
            </h3>
            <textarea rows={4} value={deptDraft.summary || ''} onChange={(e) => setDeptDraft((r) => ({ ...r, summary: e.target.value }))}
              placeholder='Bấm "Tổng hợp từ thành viên" hoặc nhập tổng hợp công việc của phòng...'
              className="w-full rounded-lg border border-slate-200 bg-slate-50/60 p-2.5 text-sm outline-none focus:border-[#0284c7] focus:bg-white dark:border-line dark:bg-bg-muted dark:text-ink" />
          </div>

          <div className={clsx(CARD, 'flex flex-col gap-2.5')}>
            <div className="flex items-center justify-between">
              <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">II. Khó khăn – Vướng mắc ({deptDraft.issues?.length || 0})</h3>
              <Btn icon={Plus} onClick={() => setDeptDraft((r) => ({ ...r, issues: [...(r.issues || []), { id: Date.now(), text: '' }] }))}>Thêm khó khăn</Btn>
            </div>
            {(deptDraft.issues || []).map((it, idx) => (
              <div key={it.id} className="flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0 text-amber-500" />
                <input value={it.text} onChange={(e) => setDeptDraft((r) => ({ ...r, issues: r.issues.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)) }))}
                  placeholder="Mô tả khó khăn, vướng mắc của phòng..." className={inputCls} />
                <Btn iconOnly icon={Trash2} variant="dangerSoft" onClick={() => setDeptDraft((r) => ({ ...r, issues: r.issues.filter((_, i) => i !== idx) }))} />
              </div>
            ))}
          </div>

          <div className={clsx(CARD, 'flex flex-col gap-2.5')}>
            <div className="flex items-center justify-between">
              <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">III. Kế hoạch tuần tới ({deptDraft.nextPlans?.length || 0})</h3>
              <Btn icon={Plus} onClick={() => setDeptDraft((r) => ({ ...r, nextPlans: [...(r.nextPlans || []), { id: Date.now(), text: '' }] }))}>Thêm kế hoạch</Btn>
            </div>
            {(deptDraft.nextPlans || []).map((p, idx) => (
              <div key={p.id} className="flex items-center gap-2">
                <CheckCircle2 size={15} className="shrink-0 text-[#0284c7]" />
                <input value={p.text} onChange={(e) => setDeptDraft((r) => ({ ...r, nextPlans: r.nextPlans.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)) }))}
                  placeholder="Hạng mục kế hoạch tuần tới..." className={inputCls} />
                <Btn iconOnly icon={Trash2} variant="dangerSoft" onClick={() => setDeptDraft((r) => ({ ...r, nextPlans: r.nextPlans.filter((_, i) => i !== idx) }))} />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className={clsx(CARD, 'flex flex-col gap-2.5')}>
              <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">IV. Đề xuất – Kiến nghị của phòng</h3>
              <textarea rows={3} value={deptDraft.proposals || ''} onChange={(e) => setDeptDraft((r) => ({ ...r, proposals: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-sm outline-none focus:border-[#0284c7] focus:bg-white dark:border-line dark:bg-bg-muted dark:text-ink" />
            </div>
            <div className={clsx(CARD, 'flex flex-col gap-2.5')}>
              <div className="flex items-center justify-between">
                <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">V. Đánh giá chung của Trưởng phòng</h3>
                <Btn icon={Sparkles} onClick={() => { setDeptDraft((r) => ({ ...r, evaluation: `Phòng ${data.my_dept.name} hoàn thành tốt các đầu việc trọng tâm tuần ${week}.` })); notify('Đã tạo bản nháp đánh giá AI.'); }}>Nháp đánh giá AI</Btn>
              </div>
              <textarea rows={3} value={deptDraft.evaluation || ''} onChange={(e) => setDeptDraft((r) => ({ ...r, evaluation: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-sm outline-none focus:border-[#0284c7] focus:bg-white dark:border-line dark:bg-bg-muted dark:text-ink" />
            </div>
          </div>
        </div>
      )}

      {/* TAB 2B (SẾP / GIÁM ĐỐC): XEM BÁO CÁO BỘ PHẬN ĐÃ ĐƯỢC LEAD PUSH LÊN */}
      {subTab === 'department' && roleMode === 'boss' && bossActiveDept && (
        <div className="flex flex-col gap-4">
          <div className={clsx(CARD, 'flex flex-wrap items-center justify-between gap-3')}>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {bossActiveDept.name} — {week}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">Trưởng phòng: <strong>{bossActiveDept.lead_name}</strong></span>
              <span className={clsx('rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                bossActiveDept.status === 'submitted' ? STATUS_BADGE.submitted.cls : STATUS_BADGE.empty.cls)}>
                {bossActiveDept.status === 'submitted' ? 'Đã gửi Giám đốc' : 'Chưa gửi báo cáo'}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">Nhân sự nộp: <strong>{bossActiveDept.submitted_members}/{bossActiveDept.total_members}</strong></span>
            </div>
            {bossActiveDept.report && (
              <div className="flex items-center gap-2">
                <Btn variant="soft" icon={FileText} onClick={() => handleExportWord(bossActiveDept.name, bossActiveDept.report.summary)}>Xuất Word</Btn>
                <Btn variant="primary" icon={FileSpreadsheet} onClick={handleExportExcel}>Xuất Excel</Btn>
              </div>
            )}
          </div>

          {!bossActiveDept.report ? (
            <div className={clsx(CARD, 'flex flex-col items-center justify-center gap-3 py-12 text-center')}>
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-600 dark:text-slate-300 dark:bg-slate-800">
                <Lock size={20} />
              </div>
              <div className="text-sm font-bold text-slate-900 dark:text-slate-100">
                Phòng {bossActiveDept.name} chưa gửi báo cáo tuần {week}
              </div>
              <p className="m-0 max-w-md text-xs text-slate-500 dark:text-slate-400">
                Báo cáo tổng hợp sẽ hiển thị tại đây sau khi Trưởng phòng {bossActiveDept.lead_name} hoàn tất và gửi báo cáo.
              </p>
              <Btn icon={Bell} onClick={() => notify(`Đã gửi nhắc nhở tới Trưởng phòng ${bossActiveDept.lead_name} (${bossActiveDept.name}).`)}>
                Gửi nhắc nhở
              </Btn>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              <div className={CARD}>
                <h3 className="m-0 mb-2 text-base font-bold text-slate-900 dark:text-slate-100">I. Tổng hợp công việc trọng tâm</h3>
                <p className="m-0 whitespace-pre-line text-sm leading-relaxed text-slate-600 dark:text-slate-100">{bossActiveDept.report.summary || '—'}</p>
              </div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className={CARD}>
                  <h3 className="m-0 mb-2 text-base font-bold text-slate-900 dark:text-slate-100">II. Khó khăn – Vướng mắc ({bossActiveDept.report.issues?.length || 0})</h3>
                  {bossActiveDept.report.issues?.length ? (
                    <ul className="m-0 list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-slate-100">
                      {bossActiveDept.report.issues.map((x, i) => <li key={i}>{x.text}</li>)}
                    </ul>
                  ) : <p className="m-0 text-xs text-slate-500 dark:text-slate-400">Không có khó khăn vướng mắc.</p>}
                </div>
                <div className={CARD}>
                  <h3 className="m-0 mb-2 text-base font-bold text-slate-900 dark:text-slate-100">III. Kế hoạch tuần tới ({bossActiveDept.report.nextPlans?.length || 0})</h3>
                  {bossActiveDept.report.nextPlans?.length ? (
                    <ul className="m-0 list-disc space-y-1.5 pl-5 text-sm text-slate-600 dark:text-slate-100">
                      {bossActiveDept.report.nextPlans.map((x, i) => <li key={i}>{x.text}</li>)}
                    </ul>
                  ) : <p className="m-0 text-xs text-slate-500 dark:text-slate-400">Chưa có kế hoạch tuần tới.</p>}
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <div className={CARD}>
                  <h3 className="m-0 mb-2 text-base font-bold text-slate-900 dark:text-slate-100">IV. Đề xuất – Kiến nghị</h3>
                  <p className="m-0 text-sm text-slate-600 dark:text-slate-100">{bossActiveDept.report.proposals || 'Không có.'}</p>
                </div>
                <div className={CARD}>
                  <h3 className="m-0 mb-2 text-base font-bold text-slate-900 dark:text-slate-100">V. Đánh giá chung của Trưởng phòng</h3>
                  <p className="m-0 text-sm text-slate-600 dark:text-slate-100">{bossActiveDept.report.evaluation || '—'}</p>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* TAB 3 (THÀNH VIÊN / LEAD / SẾP): BÁO CÁO CỦA TÔI */}
      {subTab === 'mine' && myDraft && (
        <div className="flex flex-col gap-4">
          <div className={clsx(CARD, 'flex flex-wrap items-center justify-between gap-3')}>
            <div className="flex flex-wrap items-center gap-2.5">
              <span className={clsx('rounded-full border px-2.5 py-0.5 text-xs font-semibold', (STATUS_BADGE[myDraft.status] || STATUS_BADGE.empty).cls)}>
                {myDraft.status === 'submitted' ? 'Đã gửi Trưởng phòng' : (STATUS_BADGE[myDraft.status] || STATUS_BADGE.empty).label}
              </span>
              <span className="text-sm font-bold text-slate-900 dark:text-slate-100">
                {user?.display_name || user?.full_name || myDraft.full_name} ({myDraft.user_code})
              </span>
              {roleMode === 'member' && data?.lead_name && (
                <span className="text-xs text-slate-500 dark:text-slate-400">· Người tiếp nhận: <strong>{data.lead_name}</strong> ({data.my_dept?.name})</span>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Btn icon={Upload} onClick={() => notify('Đã sẵn sàng nhập nội dung từ file Word / AI.')}>Nhập từ Word / AI</Btn>
              <Btn variant="secondary" icon={FileText} onClick={() => handleExportWord(myDraft.full_name, (myDraft.tasks || []).map((t) => `- ${t.title}`).join('\n'))}>Xuất Word</Btn>
              <Btn icon={History} onClick={() => setHistoryOpen(true)}>Lịch sử ({myDraft.history?.length || 0})</Btn>
              <Btn icon={Save} loading={saving} onClick={() => saveMine('draft')}>Lưu nháp</Btn>
              <Btn variant="primary" icon={Send} loading={saving} onClick={() => saveMine('submitted')}>
                {roleMode === 'member' ? 'Gửi Trưởng phòng' : 'Gửi báo cáo'}
              </Btn>
            </div>
          </div>

          <div className={clsx(CARD, 'flex flex-col gap-2.5')}>
            <div className="flex items-center justify-between">
              <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">I. Tổng quan công việc trong tuần ({myDraft.tasks?.length || 0})</h3>
              <Btn icon={Plus} onClick={() => setMyDraft((r) => ({ ...r, tasks: [...(r.tasks || []), { id: Date.now(), title: '', done: false }] }))}>Thêm công việc</Btn>
            </div>
            {!(myDraft.tasks?.length) ? (
              <p className="m-0 py-5 text-center text-xs text-slate-500 dark:text-slate-400">Chưa có công việc nào. Bấm "Thêm công việc" hoặc "Nhập từ Word" để bắt đầu.</p>
            ) : myDraft.tasks.map((t, idx) => (
              <div key={t.id} className="flex items-center gap-2">
                <input type="checkbox" checked={!!t.done} onChange={(e) => setMyDraft((r) => ({ ...r, tasks: r.tasks.map((x, i) => (i === idx ? { ...x, done: e.target.checked } : x)) }))} className="h-4 w-4 accent-emerald-600" />
                <input value={t.title} onChange={(e) => setMyDraft((r) => ({ ...r, tasks: r.tasks.map((x, i) => (i === idx ? { ...x, title: e.target.value } : x)) }))}
                  placeholder={`Công việc #${idx + 1}...`} className={inputCls} />
                <Btn iconOnly icon={Trash2} variant="dangerSoft" onClick={() => setMyDraft((r) => ({ ...r, tasks: r.tasks.filter((_, i) => i !== idx) }))} />
              </div>
            ))}
          </div>

          <div className={clsx(CARD, 'flex flex-col gap-2.5')}>
            <div className="flex items-center justify-between">
              <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">II. Khó khăn – Vướng mắc ({myDraft.issues?.length || 0})</h3>
              <Btn icon={Plus} onClick={() => setMyDraft((r) => ({ ...r, issues: [...(r.issues || []), { id: Date.now(), text: '' }] }))}>Thêm khó khăn</Btn>
            </div>
            {(myDraft.issues || []).map((it, idx) => (
              <div key={it.id} className="flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0 text-amber-500" />
                <input value={it.text} onChange={(e) => setMyDraft((r) => ({ ...r, issues: r.issues.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)) }))}
                  placeholder="Mô tả khó khăn, vướng mắc..." className={inputCls} />
                <Btn iconOnly icon={Trash2} variant="dangerSoft" onClick={() => setMyDraft((r) => ({ ...r, issues: r.issues.filter((_, i) => i !== idx) }))} />
              </div>
            ))}
          </div>

          <div className={clsx(CARD, 'flex flex-col gap-2.5')}>
            <div className="flex items-center justify-between">
              <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">III. Kế hoạch tuần tới ({myDraft.nextPlans?.length || 0})</h3>
              <Btn icon={Plus} onClick={() => setMyDraft((r) => ({ ...r, nextPlans: [...(r.nextPlans || []), { id: Date.now(), text: '' }] }))}>Thêm kế hoạch</Btn>
            </div>
            {(myDraft.nextPlans || []).map((p, idx) => (
              <div key={p.id} className="flex items-center gap-2">
                <CheckCircle2 size={15} className="shrink-0 text-[#0284c7]" />
                <input value={p.text} onChange={(e) => setMyDraft((r) => ({ ...r, nextPlans: r.nextPlans.map((x, i) => (i === idx ? { ...x, text: e.target.value } : x)) }))}
                  placeholder="Hạng mục dự kiến tuần tới..." className={inputCls} />
                <Btn iconOnly icon={Trash2} variant="dangerSoft" onClick={() => setMyDraft((r) => ({ ...r, nextPlans: r.nextPlans.filter((_, i) => i !== idx) }))} />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div className={clsx(CARD, 'flex flex-col gap-2.5')}>
              <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">IV. Đề xuất – Kiến nghị</h3>
              <textarea rows={3} value={myDraft.proposals || ''} onChange={(e) => setMyDraft((r) => ({ ...r, proposals: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-sm outline-none focus:border-[#0284c7] focus:bg-white dark:border-line dark:bg-bg-muted dark:text-ink" />
            </div>
            <div className={clsx(CARD, 'flex flex-col gap-2.5')}>
              <h3 className="m-0 text-base font-bold text-slate-900 dark:text-slate-100">V. Đánh giá chung</h3>
              <textarea rows={3} value={myDraft.evaluation || ''} onChange={(e) => setMyDraft((r) => ({ ...r, evaluation: e.target.value }))}
                className="w-full rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 text-sm outline-none focus:border-[#0284c7] focus:bg-white dark:border-line dark:bg-bg-muted dark:text-ink" />
            </div>
          </div>
        </div>
      )}

      {/* Modal Lead xem chi tiết báo cáo thành viên trong team mình */}
      <Modal open={!!viewMember} onClose={() => setViewMember(null)} title={`Báo cáo tuần ${week} — ${viewMember?.full_name || ''}`} size="md"
        footer={<Btn size="md" onClick={() => setViewMember(null)}>Đóng</Btn>}>
        {viewMember?.report && (
          <div className="flex flex-col gap-3 text-sm">
            <div className="text-xs text-slate-500 dark:text-slate-400">{viewMember.code} · {viewMember.position}</div>
            <div>
              <div className="mb-1 text-xs font-bold uppercase text-slate-500 dark:text-slate-400">I. Công việc trong tuần</div>
              <ul className="m-0 list-disc space-y-1 pl-5">
                {(viewMember.report.tasks || []).map((t, i) => (
                  <li key={i} className={t.done ? 'text-slate-900 dark:text-slate-100' : 'text-amber-700 dark:text-amber-300'}>
                    {t.done ? '✓ ' : '• '}{t.title}
                  </li>
                ))}
              </ul>
            </div>
            {viewMember.report.issues?.length > 0 && (
              <div>
                <div className="mb-1 text-xs font-bold uppercase text-slate-500 dark:text-slate-400">II. Khó khăn – Vướng mắc</div>
                <ul className="m-0 list-disc space-y-1 pl-5">
                  {viewMember.report.issues.map((x, i) => <li key={i}>{x.text}</li>)}
                </ul>
              </div>
            )}
            {viewMember.report.nextPlans?.length > 0 && (
              <div>
                <div className="mb-1 text-xs font-bold uppercase text-slate-500 dark:text-slate-400">III. Kế hoạch tuần tới</div>
                <ul className="m-0 list-disc space-y-1 pl-5">
                  {viewMember.report.nextPlans.map((x, i) => <li key={i}>{x.text}</li>)}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Modal Hạn nộp */}
      <Modal open={deadlineOpen} onClose={() => setDeadlineOpen(false)} title="Cấu hình hạn nộp báo cáo tuần" size="sm"
        footer={<><Btn size="md" onClick={() => setDeadlineOpen(false)}>Hủy</Btn><Btn size="md" variant="primary" loading={saving} onClick={saveDeadline}>Lưu</Btn></>}>
        <div className="flex flex-col gap-3">
          <FormField label="Ngày hạn nộp hàng tuần">
            <select value={deadlineForm.day} onChange={(e) => setDeadlineForm({ ...deadlineForm, day: e.target.value })} className={inputCls}>
              {['Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'].map((d) => <option key={d} value={d}>{d}</option>)}
            </select>
          </FormField>
          <FormField label="Giờ hạn nộp">
            <input type="time" value={deadlineForm.time} onChange={(e) => setDeadlineForm({ ...deadlineForm, time: e.target.value })} className={inputCls} />
          </FormField>
          <FormField label="Nhắc nhở trước hạn">
            <select value={deadlineForm.remindBefore} onChange={(e) => setDeadlineForm({ ...deadlineForm, remindBefore: e.target.value })} className={inputCls}>
              {['1 giờ', '2 giờ', '4 giờ', '1 ngày'].map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </FormField>
        </div>
      </Modal>

      {/* Modal Hỏi AI */}
      <Modal open={askAiOpen} onClose={() => setAskAiOpen(false)} title={`Hỏi AI về Báo cáo tuần (${week})`} size="md"
        footer={<Btn size="md" onClick={() => setAskAiOpen(false)}>Đóng</Btn>}>
        <div className="flex flex-col gap-3">
          <div className="max-h-[260px] space-y-2.5 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/60 p-3 dark:border-slate-800 dark:bg-slate-900/50">
            {aiAnswers.length === 0 ? (
              <p className="m-0 text-xs text-slate-500 dark:text-slate-400">Đặt câu hỏi về tiến độ nộp báo cáo hoặc khó khăn, vướng mắc trong tuần...</p>
            ) : aiAnswers.map((x, i) => (
              <div key={i} className="space-y-1 text-xs">
                <div className="font-bold text-slate-900 dark:text-slate-100">Bạn: {x.q}</div>
                <div className="rounded-lg bg-indigo-50/80 p-2 text-indigo-950 dark:bg-indigo-950/50 dark:text-indigo-200">{x.a}</div>
              </div>
            ))}
          </div>
          <form onSubmit={handleAskAi} className="flex gap-2">
            <input value={aiPrompt} onChange={(e) => setAiPrompt(e.target.value)} placeholder="VD: Tiến độ nộp báo cáo tuần này thế nào?" className={inputCls} />
            <Btn type="submit" size="md" variant="primary" icon={Sparkles}>Gửi</Btn>
          </form>
        </div>
      </Modal>

      {/* Modal Lịch sử */}
      <Modal open={historyOpen} onClose={() => setHistoryOpen(false)} title="Lịch sử chỉnh sửa báo cáo" size="sm"
        footer={<Btn size="md" onClick={() => setHistoryOpen(false)}>Đóng</Btn>}>
        {!(myDraft?.history?.length) ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">Chưa có lịch sử lưu/gửi nào trong tuần {week}.</p>
        ) : (
          <ul className="m-0 list-none space-y-2 p-0 text-xs">
            {myDraft.history.map((h, i) => (
              <li key={i} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2 dark:border-slate-800">
                <span className="font-semibold">{h.action}</span>
                <span className="font-mono text-slate-500 dark:text-slate-400">{h.at}</span>
              </li>
            ))}
          </ul>
        )}
      </Modal>
    </div>
  );
}
