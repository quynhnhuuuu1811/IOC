import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Search, RefreshCw, Plus, FileText, FileSpreadsheet, CheckCircle2, Download, Trash2, Sparkles, Copy, Check, Upload } from 'lucide-react';
import { useApi, useApiMutation, listOf } from '@/lib/api';
import { Dialog } from './components/Dialog';
import { BTN } from './sopShared';

const GROUPS = [
  { id: 'ALL', label: 'Tất cả nhóm sự cố' }, { id: 'PCCC', label: 'PCCC & Cháy nổ' }, { id: 'SECURITY', label: 'An ninh trật tự' },
  { id: 'TRAFFIC', label: 'Giao thông & Barrier' }, { id: 'ENVIRONMENT', label: 'Môi trường & Xả thải' }, { id: 'TECHNICAL', label: 'Hạ tầng kỹ thuật' }, { id: 'GENERAL', label: 'Quy trình chung' },
];
const FSEL = 'rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-xs font-medium text-slate-600 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100';
const TH = 'px-4 py-3';
const EMPTY = { name: '', code: '', template_type: 'word', output_format: 'both', incident_group: 'SECURITY', description: '', file: null };

function FormatBadge({ t }) {
  if (t.template_type !== 'word') {
    return <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-2xs font-bold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"><FileSpreadsheet size={13} className="text-emerald-600" /><span>Excel</span></span>;
  }
  if (t.output_format === 'pdf') return <span className="inline-flex items-center gap-1.5 rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-2xs font-bold text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300"><FileText size={13} />Chỉ PDF</span>;
  return (
    <span className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-2xs font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-950/50 dark:text-blue-300">
      <FileText size={13} className="text-blue-600 dark:text-blue-400" /><span>{t.output_format === 'word' ? 'Chỉ Word' : 'Word'}</span>
      {t.output_format !== 'word' && <span className="rounded border border-rose-300 bg-rose-100 px-1 py-0.5 text-2xs font-bold text-rose-700 dark:border-rose-700 dark:bg-rose-950/80 dark:text-rose-300">+ PDF</span>}
    </span>
  );
}

