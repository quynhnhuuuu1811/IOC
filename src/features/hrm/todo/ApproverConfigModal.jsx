// Người duyệt mặc định theo phòng ban — chỉ quản trị hệ thống (chuyển từ public-hrm/redesign/apv-config.js).
// Mỗi phòng một dòng: chip người duyệt + ô tìm nhân viên để thêm, lưu từng phòng.
import { useEffect, useRef, useState } from 'react';
import clsx from 'clsx';
import { api, listOf } from '@/lib/api';
import { norm as fold } from './todoData';

export default function ApproverConfigModal({ open, onClose }) {
  const ref = useRef(null);
  const [cand, setCand] = useState([]);
  const [rows, setRows] = useState([]);
  const [q, setQ] = useState({});
  const [msg, setMsg] = useState({});

  useEffect(() => {
    const d = ref.current; if (!d) return;
    if (!open) { if (d.open) d.close(); return; }
    let live = true;
    Promise.all([api.get('/smart-face/approvers'), api.get('/smart-face/approval-defaults')]).then(([a, x]) => {
      if (!live) return;
      setCand(listOf(a));
      setRows(listOf(x).map((r) => ({ dep_code: r.dep_code, dep_name: r.dep_name, ids: (r.approvers || []).map((p) => p.id), dirty: false })));
      setQ({}); setMsg({});
      if (!d.open) d.showModal();
    }).catch(() => {});
    return () => { live = false; };
  }, [open]);

  const by = (id) => cand.find((a) => a.id === id);
  const upd = (i, fn) => setRows((p) => p.map((r, j) => (j === i ? fn(r) : r)));

  const save = async (i) => {
    const r = rows[i];
    let j;
    try { j = await api.put('/smart-face/approval-defaults', { dep_code: r.dep_code, approver_ids: r.ids }); }
    catch (e) { j = { success: false, message: e?.body?.message || e.message }; }
    if (j?.success === false) return setMsg((m) => ({ ...m, [i]: { err: true, text: j.message || 'Không lưu được' } }));
    upd(i, (x) => ({ ...x, dirty: false }));
    setMsg((m) => ({ ...m, [i]: { err: false, text: 'Đã lưu' } }));
  };

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose?.()} aria-labelledby="acT"
      className="max-h-[calc(100vh-48px)] w-[min(860px,calc(100vw-32px))] rounded-[18px] border-0 bg-white p-[0px] text-[#334155] shadow-[0_30px_70px_-24px_rgba(15,23,42,.5)] backdrop:bg-[rgba(15,23,42,.45)] dark:bg-[#0f1626] dark:text-[#cbd5e1]">
      <div className="flex max-h-[calc(100vh-48px)] flex-col">
        <div className="flex items-start gap-[12px] border-b border-[#eef2f8] px-[22px] pb-[12px] pt-[18px] dark:border-[#162138]">
          <div>
            <h3 id="acT" className="m-[0px] text-[length:18px] font-extrabold text-[#0f172a] dark:text-[#f8fafc]">Người duyệt mặc định theo phòng ban</h3>
            <p className="m-[0px] mt-[4px] text-[length:13px] text-[#64748b]">Thường chỉ cần Trưởng phòng; người gửi tự thêm Giám đốc khi cần. Chỉ chọn được người trong phòng hoặc Giám đốc; khi tạo đơn, hệ thống tự bỏ người có cấp thấp hơn người gửi.</p>
          </div>
          <button type="button" aria-label="Đóng" onClick={onClose}
            className="ml-auto h-[34px] w-[34px] flex-none cursor-pointer rounded-[10px] border-0 bg-transparent text-[22px] text-[#64748b] hover:bg-[#f4f7fc] dark:hover:bg-[#131d33]">×</button>
        </div>
        <div className="overflow-auto px-[22px] pb-[18px] pt-[6px]">
          {rows.map((r, i) => {
            const s = fold((q[i] || '').trim());
            const hits = s ? cand.filter((a) => !r.ids.includes(a.id) && a.id !== 'admin' && (a.id === 'gd' || a.dep_code === r.dep_code)
              && (fold(a.name).includes(s) || fold(a.id).includes(s) || fold(a.title).includes(s))).slice(0, 8) : [];
            const m = msg[i];
            return (
              <div key={r.dep_code} className="grid grid-cols-1 items-start gap-[12px] border-b border-[#eef2f8] py-[12px] last:border-b-0 min-[701px]:grid-cols-[170px_1fr_auto] dark:border-[#162138]">
                <b className="pt-[6px] text-[length:14px] text-[#0f172a] dark:text-[#f8fafc]">{r.dep_name}</b>
                <div>
                  <div className="mb-[6px] flex flex-wrap gap-[6px]">
                    {r.ids.length ? r.ids.map((id) => {
                      const a = by(id); if (!a) return null;
                      return (
                        <span key={id} title={a.title} className="inline-flex h-[30px] items-center gap-[6px] rounded-full border border-[#bfdbfe] bg-[#eff6ff] pl-[10px] pr-[4px] text-[length:13px] text-[#0f172a] dark:border-[#1e3a5f] dark:bg-[#0c2a40] dark:text-[#e8eefb]">
                          <b>{a.name}</b><small className="text-[11.5px] text-[#64748b]">{a.title.split(' · ')[0]}</small>
                          <button type="button" aria-label={`Bỏ ${a.name}`} onClick={() => { upd(i, (x) => ({ ...x, ids: x.ids.filter((y) => y !== id), dirty: true })); setMsg((mm) => ({ ...mm, [i]: null })); }}
                            className="h-[22px] w-[22px] cursor-pointer rounded-full border-0 bg-transparent text-[length:16px] leading-none text-[#64748b] hover:bg-[rgba(15,23,42,.08)]">×</button>
                        </span>
                      );
                    }) : <span className="mt-[4px] text-[length:12px] text-[#be123c]">Chưa có người duyệt</span>}
                  </div>
                  <div className="relative">
                    <input type="search" autoComplete="off" value={q[i] || ''} onChange={(e) => setQ((x) => ({ ...x, [i]: e.target.value }))}
                      placeholder="Thêm người trong phòng hoặc Giám đốc…" aria-label={`Thêm người duyệt cho ${r.dep_name}`}
                      className="h-[34px] w-full rounded-[9px] border border-[#e4ebf5] bg-white px-[10px] text-[length:13px] outline-none focus:border-[#0270ad] focus:shadow-[0_0_0_3px_#e0f2fe] dark:border-[#1b2740] dark:bg-[#0c1220]" />
                    {s && (
                      <div className="absolute left-[0px] right-[0px] top-[calc(100%+4px)] z-[5] max-h-[220px] overflow-auto rounded-[10px] border border-[#e4ebf5] bg-white p-[4px] shadow-[0_14px_30px_-14px_rgba(15,23,42,.35)] dark:border-[#1b2740] dark:bg-[#0f1626]">
                        {hits.length ? hits.map((a) => (
                          <button key={a.id} type="button" onClick={() => { upd(i, (x) => ({ ...x, ids: [...x.ids, a.id], dirty: true })); setQ((x) => ({ ...x, [i]: '' })); setMsg((mm) => ({ ...mm, [i]: null })); }}
                            className="flex w-full cursor-pointer items-baseline gap-[8px] rounded-[7px] border-0 bg-transparent px-[10px] py-[7px] text-left text-[length:13px] hover:bg-[#f4f7fc] dark:hover:bg-[#131d33]">
                            <b>{a.name}</b><small className="ml-auto max-w-[55%] truncate text-[length:12px] text-[#64748b]">{a.title}</small>
                          </button>
                        )) : <div className="px-[10px] py-[8px] text-[12.5px] text-[#64748b]">Không tìm thấy nhân viên phù hợp</div>}
                      </div>
                    )}
                  </div>
                  {m && <div aria-live="polite" className={clsx('mt-[4px] text-[length:12px]', m.err ? 'text-[#be123c]' : 'text-[#15803d]')}>{m.text}</div>}
                </div>
                <button type="button" disabled={!r.dirty} onClick={() => save(i)}
                  className="h-[34px] cursor-pointer rounded-[9px] border border-[#0270ad] bg-[#0270ad] px-[14px] text-[length:13px] font-semibold text-white disabled:cursor-default disabled:border-[#e2e8f0] disabled:bg-white disabled:text-[#94a3b8] dark:disabled:border-[#1b2740] dark:disabled:bg-transparent">Lưu</button>
              </div>
            );
          })}
        </div>
      </div>
    </dialog>
  );
}
