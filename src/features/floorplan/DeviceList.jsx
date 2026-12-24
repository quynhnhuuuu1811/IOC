// Tab "Camera" / "IoT" ở cột trái trang Sơ đồ mặt bằng (GIS) — ô tìm kiếm, lọc Tất cả/Đã ghim/Chưa ghim, thẻ thiết bị.
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Camera, Crosshair, Eye, Radio, Trash2 } from 'lucide-react';

const TEXT = {
  camera: {
    search: 'Tìm camera theo tên, mã...', empty: 'Không tìm thấy camera phù hợp.',
    viewTitle: 'Xem trực tiếp Live Cam', pinTitle: 'Ghim vị trí GPS lên bản đồ', unpinTitle: 'Gỡ vị trí GPS',
  },
  iot: {
    search: 'Tìm IoT theo tên, mã, vị trí...', empty: 'Không tìm thấy thiết bị IoT phù hợp',
    viewTitle: 'Xem thông số thiết bị', pinTitle: 'Ghim vị trí GPS thiết bị IoT lên bản đồ', unpinTitle: 'Gỡ vị trí GPS',
  },
};

export function DeviceList({ kind, items, zones, flattened, selectedId, pinningId, canManage, onSelect, onView, onPin, onUnpin }) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('ALL');
  const t = TEXT[kind];
  const isCam = kind === 'camera';
  const pinned = items.filter((d) => d.isPinned).length;

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return items.filter((d) => {
      if (filter === 'PINNED' && !d.isPinned) return false;
      if (filter === 'UNPINNED' && d.isPinned) return false;
      if (!s) return true;
      return [d.name, d.code, d.device_code, d.zone_name, d.area_name, d.site_name, d.ip_address].some((v) => String(v ?? '').toLowerCase().includes(s));
    });
  }, [items, q, filter]);

  const accentOn = isCam ? 'bg-ioc-accent-bg border-ioc-accent ring-1 ring-ioc-accent shadow-md' : 'bg-ioc-ok-bg border-ioc-ok ring-1 ring-ioc-ok shadow-md';

  return (
    <div className="flex-1 flex flex-col min-h-0 gap-2.5">
      <div className="flex flex-col gap-2">
        <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder={t.search}
          className="w-full px-3 py-1.5 bg-ioc-panel2 border border-ioc-border rounded-[8px] text-xs text-ioc-text focus:outline-none focus:border-ioc-accent" />
        <div className="flex items-center gap-1 bg-ioc-panel2 p-1 rounded-[8px] border border-ioc-border text-[11px] font-bold">
          {[
            ['ALL', `Tất cả (${items.length})`, 'bg-ioc-accent text-ioc-accent-ink shadow-xs font-bold'],
            ['PINNED', `Đã ghim (${pinned})`, 'bg-ioc-ok text-white shadow-xs font-bold'],
            ['UNPINNED', `Chưa ghim (${items.length - pinned})`, 'bg-ioc-warn text-white font-extrabold shadow-xs'],
          ].map(([id, label, on]) => (
            <button key={id} type="button" onClick={() => setFilter(id)}
              className={clsx('flex-1 py-1 rounded-[6px] transition-all', filter === id ? on : 'text-ioc-muted hover:text-ioc-text')}>{label}</button>
          ))}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto flex flex-col gap-2 pr-1">
        {list.length === 0 ? (
          <div className="p-4 text-center text-xs text-ioc-muted bg-ioc-panel2/60 rounded-[10px] border border-ioc-border">{t.empty}</div>
        ) : list.map((d) => {
          const sel = String(d.id) === String(selectedId);
          const pinning = String(d.id) === String(pinningId);
          const zoneName = d.zone_name || zones.find((z) => String(z.id) === String(d.zone_id))?.name || '-';
          return (
            <div key={d.id} onClick={() => onSelect(d)}
              className={clsx('p-2.5 rounded-[10px] border transition-all flex flex-col gap-1.5 cursor-pointer', sel || pinning ? accentOn : 'bg-ioc-panel2 hover:bg-ioc-border/50 border-ioc-border')}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <div className={clsx('w-5 h-5 rounded-full flex items-center justify-center text-white shrink-0',
                    isCam ? (d.isOnline ? 'bg-ioc-accent' : 'bg-ioc-danger') : d.isOnline ? 'bg-ioc-ok' : d.isDegraded ? 'bg-ioc-warn text-white' : 'bg-ioc-off')}>
                    {isCam ? <Camera size={11} /> : <Radio size={11} />}
                  </div>
                  <span className="text-xs font-bold text-ioc-text truncate">{d.name || d.code}</span>
                </div>
                <span className={clsx('text-[10px] font-bold px-2.5 py-0.5 rounded-full shrink-0',
                  d.isPinned ? 'bg-ioc-ok-bg text-ioc-ok border border-ioc-ok/30' : 'bg-ioc-warn text-white font-bold border border-ioc-warn/60 shadow-xs')}>
                  {d.isPinned ? 'Đã ghim' : 'Có thể ghim'}
                </span>
              </div>
              <div className="flex items-center gap-1 text-[10px] text-ioc-muted font-medium truncate">
                <span className="text-ioc-accent font-semibold truncate max-w-[80px]" title={d.site_name || 'Site'}>{d.site_name || 'Site'}</span>
                {!flattened && (<><span>›</span><span className="text-cyan-400 font-semibold truncate max-w-[80px]" title={d.area_name || 'Area'}>{d.area_name || 'Area'}</span></>)}
                <span>›</span>
                <span className="text-ioc-text font-bold truncate max-w-[100px]" title={zoneName}>{zoneName}</span>
              </div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-ioc-muted">
                <span className="text-[10px] text-ioc-dim">{d.isPinned ? `${d.lng?.toFixed(5)}, ${d.lat?.toFixed(5)}` : 'Chưa có tọa độ GPS'}</span>
                <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                  <button type="button" onClick={() => onView?.(d)} title={t.viewTitle}
                    className="p-1 rounded-[6px] bg-ioc-panel hover:bg-ioc-border text-ioc-text transition-all border border-ioc-border cursor-pointer"><Eye size={12} /></button>
                  {canManage && (
                    <>
                      <button type="button" onClick={() => onPin(d)} title={t.pinTitle}
                        className={clsx('px-2 py-1 rounded-[6px] text-xs font-bold flex items-center gap-1 transition-all cursor-pointer',
                          pinning ? 'bg-ioc-warn text-white font-extrabold animate-pulse' : isCam ? 'bg-ioc-accent hover:opacity-90 text-ioc-accent-ink font-bold' : 'bg-ioc-ok hover:opacity-90 text-white font-bold')}>
                        <Crosshair size={12} /><span>{d.isPinned ? 'Dời vị trí' : 'Ghim'}</span>
                      </button>
                      {d.isPinned && (
                        <button type="button" onClick={() => onUnpin(d)} title={t.unpinTitle}
                          className="p-1 rounded-[6px] bg-ioc-panel hover:bg-ioc-danger-bg text-ioc-danger border border-ioc-danger/30 dark:border-ioc-border transition-all cursor-pointer"><Trash2 size={12} /></button>
                      )}
                    </>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
