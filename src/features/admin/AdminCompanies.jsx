// /admin/companies — Quản lý Tổ chức / Doanh nghiệp (chunk gốc: AdminCompanies).
import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Building2, Plus, Pencil, Settings, Trash2, RefreshCw } from 'lucide-react';
import { api, useApi, listOf } from '@/lib/api';
import { fmtDate } from '@/lib/format';
import { ConfirmDialog, useFlash } from './components/AdminKit';
import { Panel, FilterField, LSearch, LSelect, LButton, LModal, LInput, ActionBtn, StatusPill, LTable, THead, Th, TBody, Tr, Td, MessageRow, Pager } from './components/AdminUsersUi';
import { CompanySettingsModal } from './components/AdminCompaniesSettings';

function CompanyFormModal({ company, onClose, onSaved, flash }) {
  const editing = !!company?.id;
  const [name, setName] = useState(company?.name || '');
  const [code, setCode] = useState(company?.code || '');
  const [address, setAddress] = useState(company?.address || '');
  const [phone, setPhone] = useState(company?.phone || '');
  const [email, setEmail] = useState(company?.email || '');
  const [status, setStatus] = useState(company?.status === 'inactive' || company?.is_active === false ? 'inactive' : 'active');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const submit = async () => {
    if (!name.trim()) return setErr('Vui lòng nhập tên tổ chức.');
    setErr(''); setSaving(true);
    try {
      const body = { name: name.trim(), code: code.trim() || undefined, address: address.trim() || undefined, phone: phone.trim() || undefined, email: email.trim() || undefined, is_active: status === 'active', status };
      if (editing) await api.patch(`/user-management/organizations/${company.id}`, body);
      else await api.post('/user-management/organizations', body);
      flash(editing ? 'Đã cập nhật thông tin tổ chức.' : 'Đã tạo tổ chức mới thành công.');
      onSaved();
    } catch (e) { setErr(e?.body?.detail || e.message || 'Không thể lưu thông tin tổ chức.'); } finally { setSaving(false); }
  };

  return (
    <LModal open onClose={onClose} title={editing ? `Chỉnh sửa tổ chức: ${company.name}` : 'Thêm tổ chức mới'}
      footer={<><LButton variant="secondary" onClick={onClose}>Hủy</LButton><LButton variant="primary" loading={saving} onClick={submit}>{editing ? 'Lưu thay đổi' : 'Tạo tổ chức'}</LButton></>}>
      <div className="flex flex-col gap-3">
        {err && <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">{err}</div>}
        <FilterField label="Tên tổ chức / Doanh nghiệp" required><LInput value={name} onChange={(e) => setName(e.target.value)} placeholder="VD: Công ty TNHH ATIN HCM" /></FilterField>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FilterField label="Mã tổ chức"><LInput value={code} onChange={(e) => setCode(e.target.value)} placeholder="VD: ATIN_HCM" /></FilterField>
          <FilterField label="Trạng thái">
            <LSelect value={status} onChange={setStatus} options={[{ value: 'active', label: 'Đang hoạt động' }, { value: 'inactive', label: 'Ngừng hoạt động' }]} />
          </FilterField>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FilterField label="Số điện thoại"><LInput value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="028..." /></FilterField>
          <FilterField label="Email liên hệ"><LInput type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="contact@company.vn" /></FilterField>
        </div>
        <FilterField label="Địa chỉ"><LInput value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Địa chỉ trụ sở..." /></FilterField>
      </div>
    </LModal>
  );
}

export default function AdminCompanies() {
  const qc = useQueryClient();
  const [flash, flashNode] = useFlash();
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);
  const [editing, setEditing] = useState(null);
  const [settingsFor, setSettingsFor] = useState(null);
  const [del, setDel] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const listQ = useApi('/user-management/organizations', { page: 1, page_size: 100, include_deleted: false });
  const all = listOf(listQ.data);

  const filtered = useMemo(() => {
    const t = q.trim().toLowerCase();
    return all.filter((o) => {
      const active = !(o.status === 'inactive' || o.is_active === false);
      if (status !== 'all' && (status === 'active') !== active) return false;
      if (t && !`${o.name || ''} ${o.code || ''} ${o.email || ''} ${o.address || ''}`.toLowerCase().includes(t)) return false;
      return true;
    });
  }, [all, q, status]);

  const rows = filtered.slice((page - 1) * size, page * size);
  const refresh = () => qc.invalidateQueries({ predicate: (x) => String(x.queryKey[0]).startsWith('/user-management/organizations') });

  const doDelete = async () => {
    setDeleting(true);
    try {
      await api.del(`/user-management/organizations/${del.id}`);
      flash(`Đã xóa tổ chức "${del.name}".`);
      setDel(null);
      refresh();
    } catch (e) { flash(e?.body?.detail || e.message || 'Lỗi xóa tổ chức', 'error'); } finally { setDeleting(false); }
  };

  return (
    <div className="grid w-full grid-cols-12 gap-4 font-sans text-slate-900 dark:text-slate-100">
      <Panel className="col-span-12">
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800">
          <div className="flex flex-1 flex-wrap items-end gap-2">
            <FilterField label="Tìm kiếm" className="w-full sm:w-64">
              <LSearch value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Tìm tên, mã, email tổ chức..." />
            </FilterField>
            <FilterField label="Trạng thái" className="w-44">
              <LSelect value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={[{ value: 'all', label: 'Tất cả trạng thái' }, { value: 'active', label: 'Đang hoạt động' }, { value: 'inactive', label: 'Ngừng hoạt động' }]} />
            </FilterField>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Hiển thị {rows.length} / {filtered.length} tổ chức</span>
            <LButton variant="secondary" icon={RefreshCw} onClick={() => listQ.refetch()}>Làm mới</LButton>
            <LButton variant="primary" icon={Plus} onClick={() => setEditing({})}>Thêm tổ chức</LButton>
          </div>
        </div>

        <LTable>
          <THead>
            <Th>ID</Th><Th>Tên tổ chức</Th><Th>Mã</Th><Th>Liên hệ</Th><Th>Trạng thái</Th><Th>Ngày tạo</Th><Th align="right">Thao tác</Th>
          </THead>
          <TBody>
            {listQ.isLoading ? <MessageRow colSpan={7}>Đang tải danh sách tổ chức...</MessageRow>
              : !rows.length ? <MessageRow colSpan={7}>Không có tổ chức nào phù hợp.</MessageRow>
                : rows.map((o) => {
                  const active = !(o.status === 'inactive' || o.is_active === false);
                  return (
                    <Tr key={o.id}>
                      <Td className="font-mono text-xs font-bold text-slate-500 dark:text-slate-400">#{o.id}</Td>
                      <Td>
                        <div className="flex items-center gap-2">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-sky-700 dark:text-sky-400 dark:bg-blue-950/60"><Building2 size={15} /></span>
                          <div className="min-w-0">
                            <div className="truncate font-bold text-slate-900 dark:text-white">{o.name}</div>
                            {o.address && <div className="max-w-xs truncate text-xs text-slate-500 dark:text-slate-400">{o.address}</div>}
                          </div>
                        </div>
                      </Td>
                      <Td className="font-mono text-xs text-slate-600 dark:text-slate-300">{o.code || '—'}</Td>
                      <Td className="text-xs text-slate-600 dark:text-slate-300">
                        <div>{o.email || '—'}</div>
                        {o.phone && <div className="font-mono text-slate-500 dark:text-slate-400">{o.phone}</div>}
                      </Td>
                      <Td><StatusPill active={active} /></Td>
                      <Td className="font-mono text-xs text-slate-500 dark:text-slate-400">{o.created_at ? fmtDate(o.created_at) : '—'}</Td>
                      <Td align="right">
                        <div className="flex items-center justify-end gap-1">
                          <ActionBtn icon={Settings} title="Cấu hình tổ chức" onClick={() => setSettingsFor(o)} />
                          <ActionBtn icon={Pencil} title="Chỉnh sửa" onClick={() => setEditing(o)} />
                          <ActionBtn icon={Trash2} title="Xóa" danger onClick={() => setDel(o)} />
                        </div>
                      </Td>
                    </Tr>
                  );
                })}
          </TBody>
        </LTable>

        <Pager page={page} pageSize={size} total={filtered.length} onPage={setPage} onPageSize={(s) => { setSize(s); setPage(1); }} />
      </Panel>

      {editing && <CompanyFormModal company={editing} onClose={() => setEditing(null)} onSaved={() => { setEditing(null); refresh(); }} flash={flash} />}
      {settingsFor && <CompanySettingsModal company={settingsFor} platform onClose={() => setSettingsFor(null)} onSaved={refresh} flash={flash} />}
      <ConfirmDialog open={!!del} title="Xóa tổ chức" message={`Bạn có chắc muốn xóa tổ chức "${del?.name}"?`} loading={deleting} onConfirm={doDelete} onClose={() => setDel(null)} />
      {flashNode}
    </div>
  );
}
