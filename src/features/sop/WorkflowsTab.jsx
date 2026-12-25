import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import clsx from 'clsx';
import { Layers, FileCheck2, FileText, PauseCircle, Search, Filter, Loader2, Workflow, Shield, Calendar,
  RotateCcw, Send, Pencil, Eye, Download, Copy, Trash2, AlertTriangle } from 'lucide-react';
import { useApiMutation } from '@/lib/api';
import { WF_GROUPS, WF_STATUSES, groupOf, wfStatusCls, wfStatusLabel, PANEL, SELECT, SEARCH, BTN, downloadJson, fmtVnDateTime } from './sopShared';
import { Dialog } from './components/Dialog';

const STATS = [
  { key: 'total', label: 'Tổng số quy trình', desc: 'Toàn bộ danh mục IOC', icon: Layers, label_cls: 'text-slate-500 dark:text-slate-400', val: 'text-slate-900 dark:text-slate-100', icon_cls: 'text-slate-500 dark:text-slate-400' },
  { key: 'published', label: 'Đang áp dụng', desc: 'Đã ban hành chính thức', icon: FileCheck2, label_cls: 'text-emerald-700 dark:text-emerald-400', val: 'text-emerald-700 dark:text-emerald-400', icon_cls: 'text-emerald-700 dark:text-emerald-400' },
  { key: 'draft', label: 'Bản nháp', desc: 'Đang soạn thảo & thử nghiệm', icon: FileText, label_cls: 'text-amber-700 dark:text-amber-400', val: 'text-amber-700 dark:text-amber-400', icon_cls: 'text-amber-700 dark:text-amber-400' },
  { key: 'suspended', label: 'Tạm dừng', desc: 'Đang bảo trì / ngưng áp dụng', icon: PauseCircle, label_cls: 'text-slate-500 dark:text-slate-400', val: 'text-slate-600 dark:text-slate-400', icon_cls: 'text-slate-500 dark:text-slate-400' },
];
const TH = 'whitespace-nowrap px-4 py-3.5';

