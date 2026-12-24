// "Cấu hình hiển thị Dashboard KCN" — nút thanh trượt cạnh tiêu đề bản đồ (bản gốc: Fi trong FloorplanDrawingPage).
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';
import { Check, Image, Map, MapPin, Sliders, Star, X } from 'lucide-react';

const MODES = [
  { id: 'image', Icon: Image, title: 'Sơ đồ mặt bằng ảnh tùy chỉnh', sub: 'Vẽ polygon trên ảnh bản đồ riêng tải lên', short: 'Ảnh mặt bằng' },
  { id: 'gis', Icon: Map, title: 'Bản đồ vệ tinh Google Map', sub: 'Vẽ polygon GPS trên bản đồ vệ tinh', short: 'Google Map' },
];

export function DashboardConfigModal({ open, onClose, sites = [], activeSite, activeOrganization, configuredModes = ['gis'], defaultMode = 'gis', onSave }) {
  const [siteId, setSiteId] = useState('');
  const [modes, setModes] = useState(configuredModes);
  const [def, setDef] = useState(defaultMode);
  const [isDefaultSite, setIsDefaultSite] = useState(false);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setSiteId(String(activeSite?.id ?? ''));
    setModes(configuredModes);
    setDef(defaultMode);
    setIsDefaultSite(!!(activeSite?.is_default || activeSite?.meta?.is_default));
    setError('');
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!open) return null;
  const site = sites.find((s) => String(s.id) === String(siteId)) || activeSite || null;

  const toggle = (id) => setModes((prev) => {
    if (prev.includes(id)) {
      if (prev.length === 1) { setError('Cần chọn ít nhất 1 thể loại hiển thị'); return prev; }
      const next = prev.filter((m) => m !== id);
      setError('');
      if (!next.includes(def)) setDef(next[0]);
      return next;
    }
    setError('');
    return [...prev, id];
  });
  const makeDefault = (id) => { setModes((prev) => (prev.includes(id) ? prev : [...prev, id])); setDef(id); setError(''); };

  const save = async () => {
    if (!modes.length) { setError('Cần chọn ít nhất 1 thể loại hiển thị'); return; }
    const d = modes.includes(def) ? def : modes[0];
    setSaving(true);
    try { await onSave?.([d, ...modes.filter((m) => m !== d)], d, siteId, isDefaultSite); onClose(); }
    catch { setError('Lỗi khi lưu cấu hình'); }
    finally { setSaving(false); }
  };

  const node = (
    <div className="modal-backdrop-smooth fixed inset-0 z-[210000] flex items-center justify-center p-4 bg-black/75 dark:bg-slate-950/85 backdrop-blur-[6px] font-sans"
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal-dialog-smooth w-full max-w-md rounded-[14px] bg-ioc-panel border border-ioc-border shadow-2xl text-ioc-text overflow-hidden relative z-10"
        role="dialog" aria-modal="true" aria-labelledby="dashboard-config-title" onMouseDown={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-ioc-border bg-ioc-panel2">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[8px] bg-ioc-accent/15 text-ioc-accent flex items-center justify-center"><Sliders size={18} /></div>
            <div>
              <h2 id="dashboard-config-title" className="text-sm font-bold text-ioc-text m-0">Cấu hình hiển thị Dashboard KCN</h2>
              {(site?.name || activeOrganization?.name) && <div className="text-xs text-ioc-muted font-medium truncate max-w-[260px]">{site?.name || activeOrganization?.name}</div>}
            </div>
          </div>
          <button type="button" onClick={onClose} className="p-1 rounded-[8px] text-ioc-muted hover:text-ioc-text hover:bg-ioc-border transition-colors cursor-pointer"><X size={18} /></button>
        </div>

        <div className="p-5 flex flex-col gap-4">
          {error && <div className="p-2.5 rounded-[8px] bg-red-500/10 border border-red-500/30 text-red-400 text-xs font-medium">{error}</div>}
          {(sites.length > 0 || site) && (
            <div className="flex flex-col gap-2 pb-3 border-b border-ioc-border">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-ioc-muted uppercase tracking-wider flex items-center gap-1.5">
                  <MapPin size={13} className="text-ioc-accent" /><span>Địa điểm áp dụng</span>
                </span>
                {site && (
                  <button type="button" onClick={() => setIsDefaultSite((v) => !v)}
                    className={clsx('px-2 py-0.5 rounded-[6px] text-[11px] font-bold flex items-center gap-1 border transition-all cursor-pointer',
                      isDefaultSite ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs' : 'bg-ioc-panel2 text-ioc-muted border-ioc-border hover:text-ioc-text hover:border-ioc-accent')}>
                    <Star size={11} className={isDefaultSite ? 'fill-current' : ''} /><span>Địa điểm mặc định</span>
                  </button>
                )}
              </div>
              {sites.length > 1 ? (
                <select value={siteId} onChange={(e) => {
                  setSiteId(e.target.value);
                  const s = sites.find((x) => String(x.id) === e.target.value);
                  setIsDefaultSite(!!(s?.is_default || s?.meta?.is_default));
                }}
                  className="w-full px-3 py-2 bg-ioc-panel2 border border-ioc-border rounded-[8px] text-xs font-semibold text-ioc-text focus:outline-none focus:border-ioc-accent cursor-pointer">
                  {sites.map((s) => <option key={s.id} value={String(s.id)}>{s.name} {s.is_default || s.meta?.is_default ? '★ (Mặc định)' : ''}</option>)}
                </select>
              ) : (
                <div className="px-3 py-2 bg-ioc-panel2 border border-ioc-border rounded-[8px] text-xs font-semibold text-ioc-text truncate">{site?.name || activeOrganization?.name}</div>
              )}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <span className="text-xs font-bold text-ioc-muted uppercase tracking-wider">Thể loại hiển thị ở trung tâm Dashboard</span>
            <div className="grid grid-cols-1 gap-2">
              {MODES.map(({ id, Icon, title, sub }) => {
                const on = modes.includes(id);
                return (
                  <div key={id} role="button" tabIndex={0} onClick={() => toggle(id)}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(id); } }}
                    className={clsx('flex items-center justify-between p-3 rounded-[10px] border transition-all cursor-pointer text-left',
                      on ? 'bg-ioc-accent/10 border-ioc-accent text-ioc-text' : 'bg-ioc-panel2 border-ioc-border text-ioc-muted')}>
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={clsx('w-8 h-8 rounded-[8px] flex items-center justify-center shrink-0', on ? 'bg-ioc-accent text-white' : 'bg-ioc-panel border border-ioc-border text-ioc-muted')}><Icon size={16} /></div>
                      <div className="flex flex-col min-w-0">
                        <span className="text-xs font-bold truncate">{title}</span>
                        <span className="text-[11px] text-ioc-muted truncate">{sub}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 ml-2">
                      {on && (
                        <button type="button" onClick={(e) => { e.stopPropagation(); makeDefault(id); }} title="Đặt làm mặc định"
                          className={clsx('px-2 py-1 rounded-[6px] text-[11px] font-bold flex items-center gap-1 border transition-all cursor-pointer',
                            def === id ? 'bg-amber-500 text-slate-950 border-amber-500 shadow-xs' : 'bg-ioc-panel text-ioc-muted border-ioc-border hover:text-ioc-text hover:border-ioc-accent')}>
                          <Star size={11} className={def === id ? 'fill-current' : ''} /><span>Mặc định</span>
                        </button>
                      )}
                      <div className={clsx('w-5 h-5 rounded-[6px] border flex items-center justify-center transition-colors', on ? 'bg-ioc-accent border-ioc-accent text-white' : 'border-ioc-border bg-ioc-panel')}>
                        {on && <Check size={12} strokeWidth={3} />}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2 border-t border-ioc-border">
            <span className="text-xs font-bold text-ioc-muted uppercase tracking-wider">Thể loại hiển thị mặc định</span>
            <div className={clsx('grid gap-2', modes.length > 1 ? 'grid-cols-2' : 'grid-cols-1')}>
              {MODES.filter((m) => modes.includes(m.id)).map(({ id, Icon, short }) => (
                <button key={id} type="button" onClick={() => makeDefault(id)}
                  className={clsx('flex items-center justify-center gap-2 p-2.5 rounded-[8px] border text-xs font-semibold transition-all cursor-pointer',
                    def === id ? 'bg-ioc-accent text-white border-ioc-accent shadow-xs' : 'bg-ioc-panel2 text-ioc-muted border-ioc-border hover:text-ioc-text')}>
                  <Icon size={14} /><span>{short}</span>
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 px-5 py-3.5 border-t border-ioc-border bg-ioc-panel2">
          <button type="button" onClick={onClose} disabled={saving}
            className="inline-flex items-center h-9 rounded-lg px-4 text-xs font-medium bg-bg-card text-ink border border-line hover:bg-bg-muted disabled:opacity-50">Hủy</button>
          <button type="button" onClick={save} disabled={saving || !modes.length}
            className="inline-flex items-center h-9 rounded-lg px-4 text-xs font-medium bg-brand text-white hover:bg-brand-hover disabled:opacity-50">{saving ? 'Đang lưu...' : 'Lưu'}</button>
        </div>
      </div>
    </div>
  );
  return createPortal(node, document.body);
}
