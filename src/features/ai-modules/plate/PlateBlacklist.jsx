// Danh sách biển số (Blacklist / Whitelist) (bản gốc: PlateBlacklist).
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { ShieldAlert, Shield, Car, Tag, Search, RefreshCw, FileUp, Download, Plus, AlertCircle, Save, ShieldCheck, Ban, Pencil, Trash2, X } from 'lucide-react';
import { api, useApi, listOf, totalOf } from '@/lib/api';
import { Panel, PanelTitle, Field, TextInput, SelectBox, Btn, TableWrap, THead, Th, TBody, Tr, Td, EmptyRow, LoadingBlock, ErrorBlock, Pagination } from '../components/kit';
import { Dialog, ConfirmDialog } from '../components/overlays';
import { dDate, dTime, exportCsv } from '../components/history';

const EMPTY = { list_type: 'blacklist', license_plate_text: '', vehicle_type: 'all', reason: '', note: '', is_active: true };
const VT = { CAR: 'Ô tô', BIKE: 'Xe máy', MOTORCYCLE: 'Xe máy', MOTORBIKE: 'Xe máy', TRUCK: 'Xe tải', BUS: 'Xe bus' };
const vt = (v) => { const k = String(v || '').trim().toUpperCase(); return k ? VT[k] || v : '—'; };
const when = (v) => (v ? `${dDate(v)} ${dTime(v)}` : '-');

const LABEL = 'text-[12px] font-semibold tracking-wide text-slate-500 dark:text-slate-400';
const FIELD = 'h-9 w-full rounded-lg border border-slate-200 bg-slate-50 px-3 text-[13px] text-slate-800 transition-all focus:border-blue-500 focus:bg-white focus:outline-none focus:ring-[3px] focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-800/80 dark:text-slate-100 dark:focus:bg-slate-900';

