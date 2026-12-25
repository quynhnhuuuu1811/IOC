import { useEffect, useMemo, useState } from 'react';
import { Building2, Layers, Pencil, Plus, Save, Trash2, WandSparkles } from 'lucide-react';
import { useQueryClient } from '@tanstack/react-query';
import { api } from '@/lib/api';
import {
  Button, ConfirmDialog, Dialog, FormAlert, FormField, Input, Panel, PanelHeader, ResetFilterButton, SearchInput, Select, StatusBadge,
  Table, TableMessage, TablePagination, TBody, Td, Th, THead, toast, Tr,
} from '../components/ui';
import { P, errMsg, useDepartments, useOrgId, useOrgs } from '../data';
import { codeFromName, includesText, STATUS_OPTIONS } from '../lib';

const STATUS_FILTER = [{ value: 'all', label: 'Tất cả trạng thái' }, ...STATUS_OPTIONS];
const invalidateDepts = (qc) => qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith(P.depts) });

export default function DepartmentsTab() {
  const orgId = useOrgId();
  const orgs = useOrgs();
  const depts = useDepartments(orgId);
  const qc = useQueryClient();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [editing, setEditing] = useState(undefined); // undefined = đóng, null = thêm mới
  const [del, setDel] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const org = orgs.items.find((o) => String(o.id) === String(orgId));

  const rows = useMemo(() => depts.items.filter((d) => {
    const inactive = ['inactive', 'paused'].includes(String(d.status || 'active').toLowerCase()) || d.is_active === false;
    return (status === 'all' || (status === 'inactive') === inactive) && includesText([d.code, d.name], q);
  }), [depts.items, q, status]);
  const pages = Math.max(1, Math.ceil(rows.length / limit));
  const cur = Math.min(page, pages);
  const pageRows = rows.slice((cur - 1) * limit, cur * limit);

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      await api.del(`${P.depts}/${del.id}`);
      toast('Xóa phòng ban thành công'); setDel(null); invalidateDepts(qc);
    } catch (e) { toast(errMsg(e, 'Xóa phòng ban thất bại'), 'error'); } finally { setDeleting(false); }
  };

  return (
    <Panel>
      <PanelHeader icon={Layers} title="Quản lý Phòng ban"
        actions={<Button className="w-full justify-center sm:w-auto" onClick={() => setEditing(null)}><Plus size={16} /><span>Thêm phòng ban</span></Button>} />
      <div className="relative z-20 flex min-w-0 flex-wrap items-center justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
        <div className="flex w-full min-w-0 flex-1 flex-wrap items-center gap-3 sm:w-auto">
          <SearchInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Tìm theo tên, mã phòng ban, mô tả..." />
          <div className="w-full shrink-0 sm:w-48"><Select value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={STATUS_FILTER} title="Trạng thái" /></div>
          {(q || status !== 'all') && <ResetFilterButton onClick={() => { setQ(''); setStatus('all'); setPage(1); }} />}
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700 dark:border-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
          <Building2 size={15} /><span>Đơn vị: {org?.name ?? (orgId ? `Công ty #${orgId}` : 'Công ty hiện tại')}</span>
        </div>
      </div>
      {depts.error && <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs font-semibold text-rose-700 dark:text-rose-400">Không tải được danh sách phòng ban</div>}
      <Table>
        <THead><Th>Mã</Th><Th>Tên phòng ban</Th><Th>Trạng thái</Th><Th align="right">Hành động</Th></THead>
        <TBody>
          {depts.isLoading ? <TableMessage colSpan={4}>Đang tải phòng ban...</TableMessage>
            : rows.length === 0 ? <TableMessage colSpan={4}>Đơn vị này chưa có phòng ban</TableMessage>
              : pageRows.map((d) => (
                <Tr key={d.id}>
                  <Td><code className="rounded border border-slate-200 bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-blue-700 dark:border-slate-700 dark:bg-slate-800 dark:text-blue-400">{d.code}</code></Td>
                  <Td className="font-bold text-slate-900 dark:text-slate-100">{d.name}</Td>
                  <Td><StatusBadge status={d.status} /></Td>
                  <Td align="right">
                    <div className="flex items-center justify-end gap-1">
                      <Button variant="ghost" size="sm" iconOnly title="Sửa" aria-label="Sửa" onClick={() => setEditing(d)} className="text-slate-600 hover:text-blue-700 dark:text-slate-400 dark:hover:text-blue-400"><Pencil size={15} /></Button>
                      <Button variant="ghost" size="sm" iconOnly title="Xóa" aria-label="Xóa" onClick={() => setDel(d)} className="text-slate-600 hover:text-rose-700 dark:text-slate-400 dark:hover:text-rose-400"><Trash2 size={15} /></Button>
                    </div>
                  </Td>
                </Tr>
              ))}
        </TBody>
      </Table>
      {!depts.isLoading && <TablePagination page={cur} limit={limit} total={rows.length} onPageChange={setPage} onLimitChange={(n) => { setLimit(n); setPage(1); }} unit="phòng ban" />}
      <DepartmentModal open={editing !== undefined} dept={editing} orgId={orgId} orgName={org?.name} existing={depts.items}
        onClose={() => setEditing(undefined)} onSaved={() => { setEditing(undefined); invalidateDepts(qc); }} />
      <ConfirmDialog open={!!del} description="Bạn có chắc chắn muốn xóa phòng ban này?" loading={deleting} onConfirm={confirmDelete} onClose={() => setDel(null)} />
    </Panel>
  );
}

