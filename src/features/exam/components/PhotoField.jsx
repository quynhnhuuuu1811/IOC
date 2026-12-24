import { useRef, useState } from 'react';
import { ImageUp } from 'lucide-react';
import clsx from 'clsx';
import { Face } from './faces';
import { FOCUS, FieldError } from './parts';
import { PHOTO_ACCEPT, readPhoto } from '../data/photos';

const BUTTON = clsx(FOCUS, 'mt-3 inline-flex h-10 w-full items-center justify-center gap-2 whitespace-nowrap rounded-lg border border-line-strong bg-bg-card px-2 text-[13px] font-medium text-ink transition-colors hover:bg-bg-muted');

/** Khung ảnh nhận diện: tải ảnh từ máy hoặc kéo thả vào khung. Chọn xong hiện ảnh ngay trong khung. */
export function PhotoField({ label, photo, name, onChange, className }) {
  const [error, setError] = useState('');
  const [over, setOver] = useState(false);
  const input = useRef(null);

  const pick = async (file) => {
    if (!file) return;
    setError('');
    try { onChange(await readPhoto(file)); } catch (e) { setError(e.message); }
  };

  return (
    <div className={className}>
      {label && <span className="mb-2 block text-[14px] font-medium text-ink">{label}</span>}
      <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}
        className={clsx('overflow-hidden rounded-xl border', !photo && 'border-2 border-dashed', over ? 'border-brand bg-brand/10' : error ? 'border-ioc-danger' : 'border-line-strong')}>
        {photo ? <Face photo={photo} alt={`Ảnh nhận diện${name ? ` của ${name}` : ''}`} className="aspect-[3/4] w-full !rounded-none" />
          : <span className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-1.5 px-4 text-center text-[13px] text-ink-soft"><ImageUp size={30} className="mb-1 text-brand-primary dark:text-ioc-accent" aria-hidden /><span className="text-[14px] font-medium text-ink">Chưa có ảnh</span>Kéo ảnh vào đây hoặc dùng nút bên dưới</span>}
      </div>
      <input ref={input} type="file" accept={PHOTO_ACCEPT} aria-label="Chọn ảnh nhận diện" tabIndex={-1} onChange={(e) => { pick(e.target.files[0]); e.target.value = ''; }} className="sr-only" />
      <button type="button" onClick={() => input.current.click()} className={BUTTON}><ImageUp size={16} aria-hidden />Tải ảnh</button>
      <div role="alert">{error && <FieldError className="mt-2">{error}</FieldError>}</div>
    </div>
  );
}
