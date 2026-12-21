import { Loader2 } from 'lucide-react';
import clsx from 'clsx';

export const Spinner = ({ className }) => <Loader2 className={clsx('animate-spin text-brand', className ?? 'h-5 w-5')} aria-hidden />;

export const PageLoader = ({ label = 'Đang tải…' }) => (
  <div className="flex h-full min-h-[240px] items-center justify-center gap-2 text-ink-soft" role="status">
    <Spinner /> <span>{label}</span>
  </div>
);