export default function PlateBlacklist() {
  const [listType, setListType] = useState('all');
  const [vtype, setVtype] = useState('all');
  const [active, setActive] = useState('true');
  const [input, setInput] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState({ limit: 20, offset: 0 });
  const [form, setForm] = useState(null); // { editing, data }
  const [formErr, setFormErr] = useState(null);
  const [saving, setSaving] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [importTarget, setImportTarget] = useState('blacklist');
  const [del, setDel] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [msg, setMsg] = useState(null);
  const plateRef = useRef(null);

  useEffect(() => { const t = setTimeout(() => { if (input.trim() !== q) { setQ(input.trim()); setPage((p) => ({ ...p, offset: 0 })); } }, 350); return () => clearTimeout(t); }, [input]); // eslint-disable-line react-hooks/exhaustive-deps

  const params = { limit: page.limit, offset: page.offset, list_type: listType, ...(vtype !== 'all' && { vehicle_type: vtype }), ...(q && { q }), ...(active !== 'all' && { is_active: active }) };
  const query = useApi('/ai-services/PLATE/lists', params);
  const s = q.toLowerCase();
  const rows = listOf(query.data).filter((r) => (listType === 'all' || r.list_type === listType)
    && (vtype === 'all' || String(r.vehicle_type || '').toUpperCase() === vtype)
    && (active === 'all' || String(r.is_active !== false) === active)
    && (!s || `${r.license_plate_text} ${r.reason ?? ''} ${r.note ?? ''}`.toLowerCase().includes(s)));
  const total = rows.length !== listOf(query.data).length ? rows.length : totalOf(query.data);
  const reset0 = (fn) => (v) => { fn(v); setPage((p) => ({ ...p, offset: 0 })); };

  const resetAll = () => { setListType('all'); setVtype('all'); setActive('true'); setInput(''); setQ(''); setPage((p) => ({ ...p, offset: 0 })); query.refetch(); };
  const openAdd = () => { setForm({ editing: null, data: { ...EMPTY, list_type: listType === 'whitelist' ? 'whitelist' : 'blacklist' } }); setFormErr(null); };
  const openEdit = (t) => { setForm({ editing: t, data: { list_type: t.list_type || 'blacklist', license_plate_text: t.license_plate_text || '', vehicle_type: t.vehicle_type || 'all', reason: t.reason || '', note: t.note || '', is_active: t.is_active !== false } }); setFormErr(null); };
  const upd = (patch) => setForm((f) => ({ ...f, data: { ...f.data, ...patch } }));

  const save = async (e) => {
    e.preventDefault();
    const g = form.data;
    const plate = g.license_plate_text.trim().toUpperCase();
    if (!plate) { setFormErr('Biển số là bắt buộc'); plateRef.current?.focus(); return; }
    if (plate.length > 20) { setFormErr('Biển số xe không được vượt quá 20 ký tự'); return; }
    if (g.reason.trim().length > 255) { setFormErr('Lý do không được vượt quá 255 ký tự'); return; }
    if (g.note.trim().length > 500) { setFormErr('Ghi chú không được vượt quá 500 ký tự'); return; }
    setSaving(true); setFormErr(null);
    try {
      const body = { license_plate_text: plate, vehicle_type: g.vehicle_type === 'all' ? null : g.vehicle_type, reason: g.reason.trim() || null, note: g.note.trim() || null, is_active: !!g.is_active, list_type: g.list_type };
      const ed = form.editing;
      if (ed?.id) {
        if (ed.list_type === g.list_type) await api.patch(`/ai-services/PLATE/lists/${ed.id}`, body);
        else { await api.del(`/ai-services/PLATE/lists/${ed.id}`); await api.post('/ai-services/PLATE/lists', body); }
      } else await api.post('/ai-services/PLATE/lists', body);
      setForm(null); setPage((p) => ({ ...p, offset: 0 })); await query.refetch(); setMsg('Lưu biển số thành công');
    } catch (err) { setFormErr(err?.message || 'Không thể lưu biển số'); } finally { setSaving(false); }
  };
  const doDelete = async () => {
    setDeleting(true);
    try { await api.del(`/ai-services/PLATE/lists/${del.id}`); await query.refetch(); setMsg('Xóa biển số thành công'); setDel(null); } catch { setMsg(null); } finally { setDeleting(false); }
  };
  const onExport = () => exportCsv('Danh_Sach_Bien_So', ['STT', 'Loại danh sách', 'Biển số', 'Loại xe', 'Lý do', 'Ghi chú', 'Trạng thái', 'Cập nhật'],
    rows.map((x, i) => [i + 1, x.list_type === 'whitelist' ? 'Whitelist' : 'Blacklist', x.license_plate_text || '', vt(x.vehicle_type), x.reason || '', x.note || '', x.is_active ? 'Đang áp dụng' : 'Tạm tắt', when(x.updated_at || x.created_at)]));
  const downloadTemplate = () => exportCsv('Mau_Nhap_Bien_So', ['Biển số', 'Loại danh sách', 'Loại xe', 'Lý do', 'Ghi chú', 'Trạng thái'], [['30A-12345', importTarget, 'CAR', 'Phương tiện cần theo dõi', '', 'Đang áp dụng']]);

  return (
    <Panel className="max-w-full">
      <div className="flex flex-col gap-4 border-b border-line pb-3">
        <PanelTitle icon={ShieldAlert} iconClass="text-rose-500" title="Danh sách biển số (Blacklist / Whitelist)" />
        <div className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field icon={Shield} label="Loại danh sách">
            <SelectBox value={listType} onChange={reset0(setListType)} options={[{ value: 'all', label: 'Tất cả (Blacklist & Whitelist)' }, { value: 'blacklist', label: 'Blacklist' }, { value: 'whitelist', label: 'Whitelist' }]} />
          </Field>
          <Field icon={Car} label="Loại phương tiện">
            <SelectBox value={vtype} onChange={reset0(setVtype)} options={[{ value: 'all', label: 'Tất cả loại xe' }, { value: 'CAR', label: 'Ô tô' }, { value: 'BIKE', label: 'Xe máy' }, { value: 'TRUCK', label: 'Xe tải' }, { value: 'BUS', label: 'Xe bus' }]} />
          </Field>
          <Field icon={Tag} label="Trạng thái">
            <SelectBox value={active} onChange={reset0(setActive)} options={[{ value: 'true', label: 'Đang áp dụng' }, { value: 'false', label: 'Tạm tắt' }, { value: 'all', label: 'Tất cả' }]} />
          </Field>
          <Field icon={Search} label="Tìm kiếm">
            <TextInput icon={Search} value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && setQ(input.trim())} onClear={() => { setInput(''); setQ(''); }} placeholder="Biển số / lý do / ghi chú..." />
          </Field>
        </div>
        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-line pt-3">
          <Btn variant="secondary" size="sm" onClick={resetAll}><RefreshCw size={14} /><span>Làm mới</span></Btn>
          <Btn variant="secondary" size="sm" onClick={() => setImportOpen(true)}><FileUp size={14} /><span>Nhập Excel</span></Btn>
          <Btn variant="secondary" size="sm" onClick={onExport} disabled={query.isLoading}><Download size={14} /><span>Xuất Excel</span></Btn>
          <Btn variant="primary" size="sm" onClick={openAdd}><Plus size={14} /><span>Thêm biển số</span></Btn>
        </div>
      </div>

      {msg && <div className="my-3 inline-flex items-center gap-2 self-start rounded-lg border border-green-200 bg-green-50/95 px-3 py-2.5 text-[13px] text-green-700"><span>{msg}</span></div>}
      {query.isLoading ? <LoadingBlock label="Đang tải danh sách biển số..." /> : query.error ? <ErrorBlock message={query.error.message} onRetry={() => query.refetch()} /> : (
        <TableWrap minWidth={960} className="mt-4">
          <THead>
            <Th align="center" className="w-12">STT</Th>
            <Th align="center">Biển số</Th>
            <Th align="center">Loại danh sách</Th>
            <Th align="center">Loại xe</Th>
            <Th>Lý do</Th>
            <Th>Ghi chú</Th>
            <Th align="center">Trạng thái</Th>
            <Th align="center">Cập nhật</Th>
            <Th align="center" className="w-28">Thao tác</Th>
          </THead>
          <TBody>
            {rows.length === 0 ? <EmptyRow colSpan={9} icon={Ban} title="Chưa có biển số nào trong danh sách" /> : rows.map((t, l) => {
              const w = t.list_type === 'whitelist';
              return (
                <Tr key={`${t.list_type}-${t.id}`} className={t.is_active ? '' : 'opacity-60'}>
                  <Td align="center" className="font-mono text-xs text-slate-500 dark:text-slate-400">{page.offset + l + 1}</Td>
                  <Td align="center">
                    <code className={clsx('rounded-md border px-2 py-0.5 font-mono text-xs font-bold tracking-wider',
                      w ? 'border-emerald-300 bg-emerald-100 text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300' : 'border-rose-300 bg-rose-100 text-rose-700 dark:border-rose-800 dark:bg-rose-950/60 dark:text-rose-300')}>{t.license_plate_text || '-'}</code>
                  </Td>
                  <Td align="center">
                    <span className={clsx('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                      w ? 'border-emerald-500/30 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'border-rose-500/30 bg-rose-500/15 text-rose-600 dark:text-rose-400')}>
                      {w ? <ShieldCheck size={13} className="shrink-0" /> : <ShieldAlert size={13} className="shrink-0" />}<span>{w ? 'Whitelist' : 'Blacklist'}</span>
                    </span>
                  </Td>
                  <Td align="center" className="text-xs text-slate-700 dark:text-slate-300">{vt(t.vehicle_type)}</Td>
                  <Td className="text-xs font-medium text-slate-900 dark:text-slate-100">{t.reason || '—'}</Td>
                  <Td className="text-xs text-slate-600 dark:text-slate-400">{t.note || '—'}</Td>
                  <Td align="center">
                    <span className={clsx('inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
                      t.is_active ? 'border-blue-500/20 bg-blue-500/15 text-blue-600 dark:text-blue-400' : 'border-line bg-slate-100 text-ink-soft dark:bg-slate-800')}>{t.is_active ? 'Đang áp dụng' : 'Tạm tắt'}</span>
                  </Td>
                  <Td align="center" className="font-mono text-xs text-slate-500 dark:text-slate-400">{when(t.updated_at || t.created_at)}</Td>
                  <Td align="center">
                    <div className="flex items-center justify-center gap-1.5">
                      <button type="button" title="Sửa" onClick={() => openEdit(t)} className="cursor-pointer rounded-lg border border-line bg-slate-100 p-1.5 text-ink-soft transition-colors hover:border-blue-500/50 hover:text-blue-500 dark:bg-slate-800"><Pencil size={14} /></button>
                      <button type="button" title="Xóa" onClick={() => setDel(t)} className="cursor-pointer rounded-lg border border-line bg-slate-100 p-1.5 text-rose-500 transition-colors hover:border-rose-500/50 hover:bg-rose-500/10 dark:bg-slate-800"><Trash2 size={14} /></button>
                    </div>
                  </Td>
                </Tr>
              );
            })}
          </TBody>
        </TableWrap>
      )}
      <Pagination offset={page.offset} limit={page.limit} total={total} count={rows.length} unit="biển số" limitLabel="Hiển thị mỗi trang"
        onOffset={(o) => setPage((p) => ({ ...p, offset: o }))} onLimit={(n) => setPage({ limit: n, offset: 0 })} />

      <Dialog open={!!form} onClose={() => setForm(null)} size="md"
        icon={form?.data.list_type === 'whitelist' ? ShieldCheck : ShieldAlert}
        title={form?.editing ? `Cập nhật biển số: ${form.editing.license_plate_text || ''}` : `Thêm biển số vào ${form?.data.list_type === 'whitelist' ? 'Whitelist' : 'Blacklist'}`}
        footer={<>
          <Btn variant="secondary" onClick={() => setForm(null)} disabled={saving}><X size={14} /><span>Hủy</span></Btn>
          <Btn type="submit" form="plate-entry-form" variant="primary" disabled={saving}>{form?.editing ? <Save size={14} /> : <Plus size={14} />}<span>{saving ? 'Đang lưu...' : form?.editing ? 'Cập nhật' : 'Lưu'}</span></Btn>
        </>}>
        {form && (
          <form id="plate-entry-form" onSubmit={save} className="flex flex-col gap-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <label className="flex min-w-0 flex-col gap-1.5">
                <div className="flex items-center justify-between"><span className={LABEL}>Loại danh sách</span><span className="text-[10px] font-semibold text-red-500">*</span></div>
                <SelectBox value={form.data.list_type} onChange={(v) => upd({ list_type: v })} options={[{ value: 'blacklist', label: 'Blacklist' }, { value: 'whitelist', label: 'Whitelist' }]} />
              </label>
              <label className="flex min-w-0 flex-col gap-1.5">
                <div className="flex items-center justify-between"><span className={LABEL}>Biển số</span><span className="text-[10px] font-semibold text-red-500">*</span></div>
                <input ref={plateRef} value={form.data.license_plate_text} maxLength={32} placeholder="Ví dụ: 30A-12345"
                  onChange={(e) => { upd({ license_plate_text: e.target.value.toUpperCase() }); setFormErr(null); }}
                  className={clsx(FIELD, formErr && '!border-red-500 ring-2 ring-red-500/20')} />
                {formErr && <span className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-red-500"><AlertCircle size={13} className="shrink-0" /><span>{formErr}</span></span>}
              </label>
              <label className="flex min-w-0 flex-col gap-1.5">
                <span className={LABEL}>Loại phương tiện</span>
                <SelectBox value={form.data.vehicle_type} onChange={(v) => upd({ vehicle_type: v })} options={[{ value: 'all', label: 'Không giới hạn' }, { value: 'CAR', label: 'Ô tô' }, { value: 'BIKE', label: 'Xe máy' }, { value: 'TRUCK', label: 'Xe tải' }, { value: 'BUS', label: 'Xe bus' }]} />
              </label>
              <label className="flex min-w-0 flex-col gap-1.5">
                <span className={LABEL}>Trạng thái</span>
                <SelectBox value={form.data.is_active ? 'true' : 'false'} onChange={(v) => upd({ is_active: v === 'true' })} options={[{ value: 'true', label: 'Đang áp dụng' }, { value: 'false', label: 'Tạm tắt' }]} />
              </label>
              <label className="flex min-w-0 flex-col gap-1.5 md:col-span-2">
                <span className={LABEL}>Lý do</span>
                <input value={form.data.reason} onChange={(e) => upd({ reason: e.target.value })} placeholder="Ví dụ: Phương tiện cần theo dõi" maxLength={255} className={FIELD} />
              </label>
              <label className="flex min-w-0 flex-col gap-1.5 md:col-span-2">
                <span className={LABEL}>Ghi chú</span>
                <input value={form.data.note} onChange={(e) => upd({ note: e.target.value })} placeholder="Mô tả thêm để đội vận hành dễ theo dõi" maxLength={255} className={FIELD} />
              </label>
            </div>
          </form>
        )}
      </Dialog>

      <Dialog open={importOpen} onClose={() => setImportOpen(false)} size="md" icon={FileUp} title="Nhập danh sách biển số (Excel / CSV)"
        footer={<>
          <Btn variant="secondary" onClick={() => setImportOpen(false)}><X size={14} /><span>Hủy</span></Btn>
          <Btn variant="primary" onClick={() => setMsg('Bản mirror không hỗ trợ nhập file')}><FileUp size={14} /><span>Chọn file Excel/CSV</span></Btn>
        </>}>
        <div className="flex flex-col gap-4 text-xs text-ink">
          <div className="flex items-center gap-3 rounded-lg border border-line bg-slate-50 p-3 dark:bg-slate-800/50">
            <span className="whitespace-nowrap font-semibold text-ink-soft">Danh sách đích import:</span>
            <SelectBox value={importTarget} onChange={setImportTarget} options={[{ value: 'blacklist', label: 'Blacklist' }, { value: 'whitelist', label: 'Whitelist' }]} />
          </div>
          <div className="flex items-center justify-between border-t border-line pt-2">
            <Btn variant="secondary" size="sm" onClick={downloadTemplate}><Download size={14} /><span>Tải file mẫu Excel</span></Btn>
          </div>
        </div>
      </Dialog>

      <ConfirmDialog open={!!del} title="Xác nhận xóa" loading={deleting} confirmLabel="Xóa"
        description={del ? `Xóa biển số ${del.license_plate_text || ''} khỏi ${del.list_type === 'whitelist' ? 'Whitelist' : 'Blacklist'}?` : ''}
        onConfirm={doDelete} onCancel={() => setDel(null)} />
    </Panel>
  );
}
