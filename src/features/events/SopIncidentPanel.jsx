import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Shield, Users, UserCheck, Send, CheckCircle2, Loader2 } from 'lucide-react';
import { api, useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { procStatus } from './eventMeta';

/** Nhãn trạng thái ở đầu khung SOP (theo SopIncidentStepper bản gốc) */
const HEAD = {
  RESOLVED: ['ĐÃ XỬ LÝ', 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'],
  REJECTED: ['BỎ QUA', 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'],
  IN_PROGRESS: ['ĐANG XỬ LÝ', 'bg-amber-500/10 text-amber-500 border-amber-500/30'],
  NEW: ['MỚI', 'bg-rose-500/10 text-rose-500 border-rose-500/30'],
};

/**
 * Quy trình xử lý sự cố khi sự kiện chưa gắn SOP: tiến độ, phân công bộ phận / cá nhân,
 * tiếp nhận, giao việc, đóng / hoàn tất. Ghi trạng thái qua PATCH /events/:id (API giả).
 */
export function SopIncidentPanel({ event, onUpdated }) {
  const qc = useQueryClient();
  const { user, organizationId: org = 112 } = useAuth();
  const users = listOf(useApi('/user-management/users', { page: 1, page_size: 100, include_deleted: false, organization_id: org }).data);
  const depts = listOf(useApi('/user-management/departments', { page: 1, page_size: 100, include_deleted: false, organization_id: org }).data);

  const status = procStatus(event);
  const done = status === 'RESOLVED' || status === 'REJECTED';
  const [progress, setProgress] = useState(event.progress_percent ?? (done ? 100 : 0));
  const [dept, setDept] = useState(event.assigned_department_id ? String(event.assigned_department_id) : '');
  const [person, setPerson] = useState(event.assigned_to_user_id ? String(event.assigned_to_user_id) : '');
  const [result, setResult] = useState(event.resolution_result ?? '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setProgress(event.progress_percent ?? (done ? 100 : 0));
    setResult(event.resolution_result ?? '');
  }, [event.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const assignment = () => {
    const u = users.find((x) => String(x.id) === person);
    const d = depts.find((x) => String(x.id) === dept);
    return {
      assigned_to_user_id: u ? u.id : undefined,
      assigned_to_name: u ? u.full_name || u.keycloak_username : undefined,
      assigned_department_id: d ? d.id : undefined,
      assigned_department_name: d ? d.name || d.ten : undefined,
    };
  };

  const save = async (patch) => {
    setBusy(true);
    try {
      const body = { ...assignment(), ...patch };
      await api.patch(`/events/${event.id}`, body);
      qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith('/events') });
      onUpdated?.({ ...event, ...body });
    } finally { setBusy(false); }
  };

  const ackBy = user?.display_name || user?.full_name || user?.username;
  const acknowledge = async () => {
    await save({ processing_status: 'IN_PROGRESS', progress_percent: 25, ackBy, note: note.trim() || 'Trực ban tiếp nhận xử lý' });
    setProgress(25); setNote('');
  };
  const resolve = async () => {
    const r = result.trim() || note.trim() || 'Xử lý xong';
    await save({ processing_status: 'RESOLVED', progress_percent: 100, resolution_result: r, ackBy: event.ackBy || ackBy });
    setProgress(100); setResult(r); setNote('');
  };
  const saveProgress = async (pct = progress) => {
    const closing = pct >= 100;
    await save({
      processing_status: closing ? 'RESOLVED' : 'IN_PROGRESS', progress_percent: pct, ackBy: event.ackBy || ackBy,
      resolution_result: result.trim() || (closing ? 'Xử lý xong' : undefined),
    });
    setProgress(pct);
  };

  const [headLabel, headCls] = HEAD[status] ?? HEAD.NEW;
  const pct = Math.max(0, Math.min(100, progress));
  const inputCls = 'w-full px-2 py-1.5 text-xs rounded-md bg-white border border-slate-200 text-slate-800 focus:outline-none focus:ring-1 focus:ring-sky-500 disabled:opacity-70';
  const btn = 'py-1.5 px-2.5 rounded-lg text-white font-bold text-xs flex items-center justify-center gap-1 transition cursor-pointer shadow-xs disabled:opacity-60';

  return (
    <div className="rounded-xl bg-ioc-panel2 border border-ioc-border p-3.5 space-y-3">
      <div className="flex items-center justify-between pb-2 border-b border-ioc-border">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-amber-500/15 text-amber-500 flex items-center justify-center shrink-0"><Shield size={13} /></div>
          <div>
            <h5 className="text-xs font-bold text-ioc-text m-0">Chưa có SOP</h5>
            <p className="text-[10px] text-ioc-muted m-0">{event.ai_module_name || event.event_type || 'Sự kiện cảnh báo'}</p>
          </div>
        </div>
        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${headCls}`}>{headLabel}</span>
      </div>

      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 space-y-2.5">
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-bold text-slate-700">Tiến độ xử lý</span>
            <span className="font-mono font-bold text-sky-600">{pct}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 overflow-hidden">
            <div className={`h-full transition-all duration-300 ${pct >= 100 ? 'bg-emerald-500' : 'bg-sky-500'}`} style={{ width: `${pct}%` }} />
          </div>
          {!done && (
            <div className="grid grid-cols-5 gap-1 pt-0.5">
              {[0, 25, 50, 75, 100].map((v) => (
                <button key={v} type="button" disabled={busy} onClick={() => setProgress(v)}
                  className={`py-1 rounded text-[10px] font-mono font-bold border transition cursor-pointer ${pct === v ? 'bg-sky-600 text-white border-sky-600' : 'bg-white text-slate-600 border-slate-200 hover:border-sky-400'}`}>
                  {v}%
                </button>
              ))}
            </div>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-600 flex items-center gap-1"><Users size={11} /><span>Bộ phận phụ trách</span></label>
            <select value={dept} disabled={done || busy} onChange={(e) => setDept(e.target.value)} className={inputCls}>
              <option value="">Chọn bộ phận</option>
              {depts.map((d) => <option key={d.id} value={d.id}>{d.name || d.ten}</option>)}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-slate-600 flex items-center gap-1"><UserCheck size={11} /><span>Cá nhân xử lý</span></label>
            <select value={person} disabled={done || busy} onChange={(e) => setPerson(e.target.value)} className={inputCls}>
              <option value="">Chọn cá nhân</option>
              {users.map((u) => (
                <option key={u.id} value={u.id}>
                  {u.full_name || u.keycloak_username || `User #${u.id}`} ({u.employee_code || u.department_name || 'Cán bộ'})
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="space-y-1">
          <input type="text" value={result} disabled={done || busy} onChange={(e) => setResult(e.target.value)} placeholder="Kết quả xử lý sự kiện..."
            className="w-full px-2.5 py-1.5 text-xs rounded-md bg-white border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-500 disabled:opacity-70" />
        </div>
        {!done && (
          <div className="grid grid-cols-2 gap-2">
            <button type="button" disabled={busy} onClick={() => saveProgress()} className={`${btn} bg-sky-600 hover:bg-sky-500`}>
              {busy ? <Loader2 size={12} className="animate-spin" /> : <Send size={12} />}<span>Giao việc / Lưu tiến độ</span>
            </button>
            <button type="button" disabled={busy} onClick={() => saveProgress(100)} className={`${btn} bg-emerald-600 hover:bg-emerald-500`}>
              {busy ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={12} />}<span>Đóng sự kiện</span>
            </button>
          </div>
        )}
      </div>

      {done ? (
        <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20 flex items-center gap-2 text-emerald-600 text-[11px] font-semibold">
          <CheckCircle2 size={14} className="shrink-0" />
          <span>{result || 'Sự cố đã được xử lý hoàn tất.'}</span>
        </div>
      ) : (
        <div className="space-y-2.5">
          <input type="text" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ghi chú xác minh / xử lý..."
            className="w-full px-2.5 py-1.5 text-xs rounded-md bg-slate-50 border border-slate-200 text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-sky-500" />
          <div className="grid grid-cols-2 gap-2">
            {status === 'NEW' && (
              <button type="button" disabled={busy} onClick={acknowledge} className={`${btn} bg-amber-600 hover:bg-amber-500`}>
                {busy ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={13} />}<span>Tiếp nhận</span>
              </button>
            )}
            <button type="button" disabled={busy} onClick={resolve} className={`${btn} bg-emerald-600 hover:bg-emerald-500 ${status === 'NEW' ? '' : 'col-span-2'}`}>
              {busy ? <Loader2 size={12} className="animate-spin" /> : <CheckCircle2 size={13} />}<span>Hoàn tất</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