export default function TemplatesTab({ org, toast }) {
  const [q, setQ] = useState('');
  const [fmt, setFmt] = useState('ALL');
  const [group, setGroup] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [copied, setCopied] = useState('');
  const [form, setForm] = useState(null);
  const list = useApi('/sop/report-templates', { organization_id: org });
  const tags = listOf(useApi('/sop/report-templates/tags').data?.tags ?? []);
  const create = useApiMutation('POST', '/sop/report-templates', { invalidate: ['/sop/report-templates'] });
  const remove = useApiMutation('DELETE', (v) => `/sop/report-templates/${v.id}`, { invalidate: ['/sop/report-templates'] });

  const rows = useMemo(() => listOf(list.data).filter((t) => {
    const s = q.trim().toLowerCase();
    return (!s || `${t.code} ${t.name}`.toLowerCase().includes(s)) && (fmt === 'ALL' || t.template_type === fmt)
      && (group === 'ALL' || t.incident_group === group) && (status === 'ALL' || t.status === status);
  }), [list.data, q, fmt, group, status]);

  const copy = (tag) => { navigator.clipboard?.writeText(tag).catch(() => {}); setCopied(tag); setTimeout(() => setCopied(''), 1500); };
  const download = (t) => {
    const url = URL.createObjectURL(new Blob([`Mẫu ${t.name}\nThẻ biến: ${(t.available_tags || []).join(', ')}`], { type: 'text/plain' }));
    const a = document.createElement('a'); a.href = url; a.download = `${t.file_name || t.code}.txt`; a.click(); URL.revokeObjectURL(url);
    toast('Bản mirror không có tệp mẫu thật — đã tải tệp mô tả thay thế', 'info');
  };
  const submit = async (e) => {
    e.preventDefault();
    const { file, ...body } = form;
    await create.mutateAsync({ ...body, organization_id: org, status: 'active', is_default: false, file_name: file?.name ?? '', file_size: file?.size ?? 0, available_tags: tags.map((t) => t.tag) });
    toast(`Đã tải lên mẫu ${body.name}`); setForm(null);
  };
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.type === 'file' ? e.target.files?.[0] : e.target.value }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-60">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Tìm mẫu biểu" placeholder="Tìm theo mã hoặc tên mẫu biểu..." className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-9 pr-3 text-xs text-slate-900 focus:border-sky-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100" />
          </div>
          <select value={fmt} onChange={(e) => setFmt(e.target.value)} aria-label="Định dạng" className={FSEL}><option value="ALL">Tất cả định dạng</option><option value="word">Word (.docx)</option><option value="excel">Excel (.xlsx)</option></select>
          <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Nhóm sự cố" className={FSEL}>{GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}</select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Trạng thái" className={FSEL}><option value="ALL">Tất cả trạng thái</option><option value="active">Đang hoạt động</option><option value="inactive">Tạm dừng</option></select>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => list.refetch()} className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
            <RefreshCw size={13} className={list.isFetching ? 'animate-spin' : ''} /><span className="hidden sm:inline">Làm mới</span>
          </button>
          <button type="button" onClick={() => setForm(EMPTY)} className="flex items-center gap-1.5 rounded-lg bg-sky-600 px-3.5 py-1.5 text-xs font-bold text-white shadow-sm transition-all hover:brightness-110 dark:bg-sky-400 dark:text-slate-900">
            <Plus size={14} /><span>Tải lên mẫu mới</span>
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 p-3.5 dark:border-slate-800">
          <div className="flex items-center gap-2"><FileText size={16} className="text-sky-500" /><h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">Danh sách mẫu biểu báo cáo quy trình SOP</h3></div>
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Tổng cộng: <strong className="text-slate-900 dark:text-slate-100">{rows.length}</strong> mẫu</span>
        </div>
        {list.isLoading ? <div className="p-12 text-center text-xs text-slate-500 dark:text-slate-400"><RefreshCw size={24} className="mx-auto mb-2 animate-spin text-sky-500" />Đang tải danh mục mẫu biểu...</div>
          : rows.length === 0 ? <div className="p-12 text-center text-xs text-slate-500 dark:text-slate-400"><FileText size={32} className="mx-auto mb-2 opacity-30" />Không tìm thấy mẫu báo cáo nào phù hợp với bộ lọc.</div> : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead><tr className="border-b border-slate-200 bg-slate-50 font-bold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-slate-900/60 dark:text-slate-100">
                  <th className={clsx(TH, 'w-28')}>Định dạng</th><th className={TH}>Mã &amp; Tên Mẫu Biểu</th><th className={TH}>Nhóm Sự Cố</th><th className={TH}>Tệp đính kèm</th><th className={TH}>Trạng thái</th><th className={clsx(TH, 'text-right')}>Thao tác</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100 font-medium text-slate-600 dark:divide-slate-800/60 dark:text-slate-100">
                  {rows.map((t) => (
                    <tr key={t.id} className="transition-colors hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="px-4 py-3.5"><FormatBadge t={t} /></td>
                      <td className="px-4 py-3.5">
                        <div className="flex items-center gap-2"><strong className="text-sm font-bold text-slate-900 dark:text-slate-100">{t.name}</strong>
                          {t.is_default && <span className="rounded border border-amber-200 bg-amber-50 px-1.5 py-0.5 text-2xs font-bold text-amber-700 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-400">Mặc định</span>}</div>
                        <div className="mt-0.5 font-mono text-2xs text-slate-500 dark:text-slate-400">Mã: <span className="font-bold text-sky-700 dark:text-sky-400">{t.code}</span>{t.description && <span className="ml-2 text-slate-500 dark:text-slate-400">· {t.description}</span>}</div>
                      </td>
                      <td className="px-4 py-3.5"><span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2 py-0.5 text-2xs font-bold uppercase text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">{t.incident_group}</span></td>
                      <td className="px-4 py-3.5"><div title={t.file_name} className="max-w-[200px] truncate font-mono text-xs text-slate-900 dark:text-slate-100">{t.file_name || '—'}</div><span className="text-2xs text-slate-500 dark:text-slate-400">{((t.file_size || 0) / 1024).toFixed(1)} KB</span></td>
                      <td className="px-4 py-3.5">{t.status === 'active'
                        ? <span className="inline-flex items-center gap-1 text-2xs font-bold text-emerald-700 dark:text-emerald-400"><CheckCircle2 size={12} />Đang dùng</span>
                        : <span className="text-2xs font-bold text-slate-500 dark:text-slate-400">Tạm dừng</span>}</td>
                      <td className="px-4 py-3.5 text-right"><div className="flex items-center justify-end gap-1.5">
                        {t.template_type === 'word' && <button type="button" onClick={() => download(t)} title="Tải tệp mẫu" aria-label="Tải tệp mẫu" className="rounded-lg p-1.5 text-slate-600 transition-colors hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"><Download size={14} /></button>}
                        {!t.is_default && <button type="button" onClick={() => remove.mutate({ id: t.id })} title="Xóa mẫu" aria-label="Xóa mẫu" className="rounded-lg p-1.5 text-rose-700 dark:text-rose-300 transition-colors hover:bg-rose-50 dark:hover:bg-rose-950/50"><Trash2 size={14} /></button>}
                      </div></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </div>

      <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2"><Sparkles size={16} className="text-amber-500" /><h4 className="text-xs font-bold uppercase tracking-wider text-slate-900 dark:text-slate-100">Từ điển thẻ biến tự động điền báo cáo (Placeholders Tags)</h4></div>
          <span className="text-2xs text-slate-500 dark:text-slate-400">Nhấp vào thẻ biến để sao chép nhanh và dán vào file Word / Excel</span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 pt-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {tags.map((t) => (
            <button type="button" key={t.tag} onClick={() => copy(t.tag)} title={`Ví dụ: ${t.example}`} className="group flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 p-2 text-left transition-all hover:border-sky-400 dark:border-slate-700 dark:bg-slate-800">
              <div className="min-w-0 pr-2"><div className="truncate font-mono text-xs font-bold text-sky-700 dark:text-sky-400">{t.tag}</div><div className="mt-0.5 truncate text-2xs text-slate-500 dark:text-slate-400">{t.name}</div></div>
              <span className="shrink-0 rounded p-1 text-slate-500 dark:text-slate-400 group-hover:text-sky-700">{copied === t.tag ? <Check size={14} className="text-emerald-500" /> : <Copy size={14} />}</span>
            </button>
          ))}
        </div>
      </div>

      <Dialog open={!!form} onClose={() => setForm(null)} title="Tải lên mẫu báo cáo mới (Word / Excel)" icon={FileText} size="max-w-2xl"
        footer={<><button type="button" className={BTN.base} onClick={() => setForm(null)}>Hủy</button><button type="submit" form="tpl-form" disabled={create.isPending} className={BTN.primary}><Upload className="h-3.5 w-3.5" />Tải lên</button></>}>
        {form && (
          <form id="tpl-form" onSubmit={submit} className="grid gap-4 text-xs sm:grid-cols-2">
            {[['name', 'Tên mẫu biểu'], ['code', 'Mã mẫu biểu']].map(([k, l]) => (
              <label key={k} className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">{l} <span className="text-rose-700 dark:text-rose-300">*</span></span>
                <input required value={form[k]} onChange={set(k)} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" /></label>
            ))}
            <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Định dạng tệp mẫu <span className="text-rose-700 dark:text-rose-300">*</span></span>
              <select value={form.template_type} onChange={set('template_type')} className={clsx(FSEL, 'w-full py-2')}><option value="word">Word (.docx)</option><option value="excel">Excel (.xlsx)</option></select></label>
            <label className="block"><span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Nhóm sự cố</span>
              <select value={form.incident_group} onChange={set('incident_group')} className={clsx(FSEL, 'w-full py-2')}>{GROUPS.slice(1).map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}</select></label>
            <label className="block sm:col-span-2"><span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Mô tả</span>
              <textarea rows={2} value={form.description} onChange={set('description')} className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 dark:border-slate-700 dark:bg-slate-800" /></label>
            <label className="block sm:col-span-2"><span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">Tệp mẫu</span>
              <input type="file" accept=".docx,.xlsx" onChange={set('file')} className="w-full text-xs" /></label>
          </form>
        )}
      </Dialog>
    </div>
  );
}