export default function WorkflowsTab({ org, list, workflows, toast, onCreate }) {
  const navigate = useNavigate();
  const [q, setQ] = useState('');
  const [group, setGroup] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [del, setDel] = useState(null);
  const update = useApiMutation('PUT', (v) => `/sop/workflows/${encodeURIComponent(v.id)}`, { invalidate: ['/sop/workflows'] });
  const remove = useApiMutation('DELETE', (v) => `/sop/workflows/${encodeURIComponent(v.id)}`, { invalidate: ['/sop/workflows'] });

  const stats = useMemo(() => ({
    total: workflows.length,
    published: workflows.filter((w) => w.trangThai === 'published').length,
    draft: workflows.filter((w) => w.trangThai === 'draft').length,
    suspended: workflows.filter((w) => !['published', 'draft'].includes(w.trangThai)).length,
  }), [workflows]);
  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return workflows.filter((w) => (!s || `${w.ma} ${w.ten} ${w.ghiChu ?? ''}`.toLowerCase().includes(s))
      && (group === 'ALL' || w.nhomSuCo === group) && (status === 'ALL' || w.trangThai === status));
  }, [workflows, q, group, status]);

  const setWfStatus = async (w, st) => {
    try {
      await update.mutateAsync({ id: w.id, body: { ...w, status: st, trangThai: st } });
      toast(st === 'published' ? `🚀 Đã ban hành quy trình ${w.ma}` : `Đã hạ quy trình ${w.ma} về bản nháp`);
    } catch (e) { toast(`Không thể cập nhật trạng thái quy trình: ${e.message}`, 'error'); }
  };
  const duplicate = async (w) => {
    const { id: _id, ...rest } = w;
    let code = `${w.ma}-COPY`;
    for (let i = 2; workflows.some((x) => x.ma === code); i++) code = `${w.ma}-COPY${i}`;
    await onCreate.mutateAsync({ ...rest, code, ma: code, name: `${w.ten} (Bản sao)`, ten: `${w.ten} (Bản sao)`, status: 'draft', trangThai: 'draft', organization_id: org });
    toast(`Đã nhân bản quy trình ${w.ma}`);
  };
  const confirmDelete = async () => {
    try { await remove.mutateAsync({ id: del.id }); toast(`Đã xóa quy trình ${del.ma}`); } catch (e) { toast(e.message, 'error'); }
    setDel(null);
  };
  const open = (w, mode) => navigate(`/org/sop/designer?id=${encodeURIComponent(w.id)}&mode=${mode}`);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
        {STATS.map((s) => (
          <div key={s.key} className={clsx(PANEL, 'p-3.5')}>
            <div className="flex items-center justify-between">
              <span className={clsx('text-xs font-medium', s.label_cls)}>{s.label}</span>
              <s.icon className={clsx('h-4 w-4', s.icon_cls)} />
            </div>
            <div className={clsx('mt-2 font-mono text-xl font-bold', s.val)}>{stats[s.key]}</div>
            <div className="mt-1 text-2xs text-slate-500 dark:text-slate-400">{s.desc}</div>
          </div>
        ))}
      </div>

      <div className={clsx(PANEL, 'flex flex-col items-stretch justify-between gap-3 p-3 sm:flex-row sm:items-center')}>
        <div className="relative max-w-md flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
          <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm theo mã SOP, tên quy trình, ghi chú..." aria-label="Tìm quy trình" className={SEARCH} />
        </div>
        <div className="flex items-center gap-2.5 overflow-x-auto">
          <div className="flex shrink-0 items-center gap-1 text-xs text-slate-500 dark:text-slate-400"><Filter className="h-3.5 w-3.5" /><span>Lọc:</span></div>
          <select value={group} onChange={(e) => setGroup(e.target.value)} aria-label="Nhóm sự cố" className={SELECT}>
            {WF_GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Trạng thái" className={SELECT}>
            {WF_STATUSES.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/90 text-xs font-bold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-slate-800/90 dark:text-slate-100">
                <th className={TH}>Mã SOP</th><th className="px-4 py-3.5">Tên Quy Trình</th><th className={TH}>Nhóm Sự Cố</th>
                <th className={TH}>Quy Mô Khối</th><th className={TH}>Trạng Thái</th><th className={TH}>Cập Nhật</th><th className={clsx(TH, 'text-right')}>Thao Tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {list.isLoading ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-500 dark:text-slate-400">
                  <Loader2 className="mx-auto mb-2 h-7 w-7 animate-spin text-sky-600" /><p className="text-sm font-medium">Đang tải danh sách quy trình từ cơ sở dữ liệu...</p>
                </td></tr>
              ) : rows.length === 0 ? (
                <tr><td colSpan={7} className="px-4 py-12 text-center text-slate-500 dark:text-slate-400">
                  <Workflow className="mx-auto mb-2 h-8 w-8 opacity-40" /><p className="text-sm">Không tìm thấy quy trình workflow nào phù hợp với bộ lọc.</p>
                </td></tr>
              ) : rows.map((w) => {
                const g = groupOf(w.nhomSuCo);
                return (
                  <tr key={w.id} className="group transition-colors hover:bg-slate-50/60 dark:hover:bg-slate-800/60">
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className="inline-block rounded border border-sky-200 bg-sky-50 px-2.5 py-1 font-mono text-xs font-bold text-sky-700 dark:border-sky-800/60 dark:bg-sky-950/50 dark:text-sky-400">{w.ma}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <button type="button" onClick={() => open(w, 'view')} className="text-left text-sm font-bold text-slate-900 transition-colors hover:text-sky-700 dark:text-slate-100 dark:hover:text-sky-400">{w.ten}</button>
                          {!w.organization_id && <span className="shrink-0 rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">Mẫu hệ thống</span>}
                        </div>
                        {w.ghiChu && <p className="mt-1 line-clamp-1 text-xs text-slate-500 dark:text-slate-400">{w.ghiChu}</p>}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <span className={clsx('inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold', g.cls)}><Shield className="h-3.5 w-3.5" />{g.label}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-100">
                        <span className="font-mono text-sm font-bold text-sky-700 dark:text-sky-400">{w.nodes?.length ?? 0}</span>
                        <span className="text-slate-500 dark:text-slate-400">khối •</span>
                        <span className="font-mono text-sm font-bold">{w.edges?.length ?? 0}</span>
                        <span className="text-slate-500 dark:text-slate-400">nối</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex flex-col items-start gap-1">
                        <span className={clsx('inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-bold', wfStatusCls(w.trangThai))}>
                          <span className={clsx('h-1.5 w-1.5 rounded-full', w.trangThai === 'published' ? 'animate-pulse bg-emerald-500' : 'bg-amber-500')} />{wfStatusLabel(w.trangThai)}
                        </span>
                        {w.ai_granted === false && w.trangThai === 'published' && (
                          <span title={`Thiếu module AI: ${(w.denied_triggers || []).join(', ')}`} className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-2xs font-semibold text-amber-700 dark:border-amber-800/40 dark:bg-amber-950/40 dark:text-amber-400">
                            <AlertTriangle className="h-3 w-3" />Thiếu module AI
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5">
                      <div className="flex items-center gap-1.5 font-mono text-xs font-medium text-slate-600 dark:text-slate-100">
                        <Calendar className="h-3.5 w-3.5 text-slate-500 dark:text-slate-400" /><span>{fmtVnDateTime(w.ngayCapNhat || w.updated_at) || 'Gần đây'}</span>
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        {w.trangThai === 'published' ? (
                          <button type="button" onClick={() => setWfStatus(w, 'draft')} title="Hạ quy trình về Lưu nháp (Tạm ngừng tự động kích hoạt khi có cảnh báo)"
                            className="inline-flex items-center gap-1 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-700 shadow-sm transition-all hover:brightness-105 active:scale-95 dark:border-amber-800/50 dark:bg-amber-950/40 dark:text-amber-300">
                            <RotateCcw className="h-3.5 w-3.5" /><span>Hạ về nháp</span>
                          </button>
                        ) : (
                          <button type="button" onClick={() => setWfStatus(w, 'published')} title="Ban hành quy trình (Bắt đầu tự động kích hoạt khi có cảnh báo)"
                            className="inline-flex items-center gap-1 rounded-lg border border-sky-200 bg-sky-50 px-2.5 py-1.5 text-xs font-semibold text-sky-700 shadow-sm transition-all hover:brightness-105 active:scale-95 dark:border-sky-400/30 dark:bg-sky-900/30 dark:text-sky-400">
                            <Send className="h-3.5 w-3.5" /><span>Ban hành</span>
                          </button>
                        )}
                        <button type="button" onClick={() => open(w, 'edit')} title="Chỉnh sửa quy trình"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 shadow-sm transition-all hover:brightness-105 active:scale-95 dark:border-sky-400/40 dark:bg-sky-900/30 dark:text-sky-400">
                          <Pencil className="h-3.5 w-3.5" /><span>Sửa</span>
                        </button>
                        <button type="button" onClick={() => open(w, 'view')} className={BTN.icon} title="Xem sơ đồ (Read-only)" aria-label="Xem sơ đồ"><Eye className="h-4 w-4" /></button>
                        <button type="button" onClick={() => { downloadJson(w, `${w.ma}.json`); toast(`Đã xuất tệp quy trình ${w.ma}`); }} className={clsx(BTN.icon, 'hover:bg-sky-50 hover:text-sky-700')} title="Xuất tệp JSON quy trình này" aria-label="Xuất JSON"><Download className="h-4 w-4" /></button>
                        <button type="button" onClick={() => duplicate(w)} className={BTN.icon} title="Nhân bản quy trình" aria-label="Nhân bản"><Copy className="h-4 w-4" /></button>
                        {w.trangThai !== 'published' && (
                          <button type="button" onClick={() => setDel(w)} className={clsx(BTN.icon, 'hover:bg-rose-50 hover:text-rose-700')} title="Xóa quy trình" aria-label="Xóa"><Trash2 className="h-4 w-4" /></button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog open={!!del} onClose={() => setDel(null)} title="Xác nhận xóa quy trình" icon={AlertTriangle} size="max-w-md"
        footer={<>
          <button type="button" className={BTN.base} onClick={() => setDel(null)}>Hủy</button>
          <button type="button" disabled={remove.isPending} onClick={confirmDelete} className="inline-flex items-center gap-1.5 rounded-lg bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white shadow-md hover:bg-rose-700"><Trash2 className="h-3.5 w-3.5" />Xóa quy trình</button>
        </>}>
        Quy trình <b>{del?.ma}</b> — {del?.ten} sẽ bị xóa khỏi danh mục. Thao tác này không thể hoàn tác.
      </Dialog>
    </div>
  );
}
