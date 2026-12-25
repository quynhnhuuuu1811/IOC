import clsx from 'clsx';
import { forwardRef } from 'react';
import { Spinner } from './Spinner';

const VARIANTS = {
  primary: 'bg-brand text-white hover:bg-brand-hover',
  secondary: 'bg-bg-card text-ink border border-line hover:bg-bg-muted',
  ghost: 'text-ink-soft hover:bg-bg-muted hover:text-ink',
  danger: 'bg-danger text-white hover:bg-rose-600',
};
const SIZES = { sm: 'h-8 px-3 text-xs', md: 'h-9 px-4 text-sm', icon: 'h-9 w-9 justify-center' };

export const Button = forwardRef(function Button({ variant = 'primary', size = 'md', icon: Icon, loading, className, children, ...rest }, ref) {
  return (
    <button ref={ref} type="button" disabled={loading || rest.disabled}
      className={clsx('inline-flex items-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 disabled:cursor-not-allowed disabled:opacity-50', VARIANTS[variant], SIZES[size], className)}
      {...rest}>
      {loading ? <Spinner className="h-4 w-4" /> : Icon && <Icon className="h-4 w-4" aria-hidden />}
      {children}
    </button>
  );
});
