import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { UserCheck, Check, X, Search, UserRound } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import {
  Panel, PanelTitle, KInput, RowAction, Th, Tr, Td, TablePagination, useNotice,
} from './ui';

const SUB_TABS = [
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'approved', label: 'Đã duyệt' },
  { key: 'rejected', label: 'Đã từ chối' },
];

const INITIAL_REGISTRATIONS = [
  { id: 1, code: 'NV01322', full_name: 'Nguyễn Minh Khôi', dep_code: 'CNTT', department_name: 'Công nghệ thông tin', position: 'Kỹ sư AI', source: 'Tự đăng ký (App)', submitted_at: '19/12/2026 · 14:25', status: 'pending', quality: 96, note: 'Nhân sự mới nhận việc 19/12' },
  { id: 2, code: 'NV01329', full_name: 'Trần Ngọc Bích', dep_code: 'HCNS', department_name: 'Hành chính - Nhân sự', position: 'Chuyên viên C&B', source: 'Tự đăng ký (App)', submitted_at: '19/12/2026 · 13:10', status: 'pending', quality: 94, note: 'Cập nhật ảnh khuôn mặt mới' },
  { id: 3, code: 'NV01336', full_name: 'Lê Hoàng Nam', dep_code: 'KD', department_name: 'Kinh doanh', position: 'Nhân viên kinh doanh', source: 'Máy FaceID 01', submitted_at: '19/12/2026 · 11:40', status: 'pending', quality: 92, note: 'Đăng ký tại sảnh tầng 1' },
  { id: 4, code: 'NV01343', full_name: 'Phạm Quốc Huy', dep_code: 'KTH', department_name: 'Kỹ thuật', position: 'Kỹ sư bảo trì', source: 'Tự đăng ký (App)', submitted_at: '19/12/2026 · 09:50', status: 'pending', quality: 91, note: 'Bổ sung ảnh góc chính diện' },
  { id: 5, code: 'NV01350', full_name: 'Võ Thị Thanh Tâm', dep_code: 'KT', department_name: 'Kế toán', position: 'Kế toán thanh toán', source: 'Máy FaceID 02', submitted_at: '18/12/2026 · 16:35', status: 'pending', quality: 95, note: 'Nhân sự mới thử việc' },
  { id: 6, code: 'NV01014', full_name: 'Nguyễn Ngọc Linh', dep_code: 'HCNS', department_name: 'Hành chính - Nhân sự', position: 'Chuyên viên tuyển dụng', source: 'Máy FaceID 01', submitted_at: '15/12/2026 · 08:45', status: 'approved', quality: 98, note: 'Đã đồng bộ 6/6 thiết bị' },
  { id: 7, code: 'NV01133', full_name: 'Huỳnh Gia Huy', dep_code: 'KD', department_name: 'Kinh doanh', position: 'Nhân viên kinh doanh', source: 'Tự đăng ký (App)', submitted_at: '14/12/2026 · 10:20', status: 'approved', quality: 97, note: 'Đã đồng bộ 6/6 thiết bị' },
  { id: 8, code: 'NV01245', full_name: 'Đỗ Bảo Anh', dep_code: 'CNTT', department_name: 'Công nghệ thông tin', position: 'Trưởng nhóm CNTT', source: 'Máy FaceID 01', submitted_at: '12/12/2026 · 09:15', status: 'approved', quality: 99, note: 'Đã đồng bộ 6/6 thiết bị' },
  { id: 9, code: 'NV01196', full_name: 'Bùi Văn Sơn', dep_code: 'KTH', department_name: 'Kỹ thuật', position: 'Kỹ sư điện', source: 'Máy FaceID 02', submitted_at: '11/12/2026 · 14:05', status: 'approved', quality: 95, note: 'Đã đồng bộ 6/6 thiết bị' },
  { id: 10, code: 'NV01063', full_name: 'Dương Khánh Vy', dep_code: 'KT', department_name: 'Kế toán', position: 'Kế toán trưởng', source: 'Tự đăng ký (App)', submitted_at: '10/12/2026 · 15:30', status: 'approved', quality: 96, note: 'Đã đồng bộ 6/6 thiết bị' },
  { id: 11, code: 'NV01280', full_name: 'Hồ Thanh Long', dep_code: 'VH', department_name: 'Vận hành', position: 'Giám sát vận hành', source: 'Máy FaceID 01', submitted_at: '09/12/2026 · 08:20', status: 'approved', quality: 94, note: 'Đã đồng bộ 6/6 thiết bị' },
  { id: 12, code: 'NV01357', full_name: 'Đặng Minh Triết', dep_code: 'KD', department_name: 'Kinh doanh', position: 'Chăm sóc khách hàng', source: 'Tự đăng ký (App)', submitted_at: '17/12/2026 · 17:10', status: 'rejected', quality: 62, note: 'Ảnh ngược sáng, đeo kính râm — đề nghị chụp lại' },
  { id: 13, code: 'NV01364', full_name: 'Ngô Hoàng Bảo', dep_code: 'VH', department_name: 'Vận hành', position: 'Nhân viên vận hành', source: 'Tự đăng ký (App)', submitted_at: '16/12/2026 · 11:05', status: 'rejected', quality: 58, note: 'Ảnh mờ không rõ khuôn mặt — đề nghị chụp lại' },
];

