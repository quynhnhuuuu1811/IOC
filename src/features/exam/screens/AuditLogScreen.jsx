import { useMemo, useState } from 'react';
import { Activity, ChevronDown, Clock3, Eye, FileText, Globe, Layers, List, LogIn, Monitor, Users } from 'lucide-react';
import clsx from 'clsx';
import { EmptyState } from '@/components/ui/EmptyState';
import { Dialog } from '../components/Dialog';
import { FilterChips, SearchFilter, SelectFilter } from '../components/filters';
import { PER_PAGE, Pager } from '../components/Pager';
import { PeriodBar } from '../components/PeriodBar';
import { SearchForm } from '../components/SearchForm';
import { InfoCards } from '../components/StatCards';
import { useSearchView } from '../components/useSearchView';
import { ACTION_CELL, ACTION_HEAD, ExportButton, IconButton, Info, PANEL, Pill, PressArea, Segments, TABLE, TABLE_BODY, TABLE_HEAD, TABLE_ROW } from '../components/parts';
import { notify } from '../components/Toast';
import { logExport, useExamData } from '../data/examStore';
import { periodAt, periodRange } from '../data/period';
import { LOG_GROUPS, LOG_OBJECTS, exportLogs, lengthText, logFilter, logsOf, sessionsOf, timeText } from '../data/auditLog';

const MODES = [['session', 'Theo phiên làm việc', Layers], ['log', 'Tất cả thao tác', List]];
const COLUMNS = ['STT', 'Ngày giờ', 'Người dùng', 'Địa chỉ IP', 'Nhóm thao tác', 'Hành động', 'Nội dung', 'Thao tác'];
const LIVE = [['on', 'Đang hoạt động'], ['off', 'Đã đăng xuất']];
const initialView = (db) => { const period = periodAt('day', db.date); return { period, ...periodRange(period), username: '', object: '', live: '', query: '', group: '', mode: 'session', page: 1 }; };

const LivePill = ({ session }) => <Pill tone={session.end ? 'neutral' : 'success'}>{session.end ? 'Đã đăng xuất' : 'Đang hoạt động'}</Pill>;

