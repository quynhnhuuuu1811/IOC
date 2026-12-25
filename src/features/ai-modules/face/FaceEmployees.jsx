import { useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Users, Search, Building2, ScanFace, Download, Upload, CreditCard, Camera, RefreshCw, Plus, Pencil, Trash2, UserRound } from 'lucide-react';
import { useApi, useApiMutation, listOf, api } from '@/lib/api';
import {
  Panel, PanelTitle, FilterField, KInput, KSelect, Btn, TableWrap, Th, Tr, Td, EmptyRow, LoadingRow, TablePagination,
  PhotoThumb, ConfirmModal, useNotice, downloadCsv, errMsg, RowAction,
} from './ui';
import { PhotoSearchModal } from './PhotoSearchModal';
import { EmployeeFormModal } from './EmployeeFormModal';

const FACE_STATUS = [{ value: 'all', label: 'Tất cả' }, { value: 'registered', label: 'Đã có khuôn mặt' }, { value: 'unregistered', label: 'Chưa đăng ký' }];
const maskPhone = (p) => (p ? `••••••${String(p).slice(-3)}` : null);
const TEMPLATE = ['Mã nhân viên', 'Họ và tên', 'Phòng ban', 'Chức vụ', 'Số điện thoại', 'Email'];

/** Parse CSV đơn giản (dấu phẩy, có ngoặc kép). */
function parseCsv(text) {
  const rows = []; let row = []; let cur = ''; let q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cur += '"'; i++; } else if (c === '"') q = false; else cur += c; }
    else if (c === '"') q = true; else if (c === ',') { row.push(cur); cur = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += c;
  }
  if (cur || row.length) { row.push(cur); rows.push(row); }
  return rows.filter((r) => r.some((x) => x.trim()));
}