function DepartmentModal({ open, dept, orgId, orgName, existing, onClose, onSaved }) {
  const [form, setForm] = useState({ code: '', name: '', status: 'active' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (open) { setForm({ code: dept?.code ?? '', name: dept?.name ?? '', status: dept?.status ?? 'active' }); setErrors({}); }
  }, [open, dept]);
  const set = (k) => (e) => { const v = e?.target ? e.target.value : e; setForm((f) => ({ ...f, [k]: v })); setErrors((x) => ({ ...x, [k]: null })); };

  const submit = async (e) => {
    e.preventDefault();
    const name = form.name.trim(); const code = form.code.trim(); const er = {};
    if (!name) er.name = 'Vui lòng nhập tên phòng ban.';
    else if (name.length > 255) er.name = `Tên phòng ban không được vượt quá 255 ký tự (hiện tại ${name.length}/255).`;
    if (!code) er.code = 'Vui lòng nhập mã phòng ban.';
    else if (code.length > 50) er.code = `Mã phòng ban không được vượt quá 50 ký tự (hiện tại ${code.length}/50).`;
    else if (existing.some((d) => d.id !== dept?.id && String(d.code).toLowerCase() === code.toLowerCase())) er.code = 'Mã phòng ban đã tồn tại trong đơn vị.';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    try {
      const body = { organization_id: Number(orgId), code, name, parent_id: dept?.parent_id ?? null, manager_id: dept?.manager_id ?? null, status: form.status };
      if (dept) await api.patch(`${P.depts}/${dept.id}`, body); else await api.post(P.depts, body);
      toast(dept ? 'Cập nhật phòng ban thành công' : 'Thêm phòng ban thành công');
      onSaved();
    } catch (err) {
      const msg = errMsg(err, dept ? 'Cập nhật phòng ban thất bại.' : 'Thêm phòng ban thất bại.');
      if (err?.status === 409) setErrors({ code: 'Mã phòng ban đã tồn tại trong đơn vị.' }); else setErrors({ general: msg });
      toast(msg, 'error');
    } finally { setSaving(false); }
  };

  return (
    <Dialog open={open} onClose={onClose} busy={saving} icon={<Layers size={20} />}
      title={dept ? 'Chỉnh sửa phòng ban' : 'Thêm phòng ban'} description={dept ? 'Cập nhật thông tin phòng ban' : 'Tạo phòng ban mới cho đơn vị'}
      footer={<>
        <Button variant="secondary" onClick={onClose}>Hủy</Button>
        <Button type="submit" form="dept-form" loading={saving}>{!saving && <Save size={15} />}<span>{saving ? 'Đang lưu...' : dept ? 'Lưu' : 'Tạo Phòng ban'}</span></Button>
      </>}>
      <form id="dept-form" noValidate onSubmit={submit} className="flex flex-col gap-4">
        <FormAlert>{errors.general}</FormAlert>
        <FormField label="Đơn vị">
          <div className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-2 text-xs font-bold text-slate-900 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100">{orgName || 'Đơn vị hiện tại'}</div>
        </FormField>
        <FormField label="Tên phòng ban" required error={errors.name}>
          <Input value={form.name} onChange={set('name')} placeholder="Nhập tên phòng ban..." error={!!errors.name} autoFocus />
        </FormField>
        <FormField label="Mã phòng ban" required error={errors.code}>
          <div className="relative flex items-center">
            <Input value={form.code} onChange={set('code')} placeholder="Nhập mã phòng ban..." error={!!errors.code} className="pr-9" />
            <button type="button" title="Tạo mã tự động từ tên" aria-label="Tạo mã tự động từ tên" onClick={() => set('code')(codeFromName(form.name))}
              className="absolute right-2 rounded p-1 text-blue-700 dark:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-500/10"><WandSparkles size={15} /></button>
          </div>
        </FormField>
        <FormField label="Trạng thái"><Select value={form.status} onChange={set('status')} options={STATUS_OPTIONS} /></FormField>
      </form>
    </Dialog>
  );
}
