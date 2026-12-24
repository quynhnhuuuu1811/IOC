import { useRef, useState } from 'react';
import { ImageUp } from 'lucide-react';
import clsx from 'clsx';
import { Face } from './faces';
import { LABEL } from './Dialog';
import { Action, FieldError } from './parts';
import { FileInput } from './inputs';
import { PHOTO_ACCEPT, readPhoto } from '../data/photos';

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
      {label && <span className={`mb-1.5 ${LABEL}`}>{label}</span>}
      <div onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); }}
        className={clsx('overflow-hidden rounded-xl border', !photo && 'border-2 border-dashed', over ? 'border-brand bg-brand/10' : error ? 'border-ioc-danger' : 'border-line-strong')}>
        {photo ? <Face photo={photo} alt={`Ảnh nhận diện${name ? ` của ${name}` : ''}`} className="aspect-[3/4] w-full !rounded-none" />
          : <span className="flex aspect-[3/4] w-full flex-col items-center justify-center gap-1.5 px-4 text-center text-xs font-medium text-ink-soft"><ImageUp size={30} className="mb-1 text-brand-primary dark:text-ioc-accent" aria-hidden />Kéo ảnh vào đây</span>}
      </div>
      <FileInput inputRef={input} accept={PHOTO_ACCEPT} aria-label="Chọn ảnh nhận diện" tabIndex={-1} onFiles={([file]) => pick(file)} />
      <Action icon={ImageUp} className="mt-3 w-full" onClick={() => input.current.click()}>Tải ảnh</Action>
      <div role="alert">{error && <FieldError className="mt-2">{error}</FieldError>}</div>
    </div>
  );
}