export default function FaceRegistrationApproval() {
  const { hrmProfile } = useAuth();
  const [notice, notify] = useNotice();
  const [status, setStatus] = useState('pending');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [items, setItems] = useState(INITIAL_REGISTRATIONS);

  const scopeDeps = hrmProfile?.scope?.deps || null;
  const canApprove = !hrmProfile || !!(hrmProfile.can?.edit || hrmProfile.can?.approve);

  const scopedItems = useMemo(
    () => items.filter((x) => !scopeDeps || scopeDeps.includes(x.dep_code)),
    [items, scopeDeps],
  );

  const counts = useMemo(() => ({
    pending: scopedItems.filter((x) => x.status === 'pending').length,
    approved: scopedItems.filter((x) => x.status === 'approved').length,
    rejected: scopedItems.filter((x) => x.status === 'rejected').length,
  }), [scopedItems]);

  const rows = useMemo(() => {
    const s = q.trim().toLowerCase();
    return scopedItems.filter((x) => {
      if (x.status !== status) return false;
      if (s && !`${x.code} ${x.full_name} ${x.department_name} ${x.note}`.toLowerCase().includes(s)) return false;
      return true;
    });
  }, [scopedItems, status, q]);

  const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
  const curPage = Math.min(page, totalPages);
  const startIdx = (curPage - 1) * pageSize;
  const pagedRows = rows.slice(startIdx, startIdx + pageSize);

  const act = (id, next) => {
    setItems((prev) => prev.map((x) => (x.id === id ? { ...x, status: next, note: next === 'approved' ? 'Đã phê duyệt & đồng bộ thiết bị' : 'Yêu cầu chụp lại ảnh rõ nét' } : x)));
    notify(next === 'approved' ? 'Đã phê duyệt đăng ký khuôn mặt.' : 'Đã từ chối đăng ký khuôn mặt.');
  };

  return (
    <div className="flex flex-col gap-4">
      {notice}
      <Panel>
        <PanelTitle icon={UserCheck} title="Phê Duyệt Đăng Ký Khuôn Mặt" iconClass="text-sky-700 dark:text-sky-400" />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex w-fit flex-wrap items-center gap-1 rounded-xl border border-slate-200/80 bg-slate-100/80 p-1 dark:border-slate-700/80 dark:bg-slate-800/80" role="tablist">
            {SUB_TABS.map((t) => {
              const on = status === t.key;
              return (
                <button key={t.key} type="button" role="tab" aria-selected={on} onClick={() => { setStatus(t.key); setPage(1); }}
                  className={clsx(
                    'inline-flex h-8 cursor-pointer items-center rounded-lg px-3.5 text-xs font-bold transition-all',
                    on
                      ? 'bg-white text-sky-700 shadow-xs dark:bg-slate-900 dark:text-sky-400'
                      : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white',
                  )}>
                  {t.label} ({counts[t.key]})
                </button>
              );
            })}
          </div>
          <div className="w-full sm:w-[250px]">
            <KInput value={q} onChange={(v) => { setQ(v); setPage(1); }} placeholder="Tìm theo mã NV, họ tên..." icon={Search} />
          </div>
        </div>
      </Panel>

      <div className="overflow-hidden rounded-[20px] border-[1.5px] border-[#d7e2f0] bg-white shadow-[0_1px_2px_rgba(15,23,42,.04),0_14px_34px_-18px_rgba(15,42,80,.16)] dark:border-[#243454] dark:bg-[#0f1626] dark:shadow-[0_1px_2px_rgba(0,0,0,.35)]">
        {!pagedRows.length ? (
          <div className="flex min-h-[260px] flex-col items-center justify-center gap-3 p-6 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full border border-sky-200/80 bg-sky-50 text-sky-700 dark:border-sky-500/30 dark:bg-sky-500/15 dark:text-sky-400">
              <UserCheck size={22} aria-hidden />
            </div>
            <p className="m-0 text-sm font-bold text-slate-900 dark:text-slate-100">Không có dữ liệu đăng ký phù hợp</p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full min-w-max border-collapse whitespace-nowrap text-left text-sm text-slate-900 dark:text-slate-100">
              <thead>
                <tr>
                  <Th align="center" className="w-14">STT</Th>
                  <Th>Mã NV</Th>
                  <Th>Họ và tên</Th>
                  <Th>Phòng ban</Th>
                  <Th>Nguồn đăng ký</Th>
                  <Th align="center">Chất lượng ảnh</Th>
                  <Th>Thời gian gửi</Th>
                  <Th>Ghi chú</Th>
                  <Th align="center">Hành động</Th>
                </tr>
              </thead>
              <tbody>
                {pagedRows.map((r, i) => (
                  <Tr key={r.id}>
                    <Td align="center" className="text-xs tabular-nums text-slate-500 dark:text-slate-400">{startIdx + i + 1}</Td>
                    <Td className="font-mono text-xs font-semibold text-slate-600 dark:text-slate-300">{r.code}</Td>
                    <Td>
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-slate-50 text-slate-500 dark:text-slate-400 dark:border-slate-700 dark:bg-slate-800">
                          <UserRound size={15} />
                        </span>
                        <div>
                          <div className="font-semibold text-slate-900 dark:text-slate-100">{r.full_name}</div>
                          <div className="text-2xs text-slate-500 dark:text-slate-400">{r.position}</div>
                        </div>
                      </div>
                    </Td>
                    <Td className="text-xs text-slate-600 dark:text-ink-soft">{r.department_name}</Td>
                    <Td className="text-xs text-slate-600 dark:text-ink-soft">{r.source}</Td>
                    <Td align="center">
                      <span className={clsx('inline-flex rounded-full border px-2 py-0.5 text-xs font-bold tabular-nums',
                        r.quality >= 85
                          ? 'border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-500/30 dark:bg-emerald-500/15 dark:text-emerald-300'
                          : 'border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-300')}>
                        {r.quality}%
                      </span>
                    </Td>
                    <Td className="font-mono text-xs text-slate-500 dark:text-slate-400">{r.submitted_at}</Td>
                    <Td className="max-w-[240px] truncate text-xs text-slate-600 dark:text-ink-soft" title={r.note}>{r.note}</Td>
                    <Td align="center">
                      {status === 'pending' && canApprove ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <RowAction icon={Check} title="Phê duyệt" onClick={() => act(r.id, 'approved')} />
                          <RowAction icon={X} title="Từ chối" tone="red" onClick={() => act(r.id, 'rejected')} />
                        </div>
                      ) : <span className="text-xs text-slate-500 dark:text-slate-400">—</span>}
                    </Td>
                  </Tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <TablePagination page={curPage} pageSize={pageSize} total={rows.length} onChange={setPage}
          onPageSize={(s) => { setPageSize(s); setPage(1); }} sizes={[10, 20, 50]} unit="hồ sơ"
          className="rounded-none border-0 border-t border-[#eef2f8] shadow-none dark:border-[#162138]" />
      </div>
    </div>
  );
}
