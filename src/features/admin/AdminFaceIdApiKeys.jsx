// /admin/faceid-api-keys — Quản lý API Key FaceID (chunk gốc: AdminFaceIdApiKeys).
import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { KeyRound, Plus, RefreshCw, Pencil, RotateCw, BookOpen, Trash2, Power } from 'lucide-react';
import { api, useApi, listOf } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { ConfirmDialog, useFlash } from './components/AdminKit';
import { LBtn, LSelect } from './components/AdminEdgeNodesUi';
import { SearchBox, TableBox, Th, Tr, Td, MsgRow } from './components/AdminDevicesUi';
import { useOrganizations } from './components/AdminLicensesData';
import { FaceIdStatus, FaceIdKeyFormModal, FaceIdOneTimeModal, FaceIdGuideModal } from './components/AdminFaceIdApiKeysParts';

export default function AdminFaceIdApiKeys() {
  const qc = useQueryClient();
  const [flash, flashNode] = useFlash();
  const [orgFilter, setOrgFilter] = useState('');
  const [q, setQ] = useState('');
  const [form, setForm] = useState(null); // null | { initial }
  const [oneTime, setOneTime] = useState(null);
  const [guide, setGuide] = useState(null);
  const [revoke, setRevoke] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const orgs = useOrganizations();
  const orgName = useMemo(() => Object.fromEntries(orgs.map((o) => [String(o.id), o.name])), [orgs]);
  const listQ = useApi('/smart-face/api-keys', orgFilter ? { organization_id: orgFilter } : undefined);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return listOf(listQ.data).filter((k) => {
      if (orgFilter && String(k.organization_id) !== String(orgFilter)) return false;
      if (t && !`${k.name || ''} ${k.key_prefix || ''} ${k.description || ''} ${orgName[String(k.organization_id)] || ''}`.toLowerCase().includes(t)) return false;
      return true;
    });
  }, [listQ.data, orgFilter, q, orgName]);

  const refresh = () => qc.invalidateQueries({ predicate: (x) => String(x.queryKey[0]).startsWith('/smart-face/api-keys') });

  const handleSaved = (saved) => {
    setForm(null);
    refresh();
    if (saved?.api_key) setOneTime(saved);
  };

  const handleRotate = async (item) => {
    setBusyId(item.id);
    try {
      const res = await api.post(`/smart-face/api-keys/${item.id}/rotate`, {});
      const data = res?.data && !Array.isArray(res.data) ? res.data : res;
      flash('Đã xoay vòng API Key thành công.');
      refresh();
      if (data?.api_key) setOneTime({ ...item, ...data });
    } catch (e) { flash(e?.body?.detail || e.message || 'Không thể xoay vòng API Key.', 'error'); } finally { setBusyId(null); }
  };

  const handleToggle = async (item) => {
    setBusyId(item.id);
    try {
      const next = String(item.status || 'active').toLowerCase() === 'active' ? 'disabled' : 'active';
      await api.patch(`/smart-face/api-keys/${item.id}`, { status: next, is_active: next === 'active' });
      flash(next === 'active' ? 'Đã kích hoạt lại API Key.' : 'Đã tạm tắt API Key.');
      refresh();
    } catch (e) { flash(e?.body?.detail || e.message || 'Không thể cập nhật trạng thái.', 'error'); } finally { setBusyId(null); }
  };

  const handleRevoke = async () => {
    if (!revoke) return;
    setBusyId(revoke.id);
    try {
      await api.del(`/smart-face/api-keys/${revoke.id}`);
      flash(`Đã thu hồi API Key "${revoke.name}".`);
      setRevoke(null);
      refresh();
    } catch (e) { flash(e?.body?.detail || e.message || 'Không thể thu hồi API Key.', 'error'); } finally { setBusyId(null); }
  };

  return (
    <div className="flex w-full flex-col gap-4 font-sans text-slate-900 dark:text-slate-100">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-brand" />
            <h1 className="m-0 text-lg font-bold text-slate-900 dark:text-white">API Key FaceID</h1>
          </div>
          <SearchBox value={q} onChange={setQ} placeholder="Tìm tên khóa, prefix, doanh nghiệp..." className="w-60" />
          <div className="w-56">
            <LSelect value={orgFilter} onChange={setOrgFilter}>
              <option value="">Tất cả doanh nghiệp</option>
              {orgs.map((o) => <option key={o.id} value={String(o.id)}>{o.name} (#{o.id})</option>)}
            </LSelect>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <LBtn size="sm" icon={RefreshCw} onClick={() => listQ.refetch()}>Làm mới</LBtn>
          <LBtn size="sm" variant="primary" icon={Plus} onClick={() => setForm({ initial: null })}>Tạo API Key</LBtn>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-[#0f172a]">
        <TableBox>
          <thead>
            <tr><Th>Tên khóa / Prefix</Th><Th>Doanh nghiệp</Th><Th>Phạm vi quyền</Th><Th>Giới hạn</Th><Th>Trạng thái</Th><Th>Hạn dùng</Th><Th align="right">Thao tác</Th></tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
            {listQ.isLoading ? <MsgRow colSpan={7}>Đang tải danh sách API Key...</MsgRow>
              : !rows.length ? <MsgRow colSpan={7}>Chưa có API Key FaceID nào. Nhấn “Tạo API Key” để khởi tạo.</MsgRow>
                : rows.map((k) => {
                  const oName = orgName[String(k.organization_id)] || `Tổ chức #${k.organization_id}`;
                  return (
                    <Tr key={k.id}>
                      <Td>
                        <div className="font-bold text-slate-900 dark:text-white">{k.name}</div>
                        <div className="font-mono text-xs text-slate-500 dark:text-slate-400">{k.key_prefix || k.prefix || 'fk_••••••••'}</div>
                      </Td>
                      <Td className="text-xs font-semibold">{oName}</Td>
                      <Td>
                        <div className="flex flex-wrap gap-1">
                          {(k.scopes || []).map((s) => <span key={s} className="rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-2xs text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300">{s}</span>)}
                        </div>
                      </Td>
                      <Td className="font-mono text-xs">{k.rate_limit_per_min || 300} req/m</Td>
                      <Td><FaceIdStatus status={k.status || (k.is_active === false ? 'disabled' : 'active')} /></Td>
                      <Td className="font-mono text-xs text-slate-500 dark:text-slate-400">{k.expires_at ? fmtDate(k.expires_at) : 'Không hết hạn'}</Td>
                      <Td align="right">
                        <div className="flex items-center justify-end gap-1">
                          <LBtn size="xs" icon={BookOpen} title="Hướng dẫn tích hợp" onClick={() => setGuide(k)} />
                          <LBtn size="xs" icon={Pencil} title="Chỉnh sửa" onClick={() => setForm({ initial: k })} />
                          <LBtn size="xs" icon={RotateCw} title="Xoay vòng khóa" disabled={busyId === k.id} onClick={() => handleRotate(k)} />
                          <LBtn size="xs" icon={Power} title="Bật/Tắt" disabled={busyId === k.id} onClick={() => handleToggle(k)} />
                          <LBtn size="xs" variant="danger" icon={Trash2} title="Thu hồi" disabled={busyId === k.id} onClick={() => setRevoke(k)} />
                        </div>
                      </Td>
                    </Tr>
                  );
                })}
          </tbody>
        </TableBox>
      </div>

      {form && (
        <FaceIdKeyFormModal
          initial={form.initial}
          defaultOrgId={orgFilter}
          organizations={orgs}
          onClose={() => setForm(null)}
          onSaved={handleSaved}
          toast={flash}
        />
      )}
      {oneTime && <FaceIdOneTimeModal item={oneTime} orgName={orgName[String(oneTime.organization_id)] || `Tổ chức #${oneTime.organization_id}`} toast={flash} onClose={() => setOneTime(null)} />}
      {guide && <FaceIdGuideModal item={guide} orgName={orgName[String(guide.organization_id)] || `Tổ chức #${guide.organization_id}`} toast={flash} onClose={() => setGuide(null)} />}
      <ConfirmDialog open={!!revoke} title="Thu hồi API Key" message={`Bạn có chắc muốn thu hồi vĩnh viễn khóa "${revoke?.name}"?`} confirmLabel="Thu hồi" loading={busyId === revoke?.id} onConfirm={handleRevoke} onClose={() => setRevoke(null)} />
      {flashNode}
    </div>
  );
}
