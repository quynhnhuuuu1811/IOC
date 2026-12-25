import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ReactFlowProvider } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import clsx from 'clsx';
import { ArrowLeft, Workflow, Building2, CheckCircle2, Eye, Save, Send, AlertTriangle, Upload, Download, Pencil, Loader2 } from 'lucide-react';
import { useApi, useApiMutation, listOf, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { normalizeWf, downloadJson } from './sopShared';
import { newWorkflow, validate, fromRf } from './designer/workflowUtils';
import { useToast } from './components/Toast';
import { Dialog } from './components/Dialog';
import FlowCanvas, { useFlowState } from './designer/FlowCanvas';
import { InfoTab, StatusTab, TrialTab } from './designer/SideTabs';

const TABS = [['design', 'Thiết kế'], ['info', 'Thông tin'], ['status', 'Chuỗi trạng thái'], ['trial', 'Chạy thử']];
const BTN = 'inline-flex h-8 shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-md border px-3 text-sm font-semibold transition-all disabled:cursor-not-allowed disabled:opacity-45';
const BTN_SEC = `${BTN} border-slate-300 bg-white text-slate-600 shadow-sm hover:border-slate-400 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:hover:bg-slate-700`;

export default function SopDesignerPage() {
  const [sp, setSp] = useSearchParams();
  const navigate = useNavigate();
  const { organizationId: org = 112 } = useAuth();
  const id = sp.get('id');
  const mode = sp.get('mode') || 'edit';
  const canEdit = mode !== 'view';
  const [toast, toastNode] = useToast();

  const list = useApi('/sop/workflows', { organization_id: org });
  const detail = useApi(id && mode !== 'new' ? `/sop/workflows/${encodeURIComponent(id)}` : null);
  const reportTemplates = listOf(useApi('/sop/report-templates', { organization_id: org }).data);
  const loading = list.isLoading || detail.isLoading;

  // Bản ghi chi tiết; nếu API không trả quy trình (vd. wf1 → 404) thì lấy trong danh sách, cuối cùng là khung quy trình mới như bản gốc.
  const source = useMemo(() => {
    if (loading) return null;
    const d = unwrap(detail.data);
    if (d && (d.id || d.code) && Array.isArray(d.nodes)) return { wf: normalizeWf(d), found: true };
    const fromList = listOf(list.data).find((w) => String(w.id) === String(id) || w.code === id);
    if (fromList) return { wf: normalizeWf(fromList), found: true };
    return { wf: newWorkflow(org), found: !id || mode === 'new' };
  }, [loading, detail.data, list.data, id, mode, org]);

  const [meta, setMeta] = useState(null);
  const flow = useFlowState();
  const [tab, setTab] = useState('design');
  const [issuesOpen, setIssuesOpen] = useState(false);
  useEffect(() => {
    if (!source) return;
    const { nodes: _n, edges: _e, ...m } = source.wf;
    setMeta({ ...m, chuoiTS: m.chuoiTS ?? m.status_sequence ?? [], trigger_event_types: m.trigger_event_types ?? [] });
    flow.load(source.wf.nodes ?? [], source.wf.edges ?? []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  const issues = useMemo(() => (meta ? validate(meta, flow.nodes, flow.edges) : []), [meta, flow.nodes, flow.edges]);
  const exists = meta?.id && listOf(list.data).some((w) => String(w.id) === String(meta.id));
  const put = useApiMutation('PUT', (v) => `/sop/workflows/${encodeURIComponent(v.id)}`, { invalidate: ['/sop/workflows'] });
  const post = useApiMutation('POST', '/sop/workflows', { invalidate: ['/sop/workflows'] });
  const saving = put.isPending || post.isPending;

  const save = async (status) => {
    if (status === 'published' && issues.length) { setIssuesOpen(true); return; }
    const g = fromRf(flow.nodes, flow.edges);
    const types = meta.trigger_event_types ?? [];
    g.nodes = g.nodes.map((n) => (n.type === 'start' ? { ...n, ps: { ...n.ps, loaiSuKien: types.join(', ') } } : n));
    const body = {
      ...meta, ...g, status, trangThai: status, code: meta.ma, name: meta.ten, incident_group: meta.nhomSuCo, nhomSuCo: meta.nhomSuCo,
      description: meta.ghiChu, status_sequence: meta.chuoiTS, chuoiTS: meta.chuoiTS, updated_by: 'demo', nguoiCapNhat: 'demo',
    };
    try {
      if (exists) await put.mutateAsync({ id: meta.id, body });
      else {
        const { id: _id, ...rest } = body;
        const res = unwrap(await post.mutateAsync(rest));
        if (res?.id) { setMeta((m) => ({ ...m, id: res.id })); setSp({ id: res.id, mode: 'edit' }, { replace: true }); }
      }
      setMeta((m) => ({ ...m, trangThai: status, status }));
      toast(status === 'published' ? `🚀 Đã ban hành quy trình ${meta.ma}` : `Đã lưu nháp quy trình ${meta.ma}`);
    } catch (e) { toast(`Không lưu được quy trình: ${e.message}`, 'error'); }
  };
  const importJson = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    f.text().then((t) => {
      const w = normalizeWf(JSON.parse(t));
      const { nodes, edges, ...m } = w;
      setMeta((old) => ({ ...old, ...m, id: old.id }));
      flow.load(nodes ?? [], edges ?? []);
      toast('Đã nạp sơ đồ từ tệp JSON');
    }).catch((err) => toast(`Tệp JSON không hợp lệ: ${err.message}`, 'error'));
    e.target.value = '';
  };

  if (!meta) return <div className="flex h-64 items-center justify-center"><Loader2 className="h-6 w-6 animate-spin text-sky-600" /></div>;
  const published = meta.trangThai === 'published';

  return (
    <div className="flex h-[calc(100vh-6.5rem)] min-h-[560px] flex-col overflow-hidden rounded-xl border border-slate-200 bg-slate-100 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-4 py-2.5 dark:border-slate-800 dark:bg-slate-900">
        <button type="button" onClick={() => navigate('/org/sop')} className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">
          <ArrowLeft className="h-3.5 w-3.5" />Quay lại Danh sách
        </button>
        <span className="mx-1 h-6 w-px bg-slate-200 dark:bg-slate-700" />
        <span className="flex h-7 w-7 items-center justify-center rounded-md border border-sky-200 bg-sky-50 text-sky-700 dark:text-sky-300 dark:border-sky-800 dark:bg-sky-900/30"><Workflow className="h-4 w-4" /></span>
        <b className="text-sm text-slate-900 dark:text-slate-100">{meta.ten}</b>
        <span className="rounded border border-sky-200 bg-sky-50 px-2 py-0.5 font-mono text-2xs font-semibold text-sky-700 dark:border-sky-800 dark:bg-sky-900/30 dark:text-sky-400">{meta.ma}</span>
        <span className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 text-2xs text-slate-500 dark:text-slate-400 dark:border-slate-700 dark:bg-slate-800">v{meta.ver ?? meta.version ?? 1}</span>
        <span className="inline-flex items-center gap-1 rounded border border-sky-200 bg-sky-50 px-2 py-0.5 text-2xs font-semibold text-sky-700 dark:border-sky-800 dark:bg-sky-900/30 dark:text-sky-400"><Building2 className="h-3 w-3" />ATIN_HCM</span>
        <span className="flex-1" />
        <span className={clsx('inline-flex items-center gap-1 rounded-md border px-2 py-1 text-2xs font-semibold', canEdit ? 'border-sky-200 bg-sky-50 text-sky-700 dark:border-sky-800 dark:bg-sky-900/30 dark:text-sky-400' : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300')}>
          {canEdit ? <><CheckCircle2 className="h-3 w-3" />Đang chỉnh sửa</> : <><Eye className="h-3 w-3" />Chế độ xem</>}
        </span>
      </div>
      {!source.found && (
        <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-800 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-300">
          <AlertTriangle className="h-3.5 w-3.5" />Không tìm thấy quy trình SOP “{id}” — đang hiển thị khung quy trình mới.
        </div>
      )}
      <div className="flex h-12 min-h-12 items-center justify-between gap-3 overflow-x-auto border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900">
        <div role="tablist" className="flex h-full shrink-0 items-stretch gap-1">
          {TABS.map(([k, l]) => (
            <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)}
              className={clsx('-mb-px inline-flex h-full items-center whitespace-nowrap border-b-2 px-3.5 text-sm font-semibold transition-colors',
                tab === k ? 'border-sky-600 text-slate-900 dark:border-sky-400 dark:text-slate-100' : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100')}>{l}</button>
          ))}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <span className={clsx('inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-2xs font-semibold', published ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-amber-200 bg-amber-50 text-amber-700', 'dark:bg-transparent')}>
            <span className={clsx('h-1.5 w-1.5 rounded-full', published ? 'bg-emerald-500' : 'bg-amber-500')} />{published ? 'Đã ban hành' : 'Bản nháp (Draft)'}
          </span>
          {canEdit ? (
            <>
              <button type="button" disabled={saving} onClick={() => save('draft')} className={BTN_SEC}><Save className="h-4 w-4" />Lưu nháp</button>
              <button type="button" disabled={saving} onClick={() => save('published')} className={`${BTN} border-sky-600 bg-sky-600 text-white shadow-sm hover:border-sky-700 hover:bg-sky-700`}>
                {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}Ban hành quy trình
              </button>
              {issues.length > 0 && (
                <button type="button" onClick={() => setIssuesOpen(true)} className={`${BTN} border-orange-400 bg-orange-50 text-orange-700 dark:text-orange-300 hover:bg-orange-100 dark:bg-orange-950/40`}>
                  <AlertTriangle className="h-4 w-4" />Chưa ban hành được ({issues.length})
                </button>
              )}
              <label className={clsx(BTN_SEC, 'cursor-pointer')}><Upload className="h-4 w-4" />Nạp JSON<input type="file" accept=".json,application/json" className="hidden" onChange={importJson} /></label>
            </>
          ) : (
            <button type="button" onClick={() => setSp({ id: id ?? '', mode: 'edit' })} className={`${BTN} border-sky-600 bg-sky-600 text-white hover:bg-sky-700`}><Pencil className="h-4 w-4" />Chỉnh sửa</button>
          )}
          <button type="button" onClick={() => downloadJson({ ...meta, ...fromRf(flow.nodes, flow.edges) }, `${meta.ma}.json`)} className={BTN_SEC}><Download className="h-4 w-4" />Xuất JSON</button>
        </div>
      </div>
      <div className="relative min-h-0 flex-1">
        {tab === 'design' && <ReactFlowProvider><FlowCanvas flow={flow} canEdit={canEdit} reportTemplates={reportTemplates} toast={toast} /></ReactFlowProvider>}
        {tab === 'info' && <InfoTab meta={meta} setMeta={setMeta} canEdit={canEdit} />}
        {tab === 'status' && <StatusTab meta={meta} setMeta={setMeta} canEdit={canEdit} nodes={flow.nodes} />}
        {tab === 'trial' && <TrialTab nodes={flow.nodes} edges={flow.edges} />}
      </div>
      <Dialog open={issuesOpen} onClose={() => setIssuesOpen(false)} title={`Chưa ban hành được (${issues.length})`} icon={AlertTriangle}>
        <ul className="list-disc space-y-1.5 pl-5 text-sm">{issues.map((s) => <li key={s}>{s}</li>)}</ul>
      </Dialog>
      {toastNode}
    </div>
  );
}
