// /tools — Công Cụ & Tiện ích (bản gốc: Tools): Giám sát MTX Ingress, Cấu hình ghi hình, Cấu hình nhanh Camera.
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Wrench, Radio, Video, Settings, Search, RefreshCw, CheckCircle2, AlertTriangle, X } from 'lucide-react';
import { api, useApi, listOf, unwrap } from '@/lib/api';
import { Button } from '@/components/ui/Button';

const TABS = [
  { id: 'mtx-ingress', label: 'Giám sát đường truyền (MTX Ingress)', icon: Radio },
  { id: 'recording', label: 'Ghi hình Camera', icon: Video },
  { id: 'camera-settings', label: 'Cấu hình Camera', icon: Settings },
];

export default function ToolsPage() {
  const [tab, setTab] = useState('mtx-ingress');
  const [search, setSearch] = useState('');
  const [stateFilter, setStateFilter] = useState('all');
  const [busyId, setBusyId] = useState(null);
  const [notice, setNotice] = useState('');

  const mtxQ = useApi('/cameras/monitor/mtx-ingress');
  const camQ = useApi('/cameras', { limit: 200 });

  const mtx = unwrap(mtxQ.data) ?? {};
  const mtxItems = useMemo(() => {
    const t = search.trim().toLowerCase();
    return (Array.isArray(mtx.items) ? mtx.items : []).filter((it) => {
      if (stateFilter === 'active' && !it.ready) return false;
      if (stateFilter === 'problem' && it.ready) return false;
      if (t && !`${it.camera_name || ''} ${it.camera_code || ''} ${it.mtx_path || ''} ${it.message || ''}`.toLowerCase().includes(t)) return false;
      return true;
    });
  }, [mtx.items, search, stateFilter]);

  const cameras = useMemo(() => {
    const t = search.trim().toLowerCase();
    return listOf(camQ.data).filter((c) => !t || `${c.name || ''} ${c.code || ''} ${c.ip_address || ''}`.toLowerCase().includes(t));
  }, [camQ.data, search]);

  const toggleRecording = async (cam) => {
    setBusyId(cam.id); setNotice('');
    try {
      const next = !cam.recording_enabled;
      await api.patch(`/cameras/${cam.id}`, { recording_enabled: next });
      setNotice(`Đã ${next ? 'bật' : 'tắt'} ghi hình cho camera ${cam.name || cam.code}.`);
      camQ.refetch();
    } catch (e) { setNotice(e.message || 'Không thể cập nhật cấu hình ghi hình.'); } finally { setBusyId(null); }
  };

  return (
    <div className="flex w-full flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-bg-card p-4 shadow-sm">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand/10 text-sky-700 dark:text-sky-400"><Wrench size={20} /></div>
          <div>
            <h1 className="m-0 text-lg font-bold text-ink">Công Cụ &amp; Tiện ích Vận hành</h1>
            <p className="m-0 text-xs text-ink-soft">Chẩn đoán luồng MediaMTX, bật/tắt ghi hình và kiểm tra nhanh thông số camera.</p>
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={() => { mtxQ.refetch(); camQ.refetch(); }} disabled={mtxQ.isFetching || camQ.isFetching}>
          <RefreshCw size={14} className={mtxQ.isFetching || camQ.isFetching ? 'animate-spin' : ''} /> Làm mới
        </Button>
      </div>

      <div className="inline-flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-xl border border-line bg-bg-muted p-1">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className={clsx('flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all',
              tab === t.id ? 'bg-bg-card text-sky-700 dark:text-sky-400 shadow-sm' : 'text-ink-soft hover:text-ink')}>
            <t.icon size={14} />{t.label}
          </button>
        ))}
      </div>

      {notice && <div className="rounded-xl border border-brand/20 bg-brand/5 px-4 py-2 text-xs font-semibold text-sky-700 dark:text-sky-400">{notice}</div>}

      <div className="flex flex-col gap-3 rounded-2xl border border-line bg-bg-card p-4 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-mute" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Tìm theo tên camera, mã, đường dẫn..."
              className="h-9 w-full rounded-lg border border-line bg-bg pl-9 pr-8 text-sm text-ink outline-none focus:border-brand" />
            {search && <button type="button" onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-ink-mute hover:text-ink"><X size={14} /></button>}
          </div>
          {tab === 'mtx-ingress' && (
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300"><CheckCircle2 size={13} />Hoạt động: {mtx.active_count ?? 0}</span>
              <span className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-2.5 py-1 font-semibold text-rose-700 dark:border-rose-800 dark:bg-rose-950/50 dark:text-rose-300"><AlertTriangle size={13} />Sự cố: {mtx.issue_count ?? 0}</span>
              <select value={stateFilter} onChange={(e) => setStateFilter(e.target.value)} className="h-8 rounded-lg border border-line bg-bg px-2.5 text-xs font-semibold">
                <option value="all">Tất cả luồng</option><option value="active">Đang phát</option><option value="problem">Có sự cố</option>
              </select>
            </div>
          )}
        </div>

        {tab === 'mtx-ingress' && (
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="bg-bg-muted text-xs uppercase text-ink-soft">
                <tr><th className="px-4 py-3">Camera</th><th className="px-4 py-3">MTX Path</th><th className="px-4 py-3">Trạng thái</th><th className="px-4 py-3 text-right">Bitrate</th><th className="px-4 py-3 text-center">Readers</th><th className="px-4 py-3">Chẩn đoán</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {mtxQ.isLoading ? <tr><td colSpan={6} className="py-10 text-center text-xs text-ink-soft">Đang kiểm tra đường truyền MTX Ingress...</td></tr>
                  : mtxItems.length === 0 ? <tr><td colSpan={6} className="py-10 text-center text-xs text-ink-soft">Không có luồng nào phù hợp.</td></tr>
                    : mtxItems.map((it) => (
                      <tr key={it.camera_id || it.camera_code} className="hover:bg-bg-muted/50">
                        <td className="px-4 py-3"><div className="font-semibold text-ink">{it.camera_name || it.camera_code}</div><div className="font-mono text-xs text-ink-soft">{it.camera_code}</div></td>
                        <td className="px-4 py-3 font-mono text-xs text-sky-700 dark:text-sky-400">{it.mtx_path || '—'}</td>
                        <td className="px-4 py-3">
                          {it.ready
                            ? <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"><CheckCircle2 size={12} />Sẵn sàng</span>
                            : <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-semibold text-rose-700 dark:bg-rose-950/50 dark:text-rose-300"><AlertTriangle size={12} />{it.status || 'Lỗi'}</span>}
                        </td>
                        <td className="whitespace-nowrap px-4 py-3 text-right font-mono text-xs">{Number(it.bitrate_mbps || 0).toFixed(2)} Mbps</td>
                        <td className="px-4 py-3 text-center font-mono text-xs">{it.readers ?? 0}</td>
                        <td className="max-w-xl truncate px-4 py-3 text-xs text-ink-soft" title={it.message}>{it.message || 'Hoạt động bình thường'}</td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'recording' && (
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead className="bg-bg-muted text-xs uppercase text-ink-soft">
                <tr><th className="px-4 py-3">Camera</th><th className="px-4 py-3">Mã</th><th className="px-4 py-3">Trạng thái kết nối</th><th className="px-4 py-3 text-center">Ghi hình</th><th className="px-4 py-3 text-right">Thao tác</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {cameras.length === 0 ? <tr><td colSpan={5} className="py-10 text-center text-xs text-ink-soft">Không tìm thấy camera nào.</td></tr>
                  : cameras.map((c) => (
                    <tr key={c.id} className="hover:bg-bg-muted/50">
                      <td className="px-4 py-3 font-semibold text-ink">{c.name || c.code}</td>
                      <td className="px-4 py-3 font-mono text-xs text-ink-soft">{c.code}</td>
                      <td className="px-4 py-3 text-xs"><span className={clsx('rounded-full px-2.5 py-0.5 font-semibold', String(c.status || 'ONLINE').toUpperCase() === 'ONLINE' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300' : 'bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300')}>{c.status || 'ONLINE'}</span></td>
                      <td className="px-4 py-3 text-center text-xs font-semibold">{c.recording_enabled ? <span className="text-emerald-700 dark:text-emerald-300">Đang bật</span> : <span className="text-ink-mute">Đang tắt</span>}</td>
                      <td className="px-4 py-3 text-right">
                        <Button size="sm" variant={c.recording_enabled ? 'secondary' : 'primary'} loading={busyId === c.id} onClick={() => toggleRecording(c)}>
                          {c.recording_enabled ? 'Tắt ghi hình' : 'Bật ghi hình'}
                        </Button>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}

        {tab === 'camera-settings' && (
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[780px] border-collapse text-left text-sm">
              <thead className="bg-bg-muted text-xs uppercase text-ink-soft">
                <tr><th className="px-4 py-3">Camera</th><th className="px-4 py-3">IP / Cổng</th><th className="px-4 py-3">Giao thức</th><th className="px-4 py-3">Luồng chính</th><th className="px-4 py-3">Khu vực</th></tr>
              </thead>
              <tbody className="divide-y divide-line">
                {cameras.length === 0 ? <tr><td colSpan={5} className="py-10 text-center text-xs text-ink-soft">Không tìm thấy camera nào.</td></tr>
                  : cameras.map((c) => (
                    <tr key={c.id} className="hover:bg-bg-muted/50">
                      <td className="px-4 py-3"><div className="font-semibold text-ink">{c.name || c.code}</div><div className="font-mono text-xs text-ink-soft">{c.code}</div></td>
                      <td className="px-4 py-3 font-mono text-xs">{c.ip_address ? `${c.ip_address}:${c.rtsp_port || 554}` : '—'}</td>
                      <td className="px-4 py-3 font-mono text-xs uppercase">{c.protocol || 'RTSP'}</td>
                      <td className="max-w-xs truncate px-4 py-3 font-mono text-xs text-ink-soft">{c.main_stream ? 'rtsp://••••••••' : '—'}</td>
                      <td className="px-4 py-3 text-xs text-ink-soft">{c.area_name || c.site_name || '—'}</td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
