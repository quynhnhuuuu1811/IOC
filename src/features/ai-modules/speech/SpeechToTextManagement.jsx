// Quản lý Checklist & Barem chấm điểm cho Speech-to-Text (bản gốc: SpeechToTextManagement).
import { useState } from 'react';
import clsx from 'clsx';
import { Settings, ClipboardList, Award, Plus, Pencil, Trash2, X } from 'lucide-react';
import { useApi, listOf, useApiMutation } from '@/lib/api';
import {
  Panel, PanelTitle, Field, TextInput, TextArea, SelectBox, Btn, RefreshButton,
  TableWrap, THead, Th, TBody, Tr, Td, EmptyRow, RowIconButton,
} from '../components/kit';
import { dDate, dTime } from '../components/history';
import { STT } from './stt';

function Dialog({ title, onClose, footer, children }) {
  return (
    <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm" onClick={onClose}>
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-700 dark:bg-slate-900" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800">
          <h3 className="m-0 text-lg font-bold text-slate-900 dark:text-slate-100">{title}</h3>
          <button type="button" onClick={onClose} aria-label="Đóng" className="rounded-lg p-1 text-slate-500 dark:text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800"><X size={18} /></button>
        </div>
        <div className="flex-1 space-y-3 overflow-y-auto p-5">{children}</div>
        {footer && <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-3 dark:border-slate-800">{footer}</div>}
      </div>
    </div>
  );
}

export default function SpeechToTextManagement() {
  const [tab, setTab] = useState('checklists');
  const checklistsQ = useApi(STT.checklists);
  const baremsQ = useApi(STT.barems);

  const saveChecklist = useApiMutation('POST', STT.checklists, { invalidate: ['/stt/'] });
  const updateChecklist = useApiMutation('PUT', (v) => `${STT.checklists}/${v.id}`, { invalidate: ['/stt/'] });
  const delChecklist = useApiMutation('DELETE', (id) => `${STT.checklists}/${id}`, { invalidate: ['/stt/'] });

  const saveBarem = useApiMutation('POST', STT.barems, { invalidate: ['/stt/'] });
  const updateBarem = useApiMutation('PUT', (v) => `${STT.barems}/${v.id}`, { invalidate: ['/stt/'] });
  const delBarem = useApiMutation('DELETE', (id) => `${STT.barems}/${id}`, { invalidate: ['/stt/'] });

  const [clModal, setClModal] = useState(null);
  const [brModal, setBrModal] = useState(null);

  const checklists = listOf(checklistsQ.data);
  const barems = listOf(baremsQ.data);

  const openChecklist = (item = null) => setClModal({
    id: item?.id ?? null,
    name: item?.name ?? '',
    code: item?.code ?? '',
    description: item?.description ?? '',
    items: (item?.items ?? item?.criteria ?? [{ name: '' }]).map((x) => (typeof x === 'string' ? { name: x } : { name: x.name ?? '' })),
  });

  const openBarem = (item = null) => setBrModal({
    id: item?.id ?? null,
    checklist_id: item?.checklist_id ?? '',
    name: item?.name ?? '',
    code: item?.code ?? '',
    total_score: item?.total_score ?? 100,
    description: item?.description ?? '',
    criteria: (item?.criteria ?? []).map((c) => ({ name: c.name ?? '', max_score: c.max_score ?? 10 })),
  });

  const submitChecklist = async () => {
    if (!clModal?.name.trim()) return;
    const payload = { ...clModal, items: clModal.items.filter((x) => x.name.trim()) };
    if (clModal.id) await updateChecklist.mutateAsync(payload);
    else await saveChecklist.mutateAsync(payload);
    setClModal(null);
  };

  const submitBarem = async () => {
    if (!brModal?.name.trim()) return;
    const payload = { ...brModal, total_score: Number(brModal.total_score) || 0 };
    if (brModal.id) await updateBarem.mutateAsync(payload);
    else await saveBarem.mutateAsync(payload);
    setBrModal(null);
  };

  const onSelectChecklistForBarem = (cid) => {
    const found = checklists.find((c) => String(c.id) === String(cid));
    const crit = (found?.items ?? found?.criteria ?? []).map((x) => ({ name: typeof x === 'string' ? x : x.name, max_score: 10 }));
    setBrModal((p) => ({ ...p, checklist_id: cid, criteria: crit.length ? crit : p.criteria }));
  };

  return (
    <Panel>
      <PanelTitle
        icon={Settings}
        title="Quản lý Checklist & Barem"
        actions={(
          <>
            <RefreshButton onClick={() => { checklistsQ.refetch(); baremsQ.refetch(); }} loading={checklistsQ.isFetching || baremsQ.isFetching} />
            <Btn size="sm" onClick={() => (tab === 'checklists' ? openChecklist() : openBarem())}>
              <Plus size={14} /><span>{tab === 'checklists' ? 'Thêm checklist' : 'Thêm barem'}</span>
            </Btn>
          </>
        )}
      />

      <div className="inline-flex w-fit items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/80 p-1 dark:border-slate-700 dark:bg-slate-800/80">
        {[
          { id: 'checklists', label: `Checklist (${checklists.length})`, icon: ClipboardList },
          { id: 'barems', label: `Barem chấm điểm (${barems.length})`, icon: Award },
        ].map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className={clsx('flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
              tab === t.id ? 'bg-white text-sky-700 dark:text-sky-400 shadow-sm dark:bg-slate-900' : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100')}>
            <t.icon size={14} />{t.label}
          </button>
        ))}
      </div>

      {tab === 'checklists' ? (
        <TableWrap>
          <THead><Th>Tên checklist</Th><Th>Mã</Th><Th align="center">Số tiêu chí</Th><Th>Mô tả</Th><Th>Cập nhật</Th><Th align="center">Thao tác</Th></THead>
          <TBody>
            {checklists.length === 0 ? (
              <EmptyRow colSpan={6} icon={ClipboardList} title="Chưa có checklist nào" description="Nhấn “Thêm checklist” để tạo bộ tiêu chí đánh giá hội thoại." />
            ) : checklists.map((c) => (
              <Tr key={c.id}>
                <Td className="font-semibold">{c.name}</Td>
                <Td className="font-mono text-xs text-slate-500 dark:text-slate-400">{c.code || '—'}</Td>
                <Td align="center" className="font-mono font-bold text-sky-700 dark:text-sky-400">{(c.items ?? c.criteria ?? []).length}</Td>
                <Td className="max-w-[260px] truncate text-xs text-slate-500 dark:text-slate-400">{c.description || '—'}</Td>
                <Td className="font-mono text-xs">{c.updated_at ? `${dDate(c.updated_at)} ${dTime(c.updated_at)}` : '—'}</Td>
                <Td align="center">
                  <div className="flex items-center justify-center gap-1">
                    <RowIconButton icon={Pencil} title="Chỉnh sửa" onClick={() => openChecklist(c)} />
                    <RowIconButton icon={Trash2} title="Xóa" onClick={() => delChecklist.mutate(c.id)} />
                  </div>
                </Td>
              </Tr>
            ))}
          </TBody>
        </TableWrap>
      ) : (
        <TableWrap>
          <THead><Th>Tên barem</Th><Th>Mã</Th><Th align="center">Tổng điểm</Th><Th>Mô tả</Th><Th>Cập nhật</Th><Th align="center">Thao tác</Th></THead>
          <TBody>
            {barems.length === 0 ? (
              <EmptyRow colSpan={6} icon={Award} title="Chưa có barem chấm điểm nào" description="Nhấn “Thêm barem” để cấu hình thang điểm từ checklist." />
            ) : barems.map((b) => (
              <Tr key={b.id}>
                <Td className="font-semibold">{b.name}</Td>
                <Td className="font-mono text-xs text-slate-500 dark:text-slate-400">{b.code || '—'}</Td>
                <Td align="center" className="font-mono font-bold text-sky-700 dark:text-sky-400">{b.total_score ?? 0}</Td>
                <Td className="max-w-[260px] truncate text-xs text-slate-500 dark:text-slate-400">{b.description || '—'}</Td>
                <Td className="font-mono text-xs">{b.updated_at ? `${dDate(b.updated_at)} ${dTime(b.updated_at)}` : '—'}</Td>
                <Td align="center">
                  <div className="flex items-center justify-center gap-1">
                    <RowIconButton icon={Pencil} title="Chỉnh sửa" onClick={() => openBarem(b)} />
                    <RowIconButton icon={Trash2} title="Xóa" onClick={() => delBarem.mutate(b.id)} />
                  </div>
                </Td>
              </Tr>
            ))}
          </TBody>
        </TableWrap>
      )}

      {clModal && (
        <Dialog title={clModal.id ? 'Cập nhật Checklist' : 'Thêm Checklist mới'} onClose={() => setClModal(null)}
          footer={<><Btn variant="secondary" size="sm" onClick={() => setClModal(null)}>Hủy</Btn><Btn size="sm" onClick={submitChecklist} loading={saveChecklist.isPending || updateChecklist.isPending}>Lưu</Btn></>}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Tên checklist" required><TextInput value={clModal.name} onChange={(e) => setClModal((p) => ({ ...p, name: e.target.value }))} placeholder="VD: Quy trình chào khách" /></Field>
            <Field label="Mã checklist"><TextInput value={clModal.code} onChange={(e) => setClModal((p) => ({ ...p, code: e.target.value }))} placeholder="VD: CL-01" /></Field>
          </div>
          <Field label="Mô tả"><TextArea value={clModal.description} onChange={(e) => setClModal((p) => ({ ...p, description: e.target.value }))} placeholder="Mô tả ngắn..." /></Field>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-ink-soft">Danh sách tiêu chí ({clModal.items.length})</span>
              <Btn variant="soft" size="xs" onClick={() => setClModal((p) => ({ ...p, items: [...p.items, { name: '' }] }))}><Plus size={12} />Thêm tiêu chí</Btn>
            </div>
            {clModal.items.map((it, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <span className="w-6 text-center font-mono text-xs text-slate-500 dark:text-slate-400">{idx + 1}</span>
                <TextInput size="sm" value={it.name} onChange={(e) => setClModal((p) => ({ ...p, items: p.items.map((x, i) => (i === idx ? { name: e.target.value } : x)) }))} placeholder="Nội dung tiêu chí..." />
                <button type="button" onClick={() => setClModal((p) => ({ ...p, items: p.items.filter((_, i) => i !== idx) }))} className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-500/10"><Trash2 size={14} /></button>
              </div>
            ))}
          </div>
        </Dialog>
      )}

      {brModal && (
        <Dialog title={brModal.id ? 'Cập nhật Barem' : 'Thêm Barem chấm điểm'} onClose={() => setBrModal(null)}
          footer={<><Btn variant="secondary" size="sm" onClick={() => setBrModal(null)}>Hủy</Btn><Btn size="sm" onClick={submitBarem} loading={saveBarem.isPending || updateBarem.isPending}>Lưu</Btn></>}>
          <Field label="Chọn checklist">
            <SelectBox value={brModal.checklist_id} onChange={onSelectChecklistForBarem} options={checklists.map((c) => ({ value: c.id, label: `${c.name} (${(c.items ?? c.criteria ?? []).length} tiêu chí)` }))} placeholder="-- Chọn checklist --" />
          </Field>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <Field label="Tên barem" required className="sm:col-span-2"><TextInput value={brModal.name} onChange={(e) => setBrModal((p) => ({ ...p, name: e.target.value }))} placeholder="VD: Barem chuẩn 100đ" /></Field>
            <Field label="Tổng điểm"><TextInput type="number" value={brModal.total_score} onChange={(e) => setBrModal((p) => ({ ...p, total_score: e.target.value }))} /></Field>
          </div>
          <Field label="Mã barem"><TextInput value={brModal.code} onChange={(e) => setBrModal((p) => ({ ...p, code: e.target.value }))} placeholder="VD: BR-01" /></Field>
          <Field label="Mô tả"><TextArea value={brModal.description} onChange={(e) => setBrModal((p) => ({ ...p, description: e.target.value }))} placeholder="Mô tả ngắn..." /></Field>
          {brModal.criteria.length > 0 && (
            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-ink-soft">Điểm tối đa theo tiêu chí (Tổng: {brModal.criteria.reduce((s, x) => s + (Number(x.max_score) || 0), 0)})</div>
              {brModal.criteria.map((c, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="flex-1 truncate text-xs text-slate-600 dark:text-slate-100">{idx + 1}. {c.name}</span>
                  <TextInput size="sm" type="number" className="w-24" value={c.max_score} onChange={(e) => setBrModal((p) => ({ ...p, criteria: p.criteria.map((x, i) => (i === idx ? { ...x, max_score: e.target.value } : x)) }))} />
                </div>
              ))}
            </div>
          )}
        </Dialog>
      )}
    </Panel>
  );
}
