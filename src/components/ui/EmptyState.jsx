import { Inbox, AlertTriangle } from 'lucide-react';

export const EmptyState = ({ title = 'Chưa có dữ liệu', description, icon: Icon = Inbox }) => (
  <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-ink-soft">
    <Icon className="h-8 w-8 text-ink-mute" aria-hidden />
    <p className="font-medium text-ink">{title}</p>
    {description && <p className="max-w-md text-xs">{description}</p>}
  </div>
);

export const ErrorState = ({ error }) => (
  <EmptyState icon={AlertTriangle} title="Không tải được dữ liệu" description={error?.message} />
);
