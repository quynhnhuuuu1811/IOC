import { useState } from 'react';
import { ImageUp, Search } from 'lucide-react';
import { listOf } from '@/lib/api';
import { Modal } from '@/components/ui/Modal';
import { Btn, errMsg } from './ui';

/** Hộp "Tìm bằng ảnh": tải ảnh khuôn mặt lên endpoint tìm kiếm (multipart), trả danh sách kết quả cho onResult. */
export function PhotoSearchModal({ open, onClose, endpoint, title, subtitle, extra = {}, onResult }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [threshold, setThreshold] = useState(70);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const pick = (f) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) { setError('Vui lòng chọn file ảnh.'); return; }
    if (f.size > 10 * 1024 * 1024) { setError('Kích thước tệp không được vượt quá 10MB'); return; }
    setError(''); setFile(f); setPreview(URL.createObjectURL(f));
  };
  const submit = async () => {
    if (!file) { setError('Vui lòng chọn ảnh để tìm kiếm khuôn mặt.'); return; }
    setBusy(true); setError('');
    try {
      const fd = new FormData();
      fd.append('file', file); fd.append('threshold', String(threshold / 100));
      for (const [k, v] of Object.entries(extra)) if (v) fd.append(k, v);
      const res = await fetch(`/api/v1${endpoint}`, { method: 'POST', body: fd });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body?.message || `HTTP ${res.status}`);
      onResult?.(listOf(body), threshold);
      onClose();
    } catch (e) { setError(errMsg(e, 'Tìm kiếm theo ảnh thất bại')); } finally { setBusy(false); }
  };

  return (
    <Modal open={open} onClose={onClose} title={title} size="md"
      footer={<><Btn size="md" onClick={onClose}>Hủy</Btn><Btn size="md" variant="primary" icon={Search} loading={busy} onClick={submit}>Tìm kiếm</Btn></>}>
      <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">{subtitle}</p>
      <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0]); }}
        className="flex min-h-[180px] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-4 text-center hover:border-blue-400 dark:border-slate-700 dark:bg-slate-800/50">
        {preview ? <img src={preview} alt="Ảnh dùng để tìm" className="max-h-48 rounded-lg object-contain" /> : (
          <><ImageUp size={28} className="text-blue-500" aria-hidden />
            <span className="text-sm font-semibold text-slate-600 dark:text-ink">Kéo và thả ảnh vào đây, hoặc click để chọn tệp</span>
            <span className="text-xs text-slate-500 dark:text-slate-400">Hỗ trợ định dạng JPG, JPEG, PNG, WEBP (Tối đa 10MB)</span></>
        )}
        <input type="file" accept="image/*" className="sr-only" onChange={(e) => pick(e.target.files?.[0])} />
      </label>
      <label className="mt-4 block text-xs font-semibold text-slate-600 dark:text-ink-soft">Tỷ lệ nhận diện tối thiểu: {threshold}%
        <input type="range" min={50} max={95} step={5} value={threshold} onChange={(e) => setThreshold(Number(e.target.value))} className="mt-2 w-full accent-blue-600" />
      </label>
      {error && <p className="mt-2 text-xs font-medium text-rose-700 dark:text-rose-300">{error}</p>}
    </Modal>
  );
}
