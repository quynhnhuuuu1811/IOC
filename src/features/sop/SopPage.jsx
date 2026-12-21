import { useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import clsx from 'clsx';
import { Workflow, History, FileText, Building2, RefreshCw, Download, Upload, Plus, Loader2 } from 'lucide-react';
import { useApi, useApiMutation, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useQueryClient } from '@tanstack/react-query';
import { BTN, normalizeWf, downloadJson } from './sopShared';
import { useToast } from './components/Toast';
import WorkflowsTab from './WorkflowsTab';
import HistoryTab from './HistoryTab';
import TemplatesTab from './TemplatesTab';

const TABS = [
  { key: 'workflows', label: 'Danh mục quy trình (SOP)', icon: Workflow },
  { key: 'runs', label: 'Lịch sử chạy workflow', icon: History },
  { key: 'templates', label: 'Mẫu Báo Cáo (Word/Excel)', icon: FileText },
];

export default function SopPage() {
  const { organizationId: org = 112 } = useAuth();
  const [sp, setSp] = useSearchParams();
  const raw = sp.get('tab');
  const tab = raw === 'history' ? 'runs' : TABS.some((t) => t.key === raw) ? raw : 'workflows';
  const setTab = (k) => setSp((p) => { const n = new URLSearchParams(p); n.set('tab', k); return n; }, { replace: true });
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [toast, toastNode] = useToast();
  const fileRef = useRef(null);
  const [importing, setImporting] = useState(false);

  const list = useApi('/sop/workflows', { organization_id: org });
  const workflows = listOf(list.data).map(normalizeWf);
  const tree = useApi('/user-management/hierarchy/tree', { organization_id: org });
  const orgName = listOf(tree.data)[0]?.name;
  const create = useApiMutation('POST', '/sop/workflows', { invalidate: ['/sop/workflows'] });

  const refresh = async () => {
    await list.refetch();
    toast('Đã làm mới danh sách quy trình từ CSDL PostgreSQL');
  };
  const exportAll = () => {
    downloadJson(workflows, `sop_workflows_${org}_${new Date().toISOString().slice(0, 10)}.json`);
    toast(`Đã xuất ${workflows.length} quy trình ra tệp JSON`);
  };
  const onImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = async () => {
      setImporting(true);
      try {
        const parsed = JSON.parse(String(reader.result));
        const items = Array.isArray(parsed) ? parsed : [parsed];
        const codes = new Set(workflows.map((w) => String(w.ma).toLowerCase()));
        let n = 0;
        for (const it of items) {
          let code = String(it.code || it.ma || `SOP-IMPORT-${Date.now()}`);
          for (let i = 1; codes.has(code.toLowerCase()); i++) code = `${it.code || it.ma}-${i}`;
          codes.add(code.toLowerCase());
          const { id: _id, ...rest } = it;
          await create.mutateAsync({ ...rest, code, ma: code, name: it.name || it.ten || 'Quy trình nhập từ tệp', organization_id: org, status: 'draft', trangThai: 'draft' });
          n++;
        }
        toast(`Đã nhập thành công ${n} quy trình vào CSDL`);
      } catch (err) {
        toast(`Không đọc được tệp JSON hợp lệ: ${err.message}`, 'error');
      } finally {
        setImporting(false);
        if (fileRef.current) fileRef.current.value = '';
        qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith('/sop/workflows') });
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-4">
      <div className="flex min-w-0 flex-1 flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-5">
        <div className="flex flex-col gap-3 border-b border-slate-200 dark:border-slate-800 xl:flex-row xl:items-center xl:justify-between">
          <div role="tablist" className="flex items-center gap-4 overflow-x-auto">
            {TABS.map((t) => (
              <button key={t.key} type="button" role="tab" aria-selected={tab === t.key} onClick={() => setTab(t.key)}
                className={clsx('inline-flex cursor-pointer items-center gap-2 whitespace-nowrap border-b-2 px-1 pb-3 text-sm font-bold transition-all',
                  tab === t.key ? 'border-sky-600 text-sky-600 dark:border-sky-400 dark:text-sky-400' : 'border-transparent text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-100')}>
                <t.icon className="h-4 w-4" /><span>{t.label}</span>
                {t.key === 'workflows' && (
                  <span className={clsx('rounded-full px-2 py-0.5 font-mono text-xs', tab === t.key ? 'bg-sky-100 font-semibold text-sky-700 dark:bg-sky-900/40 dark:text-sky-400' : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400')}>{workflows.length}</span>
                )}
              </button>
            ))}
          </div>
          <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 pb-2.5 xl:justify-end">
            <div className="inline-flex items-center gap-2 rounded-lg border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-semibold text-sky-700 shadow-sm dark:border-sky-400/30 dark:bg-sky-900/30 dark:text-sky-400">
              <Building2 className="h-4 w-4 shrink-0 text-sky-600 dark:text-sky-400" />
              <span>{orgName ? `Tổ chức: ${orgName}` : 'Tổ chức nội bộ'}</span>
            </div>
            {tab === 'workflows' && (
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={refresh} disabled={list.isFetching} className={BTN.base} title="Tải lại danh sách quy trình từ CSDL PostgreSQL">
                  <RefreshCw className={clsx('h-3.5 w-3.5', list.isFetching && 'animate-spin text-sky-600')} /><span className="hidden sm:inline">Làm mới</span>
                </button>
                <button type="button" onClick={exportAll} className={BTN.base} title="Xuất toàn bộ quy trình ra tệp JSON">
                  <Download className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" /><span className="hidden sm:inline">Xuất JSON</span>
                </button>
                <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={onImport} />
                <button type="button" disabled={importing} onClick={() => fileRef.current?.click()} className={BTN.soft} title="Nạp quy trình từ tệp JSON vào CSDL">
                  {importing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}<span className="hidden sm:inline">Nhập JSON</span>
                </button>
                <button type="button" onClick={() => navigate(`/org/sop/designer?mode=new&organization_id=${org}`)} className={BTN.primary} title="Tạo mới quy trình xử lý sự cố">
                  <Plus className="h-4 w-4" /><span>Tạo mới Workflow</span>
                </button>
              </div>
            )}
          </div>
        </div>
        {tab === 'runs' ? <HistoryTab org={org} />
          : tab === 'templates' ? <TemplatesTab org={org} toast={toast} />
            : <WorkflowsTab org={org} list={list} workflows={workflows} toast={toast} onCreate={create} />}
      </div>
      {toastNode}
    </div>
  );
}
