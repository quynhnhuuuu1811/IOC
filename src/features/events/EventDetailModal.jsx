import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Image as ImageIcon, Video, X, Camera, Clock, MapPin, Eye, Workflow, User, Hash, Briefcase, Activity, Shield, AlertTriangle,
} from 'lucide-react';
import { assetUrl, useApi, unwrap } from '@/lib/api';
import { fmtDate, fmtTime } from '@/lib/format';
import { SopIncidentPanel } from './SopIncidentPanel';
import { procStatus, sevOf } from './eventMeta';

const SEV_CLS = {
  CRITICAL: 'bg-rose-500/10 text-rose-600 border-rose-500/30',
  HIGH: 'bg-orange-500/10 text-orange-600 border-orange-500/30',
  LOW: 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30',
};
const ST = {
  RESOLVED: ['ĐÃ XỬ LÝ', 'bg-emerald-500/10 text-emerald-600 border-emerald-500/30'],
  REJECTED: ['BỎ QUA', 'bg-slate-500/10 text-slate-600 border-slate-500/30'],
  IN_PROGRESS: ['ĐANG XỬ LÝ', 'bg-amber-500/10 text-amber-600 border-amber-500/30'],
  NEW: ['MỚI', 'bg-rose-500/10 text-rose-600 border-rose-500/30'],
};

