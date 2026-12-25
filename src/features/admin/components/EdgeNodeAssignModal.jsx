// Modal phân công camera cho Edge Node: chọn camera × module AI/dịch vụ, vai trò, danh sách đã gán.
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Camera, Link2, Unlink, Copy } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { useApi, listOf, api } from '@/lib/api';
import { fmtDateTime } from '@/lib/format';
import { LBtn, LCheck, LConfirm, LLabel, LModal, LSearch, LSelect } from './AdminEdgeNodesUi';
import { AI_MODULES, MEDIA_SERVICES, ROLES, Chip, moduleChipCls, copyText } from './EdgeNodeShared';

const BY = { AUTO: 'Tự động', FAILOVER: 'Dự phòng', MANUAL: 'Thủ công' };
const th = 'border-b border-slate-200 bg-slate-100/90 px-3 py-2 text-left text-2xs font-semibold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-[#1e293b] dark:text-slate-300';
const td = 'border-b border-slate-100 px-3 py-2 text-xs dark:border-slate-800';

export default function EdgeNodeAssignModal({ node, organizations, toast, onClose, onChanged }) {
  const qc = useQueryClient();
  const orgId = node.organization_id > 0 ? node.organization_id : undefined;
  const assignQ = useApi('/assignments', { edge_node_id: node.id });
  const camQ = useApi('/cameras', { organization_id: orgId, limit: 500 });
  const assigned = useMemo(() => listOf(assignQ.data).filter((a) => a && (a.edge_node_id == null || +a.edge_node_id === +node.id)), [assignQ.data, node.id]);
  const cameras = listOf(camQ.data);
  const orgName = (id) => organizations.find((o) => +o.id === +id)?.name ?? (id ? `Tổ chức #${id}` : '');
  const nodeMods = (node.ai_modules || []).map((m) => String(m).toUpperCase());
  const shadowLocked = String(node.dispatch_mode).toUpperCase() === 'SHADOW';

  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [org, setOrg] = useState('');
  const [sel, setSel] = useState([]);
  const [mods, setMods] = useState(nodeMods.slice(0, 1));
  const [role, setRole] = useState(shadowLocked ? 'SHADOW' : 'PRIMARY');
  const [replace, setReplace] = useState(false);
  const [busy, setBusy] = useState(false);
  const [aq, setAq] = useState('');
  const [unassign, setUnassign] = useState(null);

  const filtered = cameras.filter((c) => {
    const text = `${c.name} ${c.code} ${c.ip_address} ${orgName(c.company_id ?? c.organization_id)}`.toLowerCase();
    if (q && !text.includes(q.toLowerCase())) return false;
    if (org && String(c.company_id ?? c.organization_id) !== org) return false;
    if (filter === 'unassigned' && assigned.some((a) => a.camera_code === c.code)) return false;
    if (filter === 'ai' && !(c.ai_modules || []).length) return false;
    if (filter === 'match' && !(c.ai_modules || []).some((m) => nodeMods.includes(String(m).toUpperCase()))) return false;
    return true;
  });
  const manualCode = q.trim() && !sel.length && !cameras.some((c) => c.code === q.trim()) ? q.trim() : '';
  const plan = useMemo(() => {
    const cams = sel.length ? sel : manualCode ? [manualCode] : [];
    const out = []; let skipped = 0;
    cams.forEach((code) => mods.forEach((m) => {
      if (assigned.some((a) => a.camera_code === code && String(a.service_code || '').toUpperCase() === m)) skipped++;
      else out.push({ camera_code: code, service_code: m, camera: cameras.find((c) => c.code === code) });
    }));
    return { out, skipped, cams: cams.length };
  }, [sel, manualCode, mods, assigned, cameras]);

  const toggle = (arr, set, v) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const refresh = () => { qc.invalidateQueries({ predicate: (x) => String(x.queryKey[0]).startsWith('/assignments') }); onChanged?.(); };

  const submit = async () => {
    if (!plan.cams) { toast('Mã camera là bắt buộc', 'error'); return; }
    if (!mods.length) { toast('Vui lòng chọn ít nhất 1 Module AI hoặc Dịch vụ', 'error'); return; }
    if (!plan.out.length) { toast('Tất cả các cặp camera và module vừa chọn đã được gán trên node này', 'warning'); return; }
    setBusy(true); let ok = 0; const fails = [];
    for (const p of plan.out) {
      const body = { camera_code: p.camera_code, edge_node_id: node.id, service_code: p.service_code, role };
      if (p.camera?.id) body.camera_id = p.camera.id;
      const o = p.camera?.company_id ?? p.camera?.organization_id ?? node.organization_id; if (o) body.organization_id = Number(o);
      if (role === 'PRIMARY' && replace) body.replace_primary = true;
      try { await api.post('/assignments', body); ok++; } catch (e) { fails.push(e.message); }
    }
    setBusy(false);
    if (!fails.length) { toast(ok === 1 ? 'Gán camera thành công' : `Đã gán thành công ${ok} phân công camera`); setSel([]); setQ(''); }
    else toast(`Đã gán ${ok} phân công, ${fails.length} lỗi: ${fails[0]}`, 'warning');
    refresh();
  };
  const doUnassign = async () => {
    setBusy(true);
    try { await api.del(`/assignments/${unassign.id}`); toast('Bỏ gán thành công'); refresh(); } catch (e) { toast(`Bỏ gán thất bại: ${e.message}`, 'error'); }
    setBusy(false); setUnassign(null);
  };

  const topic = `atin_vms/workers/${node.code}/modules/${mods[0] || nodeMods[0] || 'PLATE'}/cameras`;
  const shownAssigned = assigned.filter((a) => !aq || `${a.camera_name} ${a.camera_code} ${a.service_code}`.toLowerCase().includes(aq.toLowerCase()));
  const cap = node.max_cameras != null ? `${assigned.length} / ${node.max_cameras} camera` : `${assigned.length} camera đang gán`;

  return (
    <LModal open onClose={onClose} size="2xl" icon={Link2} title="Phân công camera" description={`Danh sách gán camera cho ${node.name}`}
      footer={<LBtn onClick={onClose}>Đóng</LBtn>}>
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs dark:border-slate-800 dark:bg-slate-900/40">
        <span className="font-semibold text-slate-900 dark:text-slate-100">{orgName(node.organization_id) || 'Toàn hệ thống'}</span>
        <span className="text-slate-500 dark:text-slate-400">·</span><span className="font-mono">{cap}</span>
        <span className="text-slate-500 dark:text-slate-400">·</span><span className="text-slate-500 dark:text-slate-400">Node đảm nhiệm:</span>
        {nodeMods.length ? nodeMods.map((m) => <Chip key={m} className={moduleChipCls}>{m}</Chip>) : '—'}
        <span className="ml-auto inline-flex items-center gap-1.5 text-slate-500 dark:text-slate-400">Topic MQTT riêng của Node: <code className="font-mono text-2xs text-blue-700 dark:text-blue-300">{topic}</code>
          <button type="button" title="Sao chép" onClick={() => copyText(topic, toast)} className="rounded p-0.5 hover:bg-slate-200 dark:hover:bg-slate-800"><Copy size={12} /></button></span>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between"><LLabel className="!mb-0">1. Chọn Camera</LLabel>
            <span className="text-xs text-slate-500 dark:text-slate-400">Đã chọn {sel.length}{' · '}
              <button type="button" className="text-blue-700 dark:text-blue-300 hover:underline" onClick={() => setSel(filtered.map((c) => c.code))}>Chọn tất cả ({filtered.length})</button>{' · '}
              <button type="button" className="text-blue-700 dark:text-blue-300 hover:underline" onClick={() => setSel([])}>Bỏ chọn</button></span>
          </div>
          <LSearch value={q} onChange={setQ} placeholder="Tìm tên, mã camera, IP, doanh nghiệp hoặc nhập mã..." />
          <div className="grid grid-cols-2 gap-2">
            <LSelect value={org} onChange={setOrg}><option value="">Tất cả doanh nghiệp</option>{organizations.map((o) => <option key={o.id} value={String(o.id)}>{o.name}</option>)}</LSelect>
            <LSelect value={filter} onChange={setFilter}>
              <option value="all">Tất cả</option><option value="unassigned">Chưa gán node này</option><option value="ai">Có bật AI</option><option value="match">Khớp module Node</option>
            </LSelect>
          </div>
          {manualCode && <p className="m-0 text-2xs text-amber-700 dark:text-amber-300">Chưa chọn từ danh sách — bấm Gán sẽ dùng trực tiếp mã nhập tay: "{manualCode}".</p>}
          <div className="max-h-72 overflow-y-auto rounded-xl border border-slate-200 dark:border-slate-800">
            {camQ.isLoading ? <p className="p-4 text-center text-sm text-slate-500 dark:text-slate-400">Đang tải...</p>
              : !cameras.length ? <p className="p-4 text-center text-xs italic text-slate-500 dark:text-slate-400">Chưa có danh sách camera; bạn có thể nhập trực tiếp mã camera vào ô tìm kiếm phía trên.</p>
                : !filtered.length ? <p className="p-4 text-center text-xs italic text-slate-500 dark:text-slate-400">Không có camera nào khớp bộ lọc. Bạn có thể xóa bộ lọc hoặc bấm Gán để dùng mã vừa nhập.</p>
                  : filtered.map((c) => {
                    const here = assigned.filter((a) => a.camera_code === c.code).map((a) => a.service_code);
                    return (
                      <label key={c.id ?? c.code} className={clsx('flex cursor-pointer items-center gap-3 border-b border-slate-100 px-3 py-2 last:border-0 hover:bg-slate-50 dark:border-slate-800 dark:hover:bg-slate-800/40', sel.includes(c.code) && 'bg-blue-50/70 dark:bg-blue-950/30')}>
                        <input type="checkbox" className="h-4 w-4 accent-blue-600" checked={sel.includes(c.code)} onChange={() => toggle(sel, setSel, c.code)} />
                        <Camera size={14} className="shrink-0 text-slate-500 dark:text-slate-400" />
                        <div className="min-w-0 flex-1">
                          <div className="truncate text-sm font-semibold text-slate-900 dark:text-white">{c.name}</div>
                          <div className="truncate font-mono text-2xs text-slate-500 dark:text-slate-400">{c.code}{c.ip_address && ` · ${c.ip_address}`}{` · ${orgName(c.company_id ?? c.organization_id)}`}</div>
                        </div>
                        <div className="flex flex-wrap justify-end gap-1">
                          {(c.ai_modules || []).map((m) => <Chip key={m} className={moduleChipCls}>{m}</Chip>)}
                          {here.length > 0 && <Chip className="border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300">Đã gán: {here.join(', ')}</Chip>}
                        </div>
                      </label>
                    );
                  })}
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between"><LLabel className="!mb-0">2. Chọn Module AI / Dịch vụ</LLabel><span className="text-xs text-slate-500 dark:text-slate-400">Đã chọn {mods.length}</span></div>
          <div className="flex flex-wrap gap-1.5">
            {AI_MODULES.map((m) => (
              <button key={m} type="button" onClick={() => toggle(mods, setMods, m)}
                className={clsx('inline-flex items-center gap-1 rounded-lg border px-2 py-1 font-mono text-2xs font-semibold', mods.includes(m) ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300')}>
                {m}{nodeMods.includes(m) && <span className="rounded bg-emerald-500/20 px-1 text-2xs">Node</span>}
              </button>
            ))}
          </div>
          <LLabel className="!mb-0">Dịch vụ Media / NVR</LLabel>
          <div className="flex flex-wrap gap-1.5">
            {MEDIA_SERVICES.map((s) => (
              <button key={s.code} type="button" onClick={() => toggle(mods, setMods, s.code)} title={s.label}
                className={clsx('rounded-lg border px-2 py-1 text-2xs font-semibold', mods.includes(s.code) ? 'border-blue-600 bg-blue-600 text-white' : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300')}>{s.code} · {s.label}</button>
            ))}
          </div>
          <label className="block"><LLabel>Vai trò</LLabel>
            <LSelect value={role} onChange={setRole} disabled={shadowLocked}>{ROLES.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}</LSelect>
            <p className="mt-1 text-2xs text-slate-500 dark:text-slate-400">{shadowLocked ? 'Node đang ở chế độ SHADOW nên chỉ cho phép gán vai trò chạy thử.' : ROLES.find((r) => r.value === role)?.desc}</p></label>
          {role === 'PRIMARY' && <LCheck checked={replace} onChange={setReplace} className="!text-xs">Chuyển quyền PRIMARY nếu camera đang thuộc node khác</LCheck>}
          <div className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600 dark:bg-slate-900/60 dark:text-slate-300">
            Sẽ tạo {plan.out.length} phân công ({plan.cams} camera × {mods.length} module){plan.skipped > 0 && ` · Bỏ qua ${plan.skipped} đã tồn tại`}
          </div>
          <LBtn variant="primary" icon={Link2} loading={busy} onClick={submit}>{plan.out.length > 1 ? `Gán ${plan.out.length} phân công` : 'Gán Camera'}</LBtn>
        </div>
      </div>

      <div className="mt-5 flex flex-col gap-2">
        <div className="flex flex-wrap items-center justify-between gap-2"><span className="text-sm font-semibold text-slate-900 dark:text-white">Camera đã phân công trên Node này ({assigned.length})</span>
          <LSearch value={aq} onChange={setAq} placeholder="Lọc camera đã gán..." className="!w-64" /></div>
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full border-collapse">
            <thead><tr><th className={th}>Mã Camera</th><th className={th}>Module AI / Service</th><th className={th}>Vai trò</th><th className={th}>Epoch</th><th className={th}>Ngày gán</th><th className={clsx(th, 'text-right')}>Thao tác</th></tr></thead>
            <tbody>
              {shownAssigned.length === 0 ? (
                <tr><td colSpan={6} className="px-3 py-6 text-center text-xs italic text-slate-500 dark:text-slate-400">{assigned.length ? 'Không có phân công nào khớp bộ lọc hiện tại.' : 'Chưa có camera nào được gán'}</td></tr>
              ) : shownAssigned.map((a) => (
                <tr key={a.id}>
                  <td className={td}><div className="font-semibold">{a.camera_name || a.camera_code}</div><div className="font-mono text-2xs text-slate-500 dark:text-slate-400">{a.camera_code}</div></td>
                  <td className={td}><Chip className={moduleChipCls}>{a.service_code || '—'}</Chip></td>
                  <td className={td}><span className="font-semibold">{a.role}</span>{a.assigned_by && <span className="ml-1 text-slate-500 dark:text-slate-400">· {BY[String(a.assigned_by).toUpperCase()] ?? a.assigned_by}</span>}</td>
                  <td className={clsx(td, 'font-mono')}>{a.lease_epoch ?? '—'}</td>
                  <td className={td}>{fmtDateTime(a.assigned_at ?? a.created_at)}</td>
                  <td className={clsx(td, 'text-right')}><LBtn size="xs" variant="ghost" icon={Unlink} className="text-rose-700 dark:text-rose-300" onClick={() => setUnassign(a)}>Bỏ gán</LBtn></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <LConfirm open={!!unassign} title="Bỏ gán" description="Bạn có chắc muốn bỏ gán camera này?" loading={busy} onConfirm={doUnassign} onCancel={() => setUnassign(null)} />
    </LModal>
  );
}
