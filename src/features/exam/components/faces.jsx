import clsx from 'clsx';
import { UserRound } from 'lucide-react';
import { assetUrl } from '@/lib/api';

/** photo là số thứ tự ảnh minh họa, hoặc chuỗi data URL khi ảnh được tải lên */
const src = (photo) => (typeof photo === 'string' ? photo : assetUrl(`/exam/avatars/${photo}.svg`));

/** Ảnh khuôn mặt. variant="camera": ảnh chụp từ camera; blur: ảnh không rõ. */
export function Face({ photo, alt, variant = 'sample', blur, className }) {
  return (
    <span className={clsx('grid shrink-0 place-items-center overflow-hidden rounded-md',
      variant === 'camera' ? 'bg-slate-300 dark:bg-slate-600' : 'bg-sky-50 dark:bg-sky-950', className)}>
      {photo
        ? <img src={src(photo)} alt={alt} className={clsx('h-full w-full object-cover', variant === 'camera' && 'contrast-[.92] saturate-[.75]', blur && 'blur-[2px]')} />
        : <UserRound className="h-1/2 w-1/2 text-ink-mute" aria-label={alt} />}
    </span>
  );
}

/** Cặp ảnh đối chiếu: ảnh mẫu (từ CCCD) cạnh ảnh camera */
export function FacePair({ sample, capture, name, blur, bad, size = 'h-14 w-12' }) {
  return (
    <span className={clsx('flex shrink-0 gap-0.5 rounded-lg p-0.5 ring-1', bad ? 'ring-2 ring-ioc-danger' : 'ring-line')}>
      <Face photo={sample} alt={`Ảnh mẫu của ${name}`} className={size} />
      <Face photo={capture} alt="Ảnh camera chụp" variant="camera" blur={blur} className={size} />
    </span>
  );
}