const localeTime = (v) => (v ? new Date(v).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' }) : '—');

function fieldsFor(ev) {
  const code = String(ev.module_code || ev.ai_module_code || '').toUpperCase();
  const base = [
    { icon: Clock, label: 'Thời gian', value: localeTime(ev.event_time || ev.created_at) },
    { icon: Camera, label: 'Vị trí camera', value: ev.camera_name || ev.camera_code || '—' },
    { icon: MapPin, label: 'Khu vực / Phân vùng', value: ev.location_path || ev.zone_name || ev.admin_area_name || '—' },
  ];
  if (code.startsWith('FACE')) {
    return [...base,
      { icon: User, label: 'Tên đối tượng', value: ev.person_name || 'Chưa xác định' },
      { icon: Hash, label: 'Mã nhân viên / ID', value: ev.employee_code || ev.person_id || '—' },
      { icon: Briefcase, label: 'Phòng ban', value: ev.department_name || ev.department || '—' },
    ];
  }
  return [...base,
    { icon: Activity, label: 'Loại sự kiện', value: ev.ai_module_name || ev.event_type || '—' },
    { icon: Shield, label: 'Mức độ cảnh báo', value: ev.severity || 'MEDIUM' },
  ];
}

/** Cửa sổ chi tiết sự kiện + quy trình xử lý (EventDetailModal + SopIncidentStepper của bản gốc). */
export function EventDetailModal({ event: row, initialTab = 'detail', onClose }) {
  const [tab, setTab] = useState(initialTab);
  const [media, setMedia] = useState('snapshot');
  const [local, setLocal] = useState(null);
  const fetched = unwrap(useApi(`/events/${row.id}`).data);
  const ev = { ...row, ...(fetched && typeof fetched === 'object' && !Array.isArray(fetched) ? fetched : {}), ...(local ?? {}) };

  useEffect(() => { setTab(initialTab); }, [row.id, initialTab]);
  useEffect(() => {
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', esc);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.removeEventListener('keydown', esc); document.body.style.overflow = prev; };
  }, [onClose]);

  const sev = sevOf(ev);
  const status = procStatus(ev);
  const [stLabel, stCls] = ST[status] ?? ST.NEW;
  const snap = ev.snapshot_url ? assetUrl(`/api/v1/snapshot/image?object_key=${encodeURIComponent(ev.snapshot_url)}`) : assetUrl(`/api/v1/events/${ev.id}/snapshot`);
  const tabBtn = (active) => `flex-1 py-1.5 px-3 rounded-lg text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${active}`;
  const mediaBtn = (on) => `px-3 py-1 rounded-md font-bold text-xs transition-all cursor-pointer ${on ? 'bg-sky-600 text-white shadow-2xs' : 'text-slate-600 hover:text-slate-900'}`;

  return createPortal(
    <div className="text-base leading-[1.6] fixed inset-0 bg-black/75 backdrop-blur-md flex items-center justify-center z-[999999]" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" className="bg-white rounded-2xl w-[1140px] max-w-[96vw] h-[86vh] max-h-[88vh] flex flex-col overflow-hidden shadow-2xl border border-slate-200 max-md:w-full max-md:h-[95vh] max-md:rounded-b-none max-md:mt-auto">
        <div className="w-full pt-2.5 pb-1 flex items-center justify-center md:hidden shrink-0 bg-white"><div className="w-10 h-1.5 rounded-full bg-slate-300" /></div>
        <div className="flex items-center justify-between p-3 px-4 border-b border-slate-100 shrink-0 bg-white">
          <div className="flex items-center gap-2.5 min-w-0">
            <h2 className="m-0 text-sm sm:text-base font-bold text-slate-900 tracking-tight truncate">{ev.ai_module_name || ev.event_type || 'Sự kiện'}</h2>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 font-bold border border-slate-200 shrink-0">#{ev.id}</span>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border inline-flex items-center gap-1 shrink-0 ${SEV_CLS[sev] ?? 'bg-amber-500/10 text-amber-600 border-amber-500/30'}`}><span>{sev}</span></span>
            <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold border inline-flex items-center gap-1 shrink-0 ${stCls}`}><span>{stLabel}</span></span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 border border-slate-200/80">
              <button type="button" className={mediaBtn(media === 'snapshot')} onClick={() => setMedia('snapshot')}>
                <span className="flex items-center gap-1"><ImageIcon size={13} /><span>Hình ảnh</span></span>
              </button>
              <button type="button" className={mediaBtn(media === 'video')} onClick={() => setMedia('video')}>
                <span className="flex items-center gap-1"><Video size={13} /><span>Video</span></span>
              </button>
            </div>
            <button type="button" onClick={onClose} aria-label="Đóng" className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition cursor-pointer"><X size={18} /></button>
          </div>
        </div>

        <div className="p-0 overflow-y-auto flex-1 flex flex-col max-md:overflow-visible pb-4">
          <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden max-md:overflow-y-auto">
            <div className="md:w-1/2 flex flex-col border-b md:border-b-0 md:border-r border-slate-200 bg-[#0d0d12] shrink-0 md:shrink overflow-hidden">
              <div className="flex-1 relative min-h-[280px] md:min-h-0 flex items-center justify-center overflow-hidden">
                {media === 'snapshot' ? (
                  <div className="relative w-full h-full">
                    <div className="flex items-center justify-center bg-[#0d0d12] p-2 relative overflow-hidden select-none h-full">
                      <img src={snap} alt="Ảnh chụp" className="w-full h-auto max-h-[65vh] max-md:max-h-[40vh] object-contain block rounded" draggable="false" />
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center p-8 text-white/40 gap-3 text-center">
                    <AlertTriangle size={36} className="text-amber-500" />
                    <p className="font-semibold text-slate-500 text-xs">Không có bản ghi</p>
                  </div>
                )}
              </div>
              <div className="p-3 bg-slate-900/95 border-t border-white/10 grid grid-cols-2 gap-2 text-xs text-slate-300 shrink-0">
                <div className="flex items-center gap-1.5 truncate">
                  <Camera size={13} className="text-sky-400 shrink-0" />
                  <span className="truncate font-medium text-white">{ev.camera_name || ev.camera_code || '—'}</span>
                </div>
                <div className="flex items-center gap-1.5 justify-end tabular-nums text-slate-400">
                  <Clock size={13} className="text-slate-400 shrink-0" />
                  <span>{fmtTime(ev.event_time)} · {fmtDate(ev.event_time)}</span>
                </div>
                <div className="col-span-2 flex items-center gap-1.5 truncate text-[11px] text-slate-400">
                  <MapPin size={12} className="text-amber-400 shrink-0" />
                  <span className="truncate">{ev.location_path || ev.zone_name || ev.admin_area_name || '—'}</span>
                </div>
              </div>
            </div>

            <div className="md:w-1/2 flex flex-col flex-1 min-h-0 bg-white overflow-hidden">
              <div className="p-2.5 px-3 border-b border-slate-100 bg-slate-50/70 shrink-0 flex items-center gap-2">
                <button type="button" onClick={() => setTab('detail')}
                  className={tabBtn(tab === 'detail' ? 'bg-white text-sky-600 shadow-xs border border-slate-200/80' : 'text-slate-600 hover:text-slate-900 border border-transparent')}>
                  <Eye size={13} /><span>Xem chi tiết</span>
                </button>
                <button type="button" onClick={() => setTab('sop')}
                  className={tabBtn(tab === 'sop' ? 'bg-sky-600 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900 border border-transparent')}>
                  <Workflow size={13} /><span>Quy trình xử lý (SOP)</span>
                  {status === 'NEW' && <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-ping ml-0.5" />}
                </button>
              </div>
              <div className="p-3.5 sm:p-4 overflow-y-auto flex-1 space-y-3">
                {tab === 'detail' ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {fieldsFor(ev).map(({ icon: Icon, label, value }) => (
                        <div key={label} className="p-3 rounded-xl border border-slate-200/80 bg-slate-50/70 flex flex-col justify-between gap-1 shadow-2xs hover:border-slate-300 transition">
                          <span className="flex items-center gap-1.5 text-[10.5px] font-bold text-slate-500 uppercase tracking-wider">
                            <span className="opacity-70 shrink-0 text-sky-600"><Icon size={14} /></span>
                            <span>{label}</span>
                          </span>
                          <div className="text-xs sm:text-[13px] font-semibold text-slate-800 break-words">{value}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <SopIncidentPanel event={ev} onUpdated={(next) => setLocal(next)} />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>,
    document.body,
  );
}
