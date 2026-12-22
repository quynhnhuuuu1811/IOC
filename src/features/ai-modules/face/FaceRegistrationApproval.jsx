import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { UserCheck, Check, X } from 'lucide-react';
import {
  Panel, PanelTitle, RowAction, TableWrap, Th, Tr, Td, PhotoThumb, useNotice,
} from './ui';

const SUB_TABS = [
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'approved', label: 'Đã duyệt' },
  { key: 'rejected', label: 'Đã từ chối' },
];

export default function FaceRegistrationApproval() {
  const [notice, notify] = useNotice();
  const [status, setStatus] = useState('pending');
  const [items, setItems] = useState([]);

  const counts = useMemo(() => ({
    pending: items.filter((x) => x.status === 'pending').length,
    approved: items.filter((x) => x.status === 'approved').length,
    rejected: items.filter((x) => x.status === 'rejected').length,
  }), [items]);

  const rows = useMemo(() => items.filter((x) => x.status === status), [items, status]);

  const act = (id, next) => {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, status: next } : x)));
    notify(next === 'approved' ? 'Đã phê duyệt đăng ký khuôn mặt.' : 'Đã từ chối đăng ký khuôn mặt.');
  };

  return (
    <div className="flex flex-col gap-4">
      {notice}
      <Panel>
        <PanelTitle icon={UserCheck} title="Phê Duyệt Đăng Ký Khuôn Mặt" iconClass="text-[#0284c7] dark:text-sky-400" />
        <div className="inline-flex w-fit flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-slate-700/80 dark:bg-slate-800/80" role="tablist">
          {SUB_TABS.map((t) => {
            const on = status === t.key;
            return (
              <button key={t.key} type="button" role="tab" aria-selected={on} onClick={() => setStatus(t.key)}
                className={clsx(
                  'inline-flex h-8 cursor-pointer items-center rounded-lg px-3.5 text-xs font-bold transition-all',
                  on
                    ? 'bg-white text-[#0284c7] shadow-xs dark:bg-slate-900 dark:text-sky-400'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                )}>
                {t.label} ({counts[t.key]})
              </button>
            );
          })}
        </div>
      </Panel>

      <div className="flex min-h-[340px] w-full flex-col justify-center rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-line dark:bg-bg-card">
        {!rows.length ? (
          <div className="mx-auto flex flex-col items-center justify-center gap-3 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-sky-200/80 bg-sky-50 text-[#0284c7] dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-400">
              <UserCheck size={22} aria-hidden />
            </div>
            <p className="m-0 text-sm font-bold text-slate-800 dark:text-slate-100">Không có dữ liệu đăng ký</p>
          </div>
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th align="center" className="w-14">STT</Th>
                <Th>Mã NV</Th>
                <Th>Họ và tên</Th>
                <Th>Phòng ban</Th>
                <Th align="center">Ảnh đăng ký</Th>
                <Th>Thời gian gửi</Th>
                <Th align="center">Hành động</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <Tr key={r.id}>
                  <Td align="center" className="text-xs text-slate-500">{i + 1}</Td>
                  <Td className="font-mono text-xs font-semibold">{r.code}</Td>
                  <Td className="font-semibold">{r.full_name}</Td>
                  <Td className="text-xs text-ink-soft">{r.department_name}</Td>
                  <Td align="center"><PhotoThumb src={r.photo_url} alt={r.full_name} className="mx-auto h-10 w-10 rounded-full" round /></Td>
                  <Td className="font-mono text-xs text-slate-500">{r.submitted_at}</Td>
                  <Td align="center">
                    {status === 'pending' ? (
                      <div className="flex items-center justify-center gap-1.5">
                        <RowAction icon={Check} title="Phê duyệt" onClick={() => act(r.id, 'approved')} />
                        <RowAction icon={X} title="Từ chối" tone="red" onClick={() => act(r.id, 'rejected')} />
                      </div>
                    ) : <span className="text-xs text-slate-400">—</span>}
                  </Td>
                </Tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </div>
    </div>
  );
}
