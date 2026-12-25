// Phân Tích Dữ Liệu Âm Thanh (bản gốc: SpeechToTextAnalysis): thẻ số liệu, biểu đồ 7 ngày, phân bố trạng thái, tải lên audio, hoạt động gần đây.
import { useMemo, useRef, useState } from 'react';
import clsx from 'clsx';
import { BarChart3, RefreshCw, Mic, CalendarDays, Loader, CheckCircle2, AlertCircle, AudioLines, X, Eye } from 'lucide-react';
import { useApi, listOf, unwrap, useApiMutation } from '@/lib/api';
import { Field, TextInput, SelectBox, Btn, TableWrap, THead, Th, TBody, Tr, Td, EmptyRow, Pill, RowIconButton } from '../components/kit';
import { dDate, dTime } from '../components/history';
import { STT, STATUS_LABEL, STATUS_COLOR, isFailed, statusPill, fmtDuration } from './stt';
import SpeechToTextDetailModal from './SpeechToTextDetailModal';

const CARD = 'rounded-xl border border-line bg-bg-card p-4 shadow-sm';
const EXT = ['.mp3', '.wav', '.m4a', '.webm', '.ogg'];
const MB = 1024 * 1024;
const fmtMB = (b) => `${(b / MB).toFixed(1)}MB`;

