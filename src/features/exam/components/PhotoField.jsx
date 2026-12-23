import { useEffect, useRef, useState } from 'react';
import { Camera, ImageUp, X } from 'lucide-react';
import clsx from 'clsx';
import { Face } from './faces';
import { FOCUS, FieldError } from './parts';
import { PHOTO_ACCEPT, readPhoto } from '../data/photos';

const BUTTON = clsx(FOCUS, 'inline-flex h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-line-strong bg-bg-card px-2 text-[13px] font-medium text-ink transition-colors hover:bg-bg-muted');

/** Khung ảnh nhận diện: tải ảnh từ máy, kéo thả, hoặc chụp bằng webcam. Chọn xong hiện ảnh ngay trong khung. */
export function PhotoField({ label, photo, name, onChange, className }) {
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const [stream, setStream] = useState(null);
  const input = useRef(null);
  const video = useRef(null);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  // Tắt webcam khi chụp xong, hủy hoặc rời khỏi màn
  useEffect(() => {
    if (!stream) return undefined;
    video.current.srcObject = stream;
    return () => stream.getTracks().forEach((t) => t.stop());
  }, [stream]);

  const pick = async (file) => {
    if (!file) return;
    setError('');
    setStream(null);
    try { onChange(await readPhoto(file)); } catch (e) { setError(e.message); }
  };
  const openCamera = async () => {
    setError('');
    try {
      const opened = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' } });
      if (alive.current) setStream(opened); else opened.getTracks().forEach((t) => t.stop());
    } catch (e) {
      setError(e.name === 'NotAllowedError' ? 'Trình duyệt đang chặn webcam. Cho phép dùng camera rồi thử lại.' : 'Không mở được webcam trên máy này.');
    }
  };
  const capture = () => {
    const { videoWidth: w, videoHeight: h } = video.current;
    if (!w) return;
    // Cắt giữa khung theo tỷ lệ 3:4, đúng phần đang nhìn thấy
    const width = Math.min(w, (h * 3) / 4);
    const canvas = document.createElement('canvas');
    canvas.width = 480;
    canvas.height = 640;
    canvas.getContext('2d').drawImage(video.current, (w - width) / 2, 0, width, h, 0, 0, 480, 640);
    onChange(canvas.toDataURL('image/jpeg', 0.85));
    setStream(null);
  };

  return (
    <div className={className}>
      {label && <span className="mb-2 block text-[14px] font-medium text-ink">{label}</span>}
      <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}
        className={clsx('overflow-hidden rounded-xl border', !photo && !stream && 'border-2 border-dashed', over ? 'border-brand bg-brand/10' : error ? 'border-ioc-danger' : 'border-line-strong')}>
        {stream ? <video ref={video} autoPlay playsInline muted aria-label="Hình từ webcam" className="aspect-[3/4] w-full bg-slate-900 object-cover" />
          : photo ? <Face photo={photo} alt={`Ảnh nhận diện${name ? ` của ${name}` : ''}`} className="aspect-[3/4] w-full !rounded-none" />
            : <span className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-1.5 px-4 text-center text-[13px] text-ink-soft"><ImageUp size={30} className="mb-1 text-brand-primary dark:text-ioc-accent" aria-hidden /><span className="text-[14px] font-medium text-ink">Chưa có ảnh</span>Kéo ảnh vào đây hoặc dùng nút bên dưới</span>}
      </div>
      <input ref={input} type="file" accept={PHOTO_ACCEPT} aria-label="Chọn ảnh nhận diện" tabIndex={-1} onChange={(e) => { pick(e.target.files[0]); e.target.value = ''; }} className="sr-only" />
      <div className="mt-3 flex gap-2">
        {stream ? (
          <>
            <button type="button" onClick={capture} className={clsx(BUTTON, '!border-transparent !bg-brand-primary !text-white hover:!bg-brand-hover')}><Camera size={16} aria-hidden />Chụp</button>
            <button type="button" onClick={() => setStream(null)} className={BUTTON}><X size={16} aria-hidden />Tắt webcam</button>
          </>
        ) : (
          <>
            <button type="button" onClick={() => input.current.click()} className={BUTTON}><ImageUp size={16} aria-hidden />Tải ảnh</button>
            <button type="button" onClick={openCamera} className={BUTTON}><Camera size={16} aria-hidden />Webcam</button>
          </>
        )}
      </div>
      <div role="alert">{error && <FieldError className="mt-2">{error}</FieldError>}</div>
    </div>
  );
}