export default function FaceEmployees() {
  const [sp] = useSearchParams();
  const [q, setQ] = useState('');
  const [dept, setDept] = useState(sp.get('dep_id') ?? 'all');
  const [face, setFace] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [form, setForm] = useState(null);
  const [del, setDel] = useState(null);
  const [photo, setPhoto] = useState(false);
  const [matches, setMatches] = useState(null);
  const [notice, notify] = useNotice();
  const fileRef = useRef(null);

  const depts = listOf(useApi('/smart-face/departments').data);
  // Lấy toàn bộ (limit=500) rồi lọc/phân trang phía trình duyệt — dữ liệu ghi sẵn không đổi theo offset.
  const list = useApi('/smart-face/employees', { limit: 500 });
  const remove = useApiMutation('DELETE', (e) => `/smart-face/employees/${e.id}`, { invalidate: ['/smart-face/employees', '/smart-face/departments'] });

  const all = useMemo(() => listOf(list.data).filter((e) => {
    if (Number(e.person_type) === 2) return false;
    if (matches && !matches.includes(e.id)) return false;
    if (dept !== 'all' && String(e.department_id) !== dept) return false;
    if (face === 'registered' && !e.face_registered) return false;
    if (face === 'unregistered' && e.face_registered) return false;
    const s = q.trim().toLowerCase();
    return !s || `${e.code} ${e.full_name} ${e.name} ${e.phone_number}`.toLowerCase().includes(s);
  }), [list.data, dept, face, q, matches]);
  const rows = all.slice((page - 1) * pageSize, page * pageSize);
  const first = (fn) => (v) => { fn(v); setPage(1); };
  const deptName = (e) => e.department_name || depts.find((d) => Number(d.id) === Number(e.department_id))?.name || '—';

  const exportCsv = () => downloadCsv(`danh-sach-nhan-vien-${Date.now()}.csv`, ['STT', 'Mã NV', 'Họ tên', 'Phòng ban', 'Chức vụ', 'Số điện thoại', 'Email', 'Trạng thái khuôn mặt'],
    all.map((e, i) => [i + 1, e.code, e.full_name ?? e.name, deptName(e), e.position, e.phone_number, e.email, e.face_registered ? 'Đã đăng ký' : 'Chưa có dữ liệu']));

  const importFile = async (file) => {
    if (!file) return;
    if (!/\.csv$/i.test(file.name)) { notify('Vui lòng chọn file CSV hoặc Excel (.xlsx/.xls).', 'error'); return; }
    try {
      const [head, ...data] = parseCsv(await file.text());
      if (!data.length) { notify('File không có dữ liệu.', 'error'); return; }
      const idx = (name) => head.findIndex((h) => h.trim().toLowerCase() === name.toLowerCase());
      let ok = 0;
      for (const r of data) {
        const code = r[idx('Mã nhân viên')]?.trim(); const full_name = r[idx('Họ và tên')]?.trim();
        if (!code || !full_name) continue;
        const dep = depts.find((d) => d.name === r[idx('Phòng ban')]?.trim());
        await api.post('/smart-face/employees', { code, user_code: code, full_name, name: full_name, department_id: dep?.id ?? null, department_name: dep?.name ?? null,
          position: r[idx('Chức vụ')] || null, phone_number: r[idx('Số điện thoại')] || null, email: r[idx('Email')] || null, person_type: 1, status: 1, face_registered: false });
        ok++;
      }
      list.refetch();
      notify(ok ? `Upload thành công ${ok}/${data.length} bản ghi.` : `Upload thành công 0/${data.length} bản ghi. Kiểm tra lại file.`, ok ? 'success' : 'error');
    } catch { notify('Đọc file thất bại.', 'error'); }
  };

  return (
    <Panel>
      <div className="flex flex-col gap-4 border-b border-line pb-4">
        <PanelTitle icon={Users} title="Danh Sách Nhân Viên" iconClass="text-sky-700 dark:text-sky-400" />
        <div className="grid grid-cols-1 items-end gap-4 sm:grid-cols-3">
          <FilterField icon={Search} label="Tìm kiếm" iconClass="text-sky-700"><KInput value={q} onChange={first(setQ)} placeholder="Tìm theo tên, mã nhân viên, SĐT..." /></FilterField>
          <FilterField icon={Building2} label="Phòng ban" iconClass="text-sky-700">
            <KSelect value={dept} onChange={first(setDept)} options={[{ value: 'all', label: 'Tất cả phòng ban' }, ...depts.map((d) => ({ value: String(d.id), label: d.name }))]} />
          </FilterField>
          <FilterField icon={ScanFace} label="Trạng thái khuôn mặt" iconClass="text-sky-700"><KSelect value={face} onChange={first(setFace)} options={FACE_STATUS} /></FilterField>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <Btn icon={Download} onClick={() => downloadCsv('mau-nhap-nhan-vien.csv', TEMPLATE, [['NV001', 'Nguyễn Văn A', depts[0]?.name ?? 'Hành chính', 'Nhân viên', '0901234567', 'a@company.com']])} title="Tải file mẫu nhập nhân viên">Tải mẫu</Btn>
          <Btn icon={Upload} onClick={() => fileRef.current?.click()} title="Nhập nhân viên hàng loạt từ file CSV (Excel)">Nhập Excel/CSV</Btn>
          <input ref={fileRef} type="file" accept=".csv,.xlsx,.xls" className="hidden" onChange={(e) => { importFile(e.target.files?.[0]); e.target.value = ''; }} />
          <Btn icon={Download} onClick={exportCsv} disabled={!all.length}>Xuất Excel</Btn>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Btn icon={CreditCard} disabled title="Chưa kết nối">Quét CCCD<span className="inline-flex items-center rounded-full bg-slate-200 px-1.5 text-2xs font-medium text-slate-600 dark:text-slate-300 dark:bg-slate-700">Chưa kết nối</span></Btn>
          {matches ? <Btn variant="soft" icon={Camera} onClick={() => setMatches(null)}>Bỏ tìm theo ảnh</Btn>
            : <Btn icon={Camera} onClick={() => setPhoto(true)} title="Tìm nhân viên bằng ảnh khuôn mặt">Tìm theo ảnh</Btn>}
          <Btn icon={RefreshCw} onClick={() => list.refetch()}>Làm mới</Btn>
          <Btn variant="primary" icon={Plus} onClick={() => setForm({})}>Thêm nhân viên</Btn>
        </div>
      </div>

      <TableWrap>
        <thead><tr>
          <Th align="center">STT</Th><Th>Mã NV</Th><Th>Họ và tên</Th><Th>Phòng ban</Th><Th>Chức vụ</Th><Th align="center">SĐT</Th><Th>Email</Th>
          <Th align="center">Trạng thái nhận diện</Th><Th align="center">Hành động</Th>
        </tr></thead>
        <tbody>
          {list.isLoading ? <LoadingRow colSpan={9} /> : rows.length === 0 ? (
            <EmptyRow colSpan={9} icon={Users} title="Chưa có nhân viên" description="Thử điều chỉnh bộ lọc hoặc thêm nhân viên mới." />
          ) : rows.map((e, i) => (
            <Tr key={e.id}>
              <Td align="center" className="text-xs">{(page - 1) * pageSize + i + 1}</Td>
              <Td className="font-mono text-xs font-medium">{e.code ?? '—'}</Td>
              <Td className="min-w-[200px]"><div className="flex items-center gap-2.5">
                {e.snapshot_url ? <PhotoThumb src={e.snapshot_url} alt={e.full_name ?? e.name} round className="h-8 w-8" title={`${e.code ? `${e.code} - ` : ''}${e.full_name ?? ''}`} />
                  : <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-100 dark:border-slate-700 dark:bg-slate-800"><UserRound size={15} className="text-slate-500 dark:text-slate-400" /></div>}
                <strong className="truncate text-xs font-bold text-slate-900 dark:text-ink">{e.full_name ?? e.name ?? '—'}</strong>
              </div></Td>
              <Td className="min-w-[140px] text-xs text-ink-soft">{deptName(e)}</Td>
              <Td className="min-w-[120px] text-xs text-ink-soft">{e.position ?? '—'}</Td>
              <Td align="center" className="w-[120px] font-mono text-xs text-ink-soft">{maskPhone(e.phone_number) ?? <span className="text-slate-500 dark:text-slate-400">—</span>}</Td>
              <Td className="w-[180px] text-xs text-ink-soft">{e.email ? <span className="block max-w-[170px] truncate" title={e.email}>{e.email}</span> : <div className="text-center text-slate-500 dark:text-slate-400">—</div>}</Td>
              <Td align="center" className="w-[140px]">
                <span className={`inline-flex items-center justify-center whitespace-nowrap rounded-full border px-2.5 py-1 text-xs font-semibold ${e.face_registered
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/20 dark:bg-emerald-500/15 dark:text-emerald-400'
                  : 'border-slate-200 bg-slate-100 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400'}`}>{e.face_registered ? '✓ Đã đăng ký' : 'Chưa có dữ liệu'}</span>
              </Td>
              <Td align="center" className="w-[80px]"><div className="flex items-center justify-center gap-1.5">
                <RowAction icon={Pencil} title="Sửa" onClick={() => setForm(e)} />
                <RowAction icon={Trash2} title="Xóa" tone="red" onClick={() => setDel(e)} />
              </div></Td>
            </Tr>
          ))}
        </tbody>
      </TableWrap>
      <TablePagination page={page} pageSize={pageSize} total={all.length} onChange={setPage} onPageSize={(s) => { setPageSize(s); setPage(1); }} unit="nhân viên" />

      {form && <EmployeeFormModal employee={form.id ? form : null} depts={depts} onClose={() => setForm(null)} notify={notify} />}
      <ConfirmModal open={!!del} title="Xác nhận xóa" message={`Xóa nhân viên "${del?.full_name ?? del?.name}" (${del?.code})?`} loading={remove.isPending} onClose={() => setDel(null)}
        onConfirm={() => remove.mutate(del, { onSuccess: () => { notify('Đã xóa nhân viên thành công.'); setDel(null); }, onError: (e) => notify(errMsg(e, 'Xóa thất bại'), 'error') })} />
      <PhotoSearchModal open={photo} onClose={() => setPhoto(false)} endpoint="/smart-face/employees/search-by-face" title="Tìm nhân viên bằng ảnh"
        subtitle="Tải lên ảnh khuôn mặt để tìm nhân viên đã đăng ký khuôn mặt"
        onResult={(r) => { setMatches(r.map((x) => x.id ?? x.employee_id)); setPage(1); notify(`Tìm thấy ${r.length} nhân viên khớp khuôn mặt`); }} />
      {notice}
    </Panel>
  );
}
