// Tab "Cấu hình camera" (bản gốc: Tools — tab=camera-settings): xem trực tiếp + đọc/ghi profile ONVIF.
import { useCallback, useEffect, useState } from 'react';
import { AlertTriangle, Camera, Info, Loader, RefreshCw, Save, SlidersHorizontal } from 'lucide-react';
import { api, listOf, unwrap, useApi } from '@/lib/api';
import { useSnackbar } from '@/components/ui/Snackbar';
import { Button, Input, Select } from './ui';
import { ENCODING_LABELS } from './calc';
import { Field } from './RecordingCalculator';

const EMPTY_ENC = { encoding: '', resolution: '', fps: '', bitrate_limit: '' };
const encFrom = (prof) => {
  const v = prof?.video_encoder || {};
  return {
    encoding: v.encoding || '', resolution: v.width && v.height ? `${v.width}x${v.height}` : '',
    fps: v.fps != null ? String(v.fps) : '', bitrate_limit: v.bitrate_limit != null ? String(v.bitrate_limit) : '',
  };
};
const errMsg = (e, fb) => e?.data?.detail || e?.data?.message || e?.message || fb;
const CENTER = 'absolute inset-0 flex items-center justify-center gap-2 p-4 text-slate-400 text-sm text-center';

export default function CameraSettings() {
  const [toast, snackbar] = useSnackbar();
  const camQ = useApi('/cameras', { limit: 500 });
  const cameras = listOf(camQ.data);
  const [camId, setCamId] = useState('');
  const [loadingProfile, setLoadingProfile] = useState(false);
  const [profileError, setProfileError] = useState(null);
  const [settings, setSettings] = useState(null);
  const [token, setToken] = useState('');
  const [enc, setEnc] = useState(EMPTY_ENC);
  const [applying, setApplying] = useState(false);
  const [stream, setStream] = useState(null);
  const [streamLoading, setStreamLoading] = useState(false);
  const [streamError, setStreamError] = useState(null);

  const loadProfile = useCallback(async (id) => {
    if (!id) { setSettings(null); setToken(''); setEnc(EMPTY_ENC); return; }
    setLoadingProfile(true); setProfileError(null);
    try {
      const a = unwrap(await api.get(`/cameras/${id}/settings`));
      setSettings(a);
      const profs = Array.isArray(a?.profiles) ? a.profiles : [];
      const main = profs.find((p) => p.is_main) || profs[0];
      if (main) { setToken(main.token); setEnc(encFrom(main)); }
    } catch (e) {
      setProfileError(errMsg(e, 'Không đọc được cấu hình ONVIF'));
    } finally { setLoadingProfile(false); }
  }, []);

  useEffect(() => { if (camId) loadProfile(camId); }, [camId, loadProfile]);

  useEffect(() => {
    if (!camId) { setStream(null); setStreamError(null); return undefined; }
    let alive = true;
    setStreamLoading(true); setStreamError(null);
    api.get(`/cameras/${camId}/stream`).then((a) => { if (alive) setStream(unwrap(a)); })
      .catch((e) => { if (alive) setStreamError(errMsg(e, 'Không có dữ liệu stream')); })
      .finally(() => { if (alive) setStreamLoading(false); });
    return () => { alive = false; };
  }, [camId]);

  const profiles = Array.isArray(settings?.profiles) ? settings.profiles : [];
  const active = profiles.find((p) => p.token === token) || profiles[0] || null;
  const cur = active?.video_encoder || {};
  const curEnc = cur.encoding || '';
  const codecs = [...(active?.options?.codecs || [])];
  if (curEnc && !codecs.some((c) => c.encoding === curEnc)) codecs.unshift({ encoding: curEnc, resolutions: [], fps_range: null, bitrate_range: null });
  const codec = codecs.find((c) => c.encoding === (enc.encoding || curEnc)) || codecs[0] || null;
  const cam = cameras.find((c) => String(c.id) === String(camId));
  const camName = cam?.name || cam?.code || settings?.camera?.name || settings?.camera?.code || 'Camera';
  const maker = settings?.device_information?.Manufacturer || 'Camera';
  const model = settings?.device_information?.Model || cam?.code || camName;
  const curRes = cur.width && cur.height ? `${cur.width}x${cur.height}` : '';
  const resolutions = [...(codec?.resolutions || [])];
  if (curRes && !resolutions.some((r) => r.label === curRes)) resolutions.unshift({ width: cur.width, height: cur.height, label: curRes });
  const fpsRange = codec?.fps_range;
  const brRange = codec?.bitrate_range;
  const hasOptions = !!(codec && (resolutions.length > 0 || fpsRange?.min || fpsRange?.max || brRange?.min || brRange?.max));
  const setE = (k, v) => setEnc((p) => ({ ...p, [k]: v }));

  const pickProfile = (t) => {
    setToken(t);
    const p = profiles.find((x) => x.token === t);
    if (p) setEnc(encFrom(p));
  };

  const apply = async () => {
    if (!camId || !token) return;
    setApplying(true);
    try {
      const body = { profile_token: token };
      if (enc.encoding) body.encoding = enc.encoding;
      if (enc.resolution) { const [w, h] = enc.resolution.split('x').map(Number); if (w && h) { body.width = w; body.height = h; } }
      if (enc.fps !== '') { const f = Number(enc.fps); if (Number.isFinite(f) && f > 0) body.fps = f; }
      if (enc.bitrate_limit !== '') { const b = Number(enc.bitrate_limit); if (Number.isFinite(b) && b > 0) body.bitrate_limit = b; }
      await api.put(`/cameras/${camId}/settings`, body);
      await loadProfile(camId);
      toast('Đã áp dụng cấu hình camera thành công', 'success');
    } catch (e) {
      toast(errMsg(e, 'Không đọc được cấu hình ONVIF'), 'error');
    } finally { setApplying(false); }
  };

  const streamUrl = stream?.hls_proxy_url || stream?.hls_url || stream?.webrtc_url;
  const cameraOpts = [{ value: '', label: 'Chọn camera' }, ...cameras.map((c) => ({ value: String(c.id), label: c.name || c.code || c.id }))];

  let right;
  if (loadingProfile) {
    right = (
      <div className="flex items-center gap-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 text-sm font-semibold">
        <Loader className="animate-spin text-[#0065a8]" size={18} /><span>Đang đọc profile ONVIF media...</span>
      </div>
    );
  } else if (profileError) {
    right = (
      <div className="flex items-start gap-3 p-4 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-sm">
        <AlertTriangle className="shrink-0 mt-0.5" size={18} />
        <div><strong className="block font-bold mb-1">Không đọc được cấu hình ONVIF</strong><p className="text-xs leading-relaxed opacity-90 m-0">{profileError}</p></div>
      </div>
    );
  } else if (settings?.supported === false) {
    right = (
      <div className="flex flex-col gap-3 p-4 rounded-xl border border-amber-500/25 bg-amber-500/10">
        <div className="flex items-center gap-2 text-amber-700 dark:text-amber-400 font-bold text-sm">
          <AlertTriangle className="shrink-0" size={18} /><span>Không truy cập được cấu hình camera</span>
        </div>
        <div className="grid grid-cols-2 gap-3 max-sm:grid-cols-1">
          <div className="p-3 rounded-lg bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800">
            <span className="block text-slate-500 dark:text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Địa chỉ cấu hình</span>
            <strong className="block text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{settings?.diagnostic?.target || '—'}</strong>
          </div>
          <div className="p-3 rounded-lg bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800">
            <span className="block text-slate-500 dark:text-slate-400 text-[10px] font-bold uppercase tracking-wider mb-1">Camera</span>
            <strong className="block text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{settings?.camera?.name || settings?.camera?.code || '—'}</strong>
          </div>
        </div>
        <div className="flex gap-2.5 p-3 rounded-xl border border-amber-500/20 bg-amber-500/5 mt-1">
          <Info className="shrink-0 mt-0.5 text-amber-500" size={16} />
          <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            <strong className="block text-slate-800 dark:text-slate-100 font-bold mb-1">Xem trực tiếp vẫn có thể hoạt động</strong>
            <p className="m-0">Để thay đổi thông số camera từ xa, hệ thống cần kết nối tới cổng điều khiển ONVIF của camera. Nếu chỉ mở cổng xem hình ảnh, hệ thống vẫn có thể xem trực tiếp nhưng không thể thay đổi các cấu hình như độ phân giải, FPS hoặc chất lượng hình ảnh.</p>
          </div>
        </div>
      </div>
    );
  } else if (profiles.length === 0) {
    right = (
      <div className="flex items-center justify-center p-4 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400 text-sm font-semibold">
        Camera chưa có media profile ONVIF đọc được.
      </div>
    );
  } else {
    right = (
      <>
        <div className="flex items-center gap-2.5 mb-4 px-3.5 py-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800">
          <span className="shrink-0 text-slate-500 dark:text-slate-400 text-xs font-bold uppercase tracking-wider">{maker}</span>
          <strong className="min-w-0 text-xs font-bold text-slate-700 dark:text-slate-200 truncate">{camName} · {model}</strong>
        </div>
        <div className="grid grid-cols-2 gap-4 max-sm:grid-cols-1">
          <Field label="Luồng cấu hình">
            <Select value={token} onChange={pickProfile} options={profiles.map((p) => ({ value: p.token, label: p.name || p.token }))} />
          </Field>
          <Field label="Codec">
            <Select value={enc.encoding} onChange={(v) => setE('encoding', v)}
              options={codecs.length === 0 ? [{ value: '', label: 'Không có dữ liệu' }] : codecs.map((c) => ({ value: c.encoding, label: ENCODING_LABELS[c.encoding] || c.encoding }))} />
          </Field>
          <Field label="Độ phân giải">
            <Select value={enc.resolution} onChange={(v) => setE('resolution', v)}
              options={[{ value: '', label: 'Giữ nguyên' }, ...resolutions.map((r) => ({ value: r.label, label: r.label }))]} />
          </Field>
          <Field label="Tốc độ khung hình (FPS)">
            <Input type="number" min={fpsRange?.min || 1} max={fpsRange?.max || 60} value={enc.fps} onChange={(e) => setE('fps', e.target.value)} />
          </Field>
          <Field label="Băng thông (Bitrate)" className="col-span-2 max-sm:col-span-1">
            <div className="flex items-center gap-2.5">
              <Input type="number" min={brRange?.min || 1} max={brRange?.max || undefined} value={enc.bitrate_limit} onChange={(e) => setE('bitrate_limit', e.target.value)} />
              <span className="text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0">Kbps</span>
            </div>
          </Field>
        </div>
        {!hasOptions && (
          <div className="flex items-start gap-2.5 my-4 p-3 rounded-lg border border-amber-500/20 bg-amber-500/5 text-slate-600 dark:text-slate-300 text-xs leading-relaxed">
            <Info size={15} className="shrink-0 mt-0.5 text-amber-500" />
            <span>Camera cho đọc cấu hình hiện tại nhưng không công bố danh sách giá trị cho phép. Chỉ nên nhập thông số nằm trong dải camera đang hỗ trợ.</span>
          </div>
        )}
        <Button className="w-full h-10 mt-4" onClick={apply} disabled={applying || !token}>
          {applying ? <Loader className="animate-spin" size={15} /> : <Save size={15} />}
          <span>{applying ? 'Đang áp dụng...' : 'Áp dụng cấu hình'}</span>
        </Button>
      </>
    );
  }

  return (
    <section className="grid grid-cols-[minmax(0,0.95fr)_minmax(340px,1.05fr)] gap-4 items-start max-xl:grid-cols-1">
      {snackbar}
      <div className="flex flex-col gap-4">
        <article className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs min-w-0">
          <div className="flex justify-between items-center gap-4 mb-4">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-800 dark:text-slate-100 m-0">
              <Camera size={18} className="text-blue-600 dark:text-blue-400" /><span>Xem trực tiếp Camera</span>
            </h2>
          </div>
          <Field label="Chọn camera"><Select value={camId} onChange={setCamId} options={cameraOpts} ariaLabel="Chọn camera" /></Field>
          <div className="relative w-full aspect-video mt-4 overflow-hidden rounded-xl bg-slate-950 border border-slate-200 dark:border-slate-800">
            {!camId ? <div className={CENTER}>Vui lòng chọn camera để xem trực tiếp</div>
              : streamLoading ? <div className={CENTER}><Loader className="animate-spin text-[#0065a8]" size={18} /><span>Đang tải luồng xem...</span></div>
                : streamError ? <div className={`${CENTER} flex-col text-red-400`}><AlertTriangle size={18} /><span>{streamError}</span></div>
                  : streamUrl ? <video className="absolute inset-0 h-full w-full object-contain" src={streamUrl} autoPlay muted playsInline />
                    : <div className={CENTER}>Không có dữ liệu stream</div>}
          </div>
        </article>
      </div>

      <aside className="flex flex-col gap-4">
        <article className="bg-white dark:bg-[#0f172a] border border-slate-200 dark:border-slate-800 rounded-2xl p-4 shadow-xs">
          <div className="flex justify-between items-center gap-4 mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-800 dark:text-slate-100 m-0">
              <SlidersHorizontal size={18} className="text-blue-600 dark:text-blue-400" /><span>Cấu hình thông số Camera (ONVIF)</span>
            </h2>
            <Button variant="ghost" className="!w-[34px] !h-[34px] !p-0 shrink-0" onClick={() => loadProfile(camId)}
              disabled={!camId || loadingProfile || applying} title="Làm mới cấu hình ONVIF">
              <RefreshCw size={15} className={loadingProfile ? 'animate-spin' : ''} />
            </Button>
          </div>
          {right}
        </article>
      </aside>
    </section>
  );
}