function Session({ session, open, onToggle, onDetail }) {
  const { account, logs } = session;
  const id = `phien-${session.id}`;
  return (
    <li>
      <PressArea aria-expanded={open} aria-controls={id} onClick={onToggle} className="flex w-full flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4 text-left transition-colors hover:bg-bg-muted focus-visible:ring-inset">
        <ChevronDown size={18} className={clsx('shrink-0 text-ink-soft transition-transform motion-reduce:transition-none', !open && '-rotate-90')} aria-hidden />
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-sky-200/80 bg-sky-50 text-sm font-bold text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/50 dark:text-ioc-accent" aria-hidden>{account.name.split(' ').at(-1)[0]}</span>
        <span className="min-w-0 flex-1 basis-[240px]">
          <span className="flex flex-wrap items-center gap-x-2.5 gap-y-1"><b className="text-sm font-bold text-ink">{account.name}</b><span className="text-[13px] text-ink-soft">{session.username}</span><LivePill session={session} /></span>
          <span className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-ink-soft">
            <span className="inline-flex items-center gap-1.5 tabular-nums"><Globe size={14} aria-hidden />{session.ip}</span>
            <span className="inline-flex items-center gap-1.5"><Monitor size={14} aria-hidden />{session.device}</span>
          </span>
        </span>
        <span className="flex flex-col gap-1.5 text-[13px] text-ink-soft">
          <span className="inline-flex items-center gap-1.5 tabular-nums"><LogIn size={14} aria-hidden />Đăng nhập {timeText(session.start)}</span>
          <span className="inline-flex items-center gap-1.5 tabular-nums"><Clock3 size={14} aria-hidden />{session.end ? `Đăng xuất ${timeText(session.end).slice(11)}, kéo dài ${lengthText(session.end - session.start)}` : 'Chưa đăng xuất'}</span>
        </span>
        <span className="w-[6.57rem] rounded-lg bg-bg-muted px-3 py-1.5 text-center text-[13px] font-medium tabular-nums text-ink">{logs.length} thao tác</span>
      </PressArea>
      {open && (
        <ol id={id} className="border-t border-line bg-bg-muted/60 py-3 pl-5 pr-5 sm:pl-[30px]">
          {logs.map((log) => (
            <li key={log.id} className="relative border-l border-line py-1.5 pl-6 before:absolute before:-left-[5px] before:top-1/2 before:h-[0.64rem] before:w-[0.64rem] before:-translate-y-1/2 before:rounded-full before:bg-brand">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-lg border border-line bg-bg-card py-1.5 pl-4 pr-2 text-[13px]">
                <span className="w-[9.71rem] whitespace-nowrap tabular-nums text-ink-soft">{log.when}</span>
                <span className="w-[12.57rem]"><Pill tone={LOG_GROUPS[log.group].tone}>{LOG_GROUPS[log.group].label}</Pill></span>
                <span className="min-w-0 flex-1 basis-[15.71rem] text-ink"><b className="font-semibold">{log.action}</b><span className="ml-2 text-ink-soft">{log.target}</span></span>
                <IconButton icon={Eye} label={`Xem chi tiết ${log.action.toLowerCase()} lúc ${log.when}`} onClick={() => onDetail(log)} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </li>
  );
}

function LogTable({ logs, first, onDetail }) {
  return (
    <div className="overflow-x-auto">
      <table className={TABLE}>
        <thead className={TABLE_HEAD}><tr>{COLUMNS.map((h) => <th key={h} scope="col" className={clsx('whitespace-nowrap', h === 'Thao tác' && ACTION_HEAD)}>{h}</th>)}</tr></thead>
        <tbody className={TABLE_BODY}>
          {logs.map((log, i) => (
            <tr key={log.id} className={TABLE_ROW}>
              <td className="tabular-nums text-slate-500 dark:text-ioc-muted">{first + i + 1}</td>
              <td className="whitespace-nowrap font-mono tabular-nums text-slate-700 dark:text-ioc-text">{log.when}</td>
              <td className="min-w-[9.29rem] font-semibold text-slate-900 dark:text-ioc-text">{log.account.name}<span className="block text-xs font-medium text-slate-500 dark:text-ioc-muted">{log.session.username}</span></td>
              <td className="font-mono tabular-nums text-slate-700 dark:text-ioc-text">{log.session.ip}</td>
              <td><Pill tone={LOG_GROUPS[log.group].tone}>{LOG_GROUPS[log.group].label}</Pill></td>
              <td className="min-w-[10.71rem] text-slate-900 dark:text-ioc-text">{log.action}</td>
              <td className="min-w-[14.29rem] text-slate-700 dark:text-ioc-muted">{log.target}</td>
              <td className={ACTION_CELL}><span className="flex gap-1.5"><IconButton icon={Eye} label={`Xem chi tiết ${log.action.toLowerCase()} lúc ${log.when}`} onClick={() => onDetail(log)} /></span></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LogDialog({ log, onClose }) {
  const { session, account } = log;
  return (
    <Dialog size="xl" icon={FileText} title={log.action} description={log.when} onClose={onClose}>
      <dl className="grid gap-x-8 gap-y-5 sm:grid-cols-2">
        <Info label="Người dùng">{account.name}</Info>
        <Info label="Tài khoản">{session.username}</Info>
        <Info label="Vai trò">{account.role}</Info>
        <Info label="Địa chỉ IP"><span className="tabular-nums">{session.ip}</span></Info>
        <Info label="Thiết bị">{session.device}</Info>
        <Info label="Mã phiên">{session.id}</Info>
        <Info label="Nhóm thao tác">{LOG_GROUPS[log.group].label}</Info>
        <Info label="Loại dữ liệu">{log.object}</Info>
        <div className="sm:col-span-2"><Info label="Nội dung">{log.target}</Info></div>
      </dl>
    </Dialog>
  );
}

export default function AuditLogScreen({ page }) {
  const db = useExamData();
  const form = useSearchView('audit', initialView(db));
  const { view, draft, edit } = form;
  const [toggled, setToggled] = useState({}); // { [mã phiên]: đang mở hay không }, chưa bấm thì chỉ phiên đầu tiên mở
  const [detail, setDetail] = useState(null);

  const all = useMemo(() => logsOf(db), [db]);
  const matched = useMemo(() => all.filter(logFilter(view)), [all, view]);
  const logs = useMemo(() => (view.group ? matched.filter((l) => l.group === view.group) : matched), [matched, view.group]);
  const sessions = useMemo(() => sessionsOf(logs), [logs]);
  const bySession = view.mode === 'session';
  const rows = bySession ? sessions : logs;
  const now = Math.min(view.page, Math.max(1, Math.ceil(rows.length / PER_PAGE)));
  const first = (now - 1) * PER_PAGE;
  const shown = rows.slice(first, first + PER_PAGE);
  const live = sessions.filter((s) => !s.end).length;
  const unique = (get) => new Set(sessions.map(get)).size;
  const isOpen = (s, i) => toggled[s.id] ?? i === 0;
  const download = () => {
    exportLogs(logs);
    logExport({ name: page.label }, logs.length, 'thao tác');
    notify(`Đã xuất ${logs.length} thao tác ra Excel.`);
  };

  return (
    <>
      <section className={clsx(PANEL, 'min-w-0 overflow-hidden')} aria-label={page.label}>
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 px-4 py-3 dark:border-ioc-border">
          <PeriodBar value={view.period} today={db.date} onChange={(period) => form.pick({ period, ...periodRange(period) })} />
          <Segments label="Cách xem" value={view.mode} options={MODES} onChange={(mode) => form.pick({ mode })} />
        </header>
        <SearchForm form={form} actions={<ExportButton empty={logs.length ? null : 'Chưa có thao tác để xuất.'} onClick={download} />}>
          <SearchFilter label="Tìm kiếm" value={draft.query} onChange={(query) => edit({ query })} placeholder="Tài khoản, IP, nội dung" />
          <SelectFilter label="Người dùng" value={draft.username} onChange={(username) => edit({ username })} options={db.accounts.map((a) => [a.username, a.name])} />
          <SelectFilter label="Loại dữ liệu" value={draft.object} onChange={(object) => edit({ object })} options={LOG_OBJECTS.map((x) => [x, x])} />
          <SelectFilter label="Phiên" value={draft.live} onChange={(value) => edit({ live: value })} options={LIVE} />
        </SearchForm>
        <InfoCards items={[
          { label: 'Phiên làm việc', Icon: Layers, tone: 'sky', value: sessions.length },
          { label: 'Đang hoạt động', Icon: Activity, tone: 'emerald', value: live, note: `${sessions.length - live} đã đăng xuất` },
          { label: 'Thao tác', Icon: List, tone: 'slate', value: logs.length },
          { label: 'Người dùng', Icon: Users, tone: 'slate', value: unique((s) => s.username), note: `${unique((s) => s.ip)} địa chỉ IP` },
        ]} />
        <FilterChips label="Nhóm thao tác" className="border-b border-slate-200 px-4 py-3 dark:border-ioc-border" value={view.group} onChange={(group) => form.pick({ group })}
          options={[['', 'Tất cả', matched.length], ...Object.entries(LOG_GROUPS).map(([key, g]) => [key, g.label, matched.filter((l) => l.group === key).length])]} />
        {!rows.length ? <EmptyState icon={FileText} title="Không có nhật ký nào" description="Mở rộng khoảng thời gian, bỏ bớt bộ lọc hoặc chọn nhóm khác." /> : (
          <>
            {bySession
              ? <ul className="divide-y divide-slate-200/80 dark:divide-ioc-border" aria-label="Phiên làm việc">{shown.map((s, i) => <Session key={s.id} session={s} open={isOpen(s, i)} onToggle={() => setToggled({ ...toggled, [s.id]: !isOpen(s, i) })} onDetail={setDetail} />)}</ul>
              : <LogTable logs={shown} first={first} onDetail={setDetail} />}
            <Pager noun={bySession ? 'phiên làm việc' : 'thao tác'} page={now} total={rows.length} onChange={form.goTo} />
          </>
        )}
      </section>
      {detail && <LogDialog log={detail} onClose={() => setDetail(null)} />}
    </>
  );
}
