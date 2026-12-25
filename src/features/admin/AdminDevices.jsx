// Hạ tầng Camera & Thiết bị — quản lý camera của mọi tổ chức (Super Admin).
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Building2, CheckCircle2, Cpu, Eye, EyeOff, Pencil, Plus, RefreshCw, Trash2, XCircle } from 'lucide-react';
import { useApi, useApiMutation, listOf } from '@/lib/api';
import { ConfirmDialog, useFlash } from './components/AdminKit';
import { Btn, FieldLabel, MsgRow, Pager, Panel, SearchBox, SelectBox, TableBox, Td, Th, Tr } from './components/AdminDevicesUi';
import { AssignAiModal, CameraFormModal } from './components/AdminDevicesModals';
import { useOrganizations } from './components/AdminLicensesData';

const maskIp = (ip, port) => `${String(ip).split('.').map(() => '•••').join('.')}:${String(port).replace(/./g, '•')}`;
const maskStream = (s) => `${String(s).split('://')[0]}://••••••••`;

export default function AdminDevices() {
  const [search, setSearch] = useState('');
  const [org, setOrg] = useState('all');
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [hideSensitive, setHideSensitive] = useState(true);
  const [revealed, setRevealed] = useState(new Set());
  const [form, setForm] = useState(null); // {camera?}
  const [aiCam, setAiCam] = useState(null);
  const [del, setDel] = useState(null);
  const [flash, flashNode] = useFlash();

  const orgs = useOrganizations();
  const orgName = useMemo(() => Object.fromEntries(orgs.map((o) => [String(o.id), o.name])), [orgs]);
  const list = useApi('/cameras', { limit: pageSize, offset: (page - 1) * pageSize, organization_id: org === 'all' ? undefined : org, status: status === 'all' ? undefined : status, search: search.trim() || undefined });

  // Dữ liệu ghi không đổi theo tham số → lọc và phân trang thêm phía trình duyệt.
  const filtered = useMemo(() => listOf(list.data).filter((c) =>
    (org === 'all' || String(c.organization_id) === org)
    && (status === 'all' || String(c.status || 'ONLINE').toUpperCase() === status)
    && (!search.trim() || `${c.name} ${c.code} ${c.id} ${orgName[String(c.organization_id)] ?? ''}`.toLowerCase().includes(search.trim().toLowerCase()))), [list.data, org, status, search, orgName]);
  const rows = filtered.slice((page - 1) * pageSize, page * pageSize);

  const opts = { invalidate: ['/cameras'] };
  const create = useApiMutation('POST', '/cameras', opts);
  const update = useApiMutation('PUT', (v) => `/cameras/${v.id}`, opts);
  const remove = useApiMutation('DELETE', (v) => `/cameras/${v.id}`, opts);
  const saveAi = useApiMutation('PUT', (v) => `/cameras/${v.id}/ai-services`, opts);

  const submitForm = (body) => {
    const cam = form?.camera;
    const m = cam ? update : create;
    m.mutate(cam ? { id: cam.id, body } : body, {
      onSuccess: () => { flash(cam ? 'Đã cập nhật camera thành công!' : 'Đã tạo Camera thành công!'); setForm(null); },
      onError: (e) => flash(e.message || (cam ? 'Lỗi cập nhật camera' : 'Lỗi tạo camera'), 'error'),
    });
  };
  const reset = () => { setSearch(''); setOrg('all'); setStatus('all'); setPage(1); };
  const filterOn = search || org !== 'all' || status !== 'all';

  return (
    <div className="grid w-full grid-cols-12 gap-4 text-slate-900 dark:text-slate-100">
      <Panel className="col-span-12 flex flex-col gap-3">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-100 pb-3 dark:border-slate-800 lg:flex-row lg:items-end">
          <div className="flex flex-1 flex-wrap items-end gap-2">
            <FieldLabel label="Tìm kiếm" className="w-full sm:w-56">
              <SearchBox value={search} onChange={(v) => { setSearch(v); setPage(1); }} placeholder="Lọc camera theo tên, mã hoặc doanh nghiệp..." />
            </FieldLabel>
            <FieldLabel label="Tổ chức" className="w-48 sm:w-48">
              <SelectBox value={org} onChange={(v) => { setOrg(v); setPage(1); }} options={[{ value: 'all', label: 'Tất cả Tổ chức' }, ...orgs.map((o) => ({ value: String(o.id), label: o.name }))]} />
            </FieldLabel>
            <FieldLabel label="Trạng thái" className="w-36 sm:w-36">
              <SelectBox value={status} onChange={(v) => { setStatus(v); setPage(1); }} options={[{ value: 'all', label: 'Tất cả trạng thái' }, { value: 'ONLINE', label: 'Trực tuyến' }, { value: 'OFFLINE', label: 'Ngoại tuyến' }]} />
            </FieldLabel>
            {filterOn && <Btn variant="ghost" onClick={reset} title="Xóa bộ lọc">Xóa lọc</Btn>}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400">Hiển thị {rows.length} / {filtered.length} camera</span>
            <Btn icon={hideSensitive ? Eye : EyeOff} onClick={() => { setHideSensitive((h) => !h); setRevealed(new Set()); }}
              title={hideSensitive ? 'Hiện đường dẫn RTSP và thông tin mạng nhạy cảm của camera' : 'Ẩn đường dẫn RTSP và thông tin mạng nhạy cảm để bảo mật'}
              className={clsx(!hideSensitive && 'border-amber-500/40 bg-amber-500/10 text-amber-700 hover:bg-amber-500/15 dark:text-amber-300')}>
              <span className="hidden sm:inline">{hideSensitive ? 'Hiện thông tin nhạy cảm' : 'Ẩn thông tin nhạy cảm'}</span>
            </Btn>
            <Btn onClick={() => list.refetch()} disabled={list.isFetching}><RefreshCw className={clsx('h-3.5 w-3.5', list.isFetching && 'animate-spin')} /><span className="hidden sm:inline">Làm mới</span></Btn>
            <Btn variant="primary" icon={Plus} onClick={() => setForm({})}>Thêm Camera Mới</Btn>
          </div>
        </div>

        <TableBox>
          <thead><tr><Th>ID / Mã Camera</Th><Th>Tên Camera</Th><Th>Tổ chức</Th><Th>IP / Cổng</Th><Th>Trạng thái</Th><Th align="right">Hành động</Th></tr></thead>
          <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
            {list.isLoading ? <MsgRow colSpan={6}>Đang tải danh sách camera...</MsgRow>
              : list.error ? <MsgRow colSpan={6}>Không thể tải danh sách camera</MsgRow>
                : !rows.length ? <MsgRow colSpan={6}>Không tìm thấy camera phù hợp.</MsgRow>
                  : rows.map((c) => {
                    const key = String(c.id ?? c.code);
                    const show = !hideSensitive || revealed.has(key);
                    const online = String(c.status || 'ONLINE').toUpperCase() === 'ONLINE';
                    const name = orgName[String(c.organization_id)];
                    const stream = c.main_stream ? (show ? c.main_stream : maskStream(c.main_stream)) : '';
                    const ip = c.ip_address ? (show ? `${c.ip_address}:${c.rtsp_port || 554}` : maskIp(c.ip_address, c.rtsp_port || 554)) : '—';
                    return (
                      <Tr key={key}>
                        <Td className="font-mono text-xs font-bold text-slate-900 dark:text-slate-100"><div>#{c.id}</div><div className="font-mono text-2xs font-normal text-slate-500 dark:text-slate-400">{c.code}</div></Td>
                        <Td>
                          <div className="text-xs font-bold text-slate-900 dark:text-white">{c.name || c.code}</div>
                          {stream && <div className={clsx('max-w-48 truncate font-mono text-2xs text-slate-500 dark:text-slate-400', !show && 'select-none tracking-wider')} title={show ? stream : 'Thông tin nhạy cảm đang được ẩn để bảo vệ tài khoản và địa chỉ camera'}>{stream}</div>}
                        </Td>
                        <Td>{name
                          ? <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-300"><Building2 className="h-3 w-3" />{name}</span>
                          : <span className="text-xs italic text-slate-500 dark:text-slate-400">Tổ chức #{c.organization_id || '—'}</span>}</Td>
                        <Td className={clsx('font-mono text-xs text-slate-600 dark:text-slate-300', !show && c.ip_address && 'select-none tracking-wider')}>{ip}</Td>
                        <Td>
                          <span className={clsx('inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-bold', online ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-400' : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-400')}>
                            {online ? <CheckCircle2 className="h-3.5 w-3.5" /> : <XCircle className="h-3.5 w-3.5" />}{online ? 'Trực tuyến' : 'Ngoại tuyến'}
                          </span>
                        </Td>
                        <Td align="right">
                          <div className="flex items-center justify-end gap-1.5">
                            {hideSensitive && (c.main_stream || c.ip_address) && (
                              <Btn size="sm" aria-label={show ? 'Ẩn thông tin nhạy cảm của camera này' : 'Hiện thông tin nhạy cảm của camera này'} title={show ? 'Ẩn thông tin nhạy cảm của camera này' : 'Hiện thông tin nhạy cảm của camera này'}
                                className={clsx('text-2xs', show && 'border-amber-500/30 bg-amber-500/10 text-amber-700 dark:text-amber-300')}
                                onClick={() => setRevealed((p) => { const n = new Set(p); n.has(key) ? n.delete(key) : n.add(key); return n; })}>
                                {show ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                              </Btn>
                            )}
                            <Btn size="sm" icon={Cpu} className="text-2xs text-purple-700 hover:bg-purple-50 dark:text-purple-400" title="Gán phân hệ AI Module" onClick={() => setAiCam(c)}>Gán AI</Btn>
                            <Btn size="sm" className="text-2xs text-blue-700 hover:bg-blue-50 dark:text-blue-400" title="Chỉnh sửa" aria-label="Chỉnh sửa" onClick={() => setForm({ camera: c })}><Pencil className="h-3.5 w-3.5" /></Btn>
                            <Btn size="sm" className="text-2xs text-rose-700 hover:bg-rose-50 dark:text-rose-400" title="Xóa" aria-label="Xóa" onClick={() => setDel(c)}><Trash2 className="h-3.5 w-3.5" /></Btn>
                          </div>
                        </Td>
                      </Tr>
                    );
                  })}
          </tbody>
        </TableBox>
        <Pager page={page} pageSize={pageSize} total={filtered.length} unit="camera" onPage={setPage} onPageSize={(s) => { setPageSize(s); setPage(1); }} />
      </Panel>

      <CameraFormModal open={!!form} camera={form?.camera} orgs={orgs} saving={create.isPending || update.isPending} onClose={() => setForm(null)} onSubmit={submitForm} />
      <AssignAiModal camera={aiCam} saving={saveAi.isPending} onClose={() => setAiCam(null)}
        onSave={(body) => saveAi.mutate({ id: aiCam.id, body }, { onSuccess: () => { flash('Đã cập nhật AI Modules cho camera thành công!'); setAiCam(null); }, onError: () => flash('Lỗi lưu AI Modules', 'error') })} />
      <ConfirmDialog open={!!del} title="Xác nhận xóa Camera" loading={remove.isPending} onClose={() => setDel(null)}
        message={del && `Bạn có chắc chắn muốn xóa camera "${del.name || del.code}" (#${del.id}) không? Hành động này không thể hoàn tác.`}
        onConfirm={() => remove.mutate({ id: del.id }, { onSuccess: () => { flash('Đã xóa camera thành công!'); setDel(null); }, onError: () => flash('Lỗi xóa camera', 'error') })} />
      {flashNode}
    </div>
  );
}