function StatTile({ icon: Icon, value, label, tone }) {
  const T = { blue: 'bg-sky-500/10 text-sky-700 dark:text-sky-400 border-sky-500/20 hover:border-sky-500/30', emerald: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20', amber: 'bg-amber-500/10 text-amber-700 dark:text-amber-300 border-amber-500/20', sky: 'bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20', rose: 'bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20' }[tone];
  return (
    <div className={clsx(CARD, 'flex items-center gap-3.5 transition-all')}>
      <div className={clsx('flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border', T)}><Icon size={20} /></div>
      <div className="flex min-w-0 flex-col">
        <span className="font-mono text-xl font-bold leading-tight text-slate-900 dark:text-slate-100">{value ?? 0}</span>
        <span className="mt-0.5 truncate text-xs font-semibold text-slate-500 dark:text-slate-400">{label}</span>
      </div>
    </div>
  );
}

/** Biểu đồ vòng phân bố trạng thái (SVG như bản gốc). */
function Donut({ data }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const R = 60; const C = 2 * Math.PI * R; let acc = 0;
  const items = total ? data.filter((d) => d.value > 0) : [{ key: 'none', label: 'Chưa có dữ liệu', value: 0, color: '#cbd5e1' }];
  return (
    <div className="flex flex-1 items-center justify-center gap-8">
      <svg viewBox="0 0 160 160" className="h-40 w-40">
        <circle cx="80" cy="80" r={R} fill="none" stroke="#e2e8f0" strokeWidth="22" />
        {total > 0 && items.map((d) => { const len = (d.value / total) * C; const el = <circle key={d.key} cx="80" cy="80" r={R} fill="none" stroke={d.color} strokeWidth="22" strokeDasharray={`${len} ${C - len}`} strokeDashoffset={-acc} transform="rotate(-90 80 80)" />; acc += len; return el; })}
        <text x="80" y="80" textAnchor="middle" dominantBaseline="central" className="fill-slate-800 text-xl font-bold dark:fill-slate-100">{total}</text>
      </svg>
      <ul className="m-0 flex list-none flex-col gap-2 p-0">
        {items.map((d) => <li key={d.key} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300"><span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: d.color }} />{d.label}<strong className="ml-4 font-mono">{d.value}</strong></li>)}
      </ul>
    </div>
  );
}

export default function SpeechToTextAnalysis() {
  const an = useApi(STT.analytics);
  const hist = useApi(STT.histories, { limit: 10, offset: 0 });
  const stores = useApi('/retail-ai/stores', { limit: 500 });
  const checklists = useApi(STT.checklists);
  const barems = useApi(STT.barems);
  const upload = useApiMutation('POST', STT.histories, { invalidate: ['/stt/'] });
  const [files, setFiles] = useState([]);
  const [form, setForm] = useState({ title: '', staff_name: '', branch_name: '', checklist_id: '', barem_id: '' });
  const [msg, setMsg] = useState(null);
  const [drag, setDrag] = useState(false);
  const [detail, setDetail] = useState(null);
  const input = useRef(null);

  const a = unwrap(an.data) ?? {};
  const rows = listOf(hist.data);
  const by = a.by_status ?? {};
  const count = (s) => by[s] ?? rows.filter((r) => r.status === s).length;
  const stats = { total: a.total_audio ?? a.total ?? rows.length, today: a.today ?? rows.filter((r) => dDate(r.created_at) === dDate(new Date())).length, processing: count('processing'), completed: count('completed'), failed: rows.filter((r) => isFailed(r.status)).length || (by.failed ?? 0) };
  const days = useMemo(() => Array.from({ length: 7 }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const key = dDate(d);
    return { date: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`, count: (a.daily ?? []).find((x) => dDate(x.date) === key)?.count ?? rows.filter((r) => dDate(r.created_at) === key).length };
  }), [a.daily, rows]);
  const maxDay = Math.max(1, ...days.map((d) => d.count));
  const dist = Object.keys(STATUS_COLOR).filter((k) => !['error', 'sync_error'].includes(k)).map((k) => ({ key: k, label: STATUS_LABEL[k], value: count(k), color: STATUS_COLOR[k] }));

  const addFiles = (list) => {
    const ok = []; const errs = [];
    for (const f of list) {
      if (!EXT.some((e) => f.name.toLowerCase().endsWith(e))) errs.push(`${f.name}: File không hợp lệ`);
      else if (f.size < 0.5 * MB) errs.push(`File ${fmtMB(f.size)} quá nhỏ. Kích thước tối thiểu là 0.5MB.`);
      else if (f.size > 200 * MB) errs.push(`File ${fmtMB(f.size)} vượt quá giới hạn 200MB.`);
      else ok.push(f);
    }
    setFiles((p) => [...p, ...ok]); setMsg(errs.length ? { tone: 'error', text: errs.join(' · ') } : null);
  };
  const missing = [!form.staff_name && 'Tên nhân viên', !form.branch_name && 'Cửa hàng', !form.checklist_id && 'Checklist', !form.barem_id && 'Barem chấm điểm'].filter(Boolean);
  const submit = async () => {
    if (!files.length) return setMsg({ tone: 'error', text: 'Chưa có tệp nào để tải lên' });
    if (missing.length) return setMsg({ tone: 'error', text: `Vui lòng nhập/chọn: ${missing.join(', ')}` });
    let n = 0;
    for (const f of files) { try { await upload.mutateAsync({ ...form, title: form.title || f.name, file_name: f.name, file_size: f.size, status: 'processing', language_code: 'auto', business_domain: 'general' }); n++; } catch { /* tiếp tục tệp khác */ } }
    setFiles([]); setMsg({ tone: n === files.length ? 'success' : 'error', text: `Đã tải lên ${n}/${files.length} tệp` });
  };
  const set = (k) => (v) => setForm((f) => ({ ...f, [k]: v?.target ? v.target.value : v }));
  const storeOpts = listOf(stores.data).map((s) => ({ value: s.name, label: s.name }));

  return (
    <div className="flex w-full max-w-full flex-col gap-4">
      <div className={clsx(CARD, 'flex flex-wrap items-center justify-between gap-4')}>
        <div className="flex items-center gap-2.5"><BarChart3 size={22} className="shrink-0 text-brand" /><h2 className="m-0 text-lg font-bold text-slate-900 dark:text-slate-100">Phân Tích Dữ Liệu Âm Thanh</h2></div>
        <button type="button" title="Làm mới" onClick={() => { an.refetch(); hist.refetch(); }} className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 p-2 text-slate-600 transition-colors hover:border-brand/40 hover:text-sky-700 dark:hover:text-sky-400 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300"><RefreshCw size={15} className={an.isFetching ? 'animate-spin' : ''} /></button>
      </div>
      {an.error && <div className="flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 p-3 text-xs font-semibold text-rose-700 dark:text-rose-300"><AlertCircle size={16} className="shrink-0" /><span>{an.error.message || 'Không tải được dữ liệu phân tích hội thoại'}</span></div>}

      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-5">
        <StatTile icon={Mic} value={stats.total} label="Tổng audio" tone="blue" />
        <StatTile icon={CalendarDays} value={stats.today} label="Hôm nay" tone="emerald" />
        <StatTile icon={Loader} value={stats.processing} label="Đang xử lý" tone="amber" />
        <StatTile icon={CheckCircle2} value={stats.completed} label="Hoàn tất" tone="sky" />
        <StatTile icon={AlertCircle} value={stats.failed} label="Lỗi" tone="rose" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className={clsx(CARD, 'flex min-h-[230px] flex-col justify-between')}>
          <div className="mb-2 text-sm font-bold text-slate-900 dark:text-slate-100">Audio 7 ngày gần nhất</div>
          <div className="flex h-44 flex-1 items-end justify-between gap-2.5 px-2 pt-5">
            {days.map((d) => (
              <div key={d.date} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5">
                <span className="font-mono text-2xs font-bold text-slate-600 dark:text-slate-300">{d.count}</span>
                <div className="min-h-[6px] w-full max-w-[36px] rounded-t-md bg-brand transition-all duration-300 hover:opacity-85" style={{ height: `${Math.max((d.count / maxDay) * 100, d.count > 0 ? 10 : 4)}%` }} />
                <span className="whitespace-nowrap font-mono text-2xs font-medium text-slate-500 dark:text-slate-400">{d.date}</span>
              </div>
            ))}
          </div>
        </div>
        <div className={clsx(CARD, 'flex min-h-[230px] flex-col justify-between')}>
          <div className="mb-2 text-sm font-bold text-slate-900 dark:text-slate-100">Phân bố trạng thái</div>
          <Donut data={dist} />
        </div>
      </div>

      <div className={clsx(CARD, 'flex flex-col gap-4')}>
        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">Tải lên audio mới</div>
        <div role="button" tabIndex={0} onClick={() => input.current?.click()} onKeyDown={(e) => e.key === 'Enter' && input.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setDrag(true); }} onDragLeave={() => setDrag(false)} onDrop={(e) => { e.preventDefault(); setDrag(false); addFiles([...e.dataTransfer.files]); }}
          className={clsx('relative flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-5 text-center transition-all',
            drag ? 'border-brand bg-brand/5' : files.length ? 'border-emerald-500/40 bg-emerald-500/5' : 'border-slate-300 bg-slate-50/60 hover:border-brand/60 hover:bg-brand/5 dark:border-line dark:bg-slate-800/40')}>
          <input ref={input} type="file" multiple accept={EXT.join(',')} className="hidden" onChange={(e) => { addFiles([...e.target.files]); e.target.value = ''; }} />
          <AudioLines size={26} className="text-brand" />
          <p className="m-0 text-sm font-semibold text-slate-600 dark:text-slate-100">{files.length ? `Đã chọn ${files.length} file audio` : 'Kéo thả hoặc bấm để chọn file audio'}</p>
          {files.length > 0 && (
            <div className="flex w-full max-w-xl flex-col gap-1.5" onClick={(e) => e.stopPropagation()}>
              {files.map((f, i) => (
                <div key={`${f.name}-${i}`} className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900">
                  <span className="truncate font-medium">{f.name} · {fmtMB(f.size)}</span>
                  <button type="button" aria-label="Xóa file" onClick={() => setFiles((p) => p.filter((_, j) => j !== i))} className="text-slate-500 dark:text-slate-400 hover:text-rose-700"><X size={14} /></button>
                </div>
              ))}
              <button type="button" onClick={() => setFiles([])} className="self-end text-xs font-semibold text-rose-700 dark:text-rose-300 hover:underline">Xóa tất cả</button>
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Field label="Tiêu đề"><TextInput value={form.title} onChange={set('title')} placeholder="Nhập tiêu đề..." /></Field>
          <Field label="Tên nhân viên" required><TextInput value={form.staff_name} onChange={set('staff_name')} placeholder="Nhập tên nhân viên..." /></Field>
          <Field label="Cửa hàng" required><SelectBox value={form.branch_name} onChange={set('branch_name')} options={storeOpts} placeholder={storeOpts.length ? '-- Chọn cửa hàng --' : 'Chưa có cửa hàng'} disabled={!storeOpts.length} /></Field>
          <Field label="Checklist" required><SelectBox value={form.checklist_id} onChange={set('checklist_id')} options={listOf(checklists.data).map((c) => ({ value: c.id, label: c.name }))} placeholder="Chọn checklist" /></Field>
          <Field label="Barem chấm điểm" required><SelectBox value={form.barem_id} onChange={set('barem_id')} options={listOf(barems.data).map((b) => ({ value: b.id, label: `${b.name}${b.total_score ? ` (${b.total_score} điểm)` : ''}` }))} placeholder="Chọn barem" /></Field>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3">
          <span className={clsx('text-xs font-semibold', msg?.tone === 'error' ? 'text-rose-700 dark:text-rose-300' : 'text-emerald-700 dark:text-emerald-300')}>{msg?.text}</span>
          <div className="flex gap-2">
            <Btn size="md" onClick={submit} loading={upload.isPending} disabled={!files.length}>Tải lên{files.length ? ` (${files.length} file)` : ''}</Btn>
            <Btn size="md" variant="secondary" disabled>Xử lý</Btn>
          </div>
        </div>
      </div>

      <div className={clsx(CARD, 'flex flex-col gap-3')}>
        <div className="text-sm font-bold text-slate-900 dark:text-slate-100">Hoạt động gần đây</div>
        <TableWrap>
          <THead><Th>Tên file</Th><Th>Nhân viên</Th><Th>Trạng thái</Th><Th>Thời lượng</Th><Th>Thời gian</Th><Th align="center">Chi tiết</Th></THead>
          <TBody>
            {rows.length === 0 ? <EmptyRow colSpan={6} icon={AudioLines} title="Chưa có audio nào." /> : rows.map((r) => (
              <Tr key={r.id}>
                <Td className="max-w-[260px] truncate text-xs font-semibold">{r.title || r.file_name || r.original_filename}</Td>
                <Td className="text-xs">{r.staff_name || '—'}</Td>
                <Td><Pill tone={statusPill(r.status)}>{STATUS_LABEL[r.status] ?? r.status}</Pill></Td>
                <Td className="font-mono text-xs">{fmtDuration(r.duration_seconds ?? r.duration)}</Td>
                <Td className="font-mono text-xs">{dDate(r.created_at)} {dTime(r.created_at)}</Td>
                <Td align="center"><RowIconButton icon={Eye} title="Chi tiết" onClick={() => setDetail(r)} /></Td>
              </Tr>
            ))}
          </TBody>
        </TableWrap>
      </div>
      <SpeechToTextDetailModal item={detail} onClose={() => setDetail(null)} />
    </div>
  );
}
