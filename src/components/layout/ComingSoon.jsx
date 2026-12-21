import { Construction } from 'lucide-react';
import { PageHeader } from '@/components/ui/PageHeader';

/** Trang chưa chuyển xong. `legacy` = tên chunk trong legacy/public/assets để đối chiếu khi viết lại. */
export function ComingSoon({ title, legacy }) {
  return (
    <>
      <PageHeader title={title} />
      <div className="card flex flex-col items-center gap-2 py-16 text-center text-ink-soft">
        <Construction className="h-8 w-8 text-amber-500" aria-hidden />
        <p className="font-medium text-ink">Màn hình này đang được chuyển sang React</p>
        {legacy && <p className="text-xs">Bản gốc: <code className="rounded bg-bg-muted px-1">legacy/public/assets/{legacy}-*.js</code> · xem bằng <code className="rounded bg-bg-muted px-1">npm run legacy</code></p>}
      </div>
    </>
  );
}
