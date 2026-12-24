import { Link, useLocation } from 'react-router-dom';
import { ArrowLeftRight, Building2, LayoutGrid } from 'lucide-react';
import { SECTOR_PICKER } from '@/lib/session';
import { findSector } from './sectors';
import { activeSectorFromLocation } from './sectorChoice';

/** Thẻ tổ chức trên header của dashboard sát hạch, giống bản gốc; bấm để đổi lĩnh vực. */
function ExamBrand() {
  return (
    <Link to={SECTOR_PICKER} title="Đổi lĩnh vực" className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-[0.75rem] border border-slate-200/90 dark:border-ioc-border bg-slate-50/90 dark:bg-ioc-panel2 shadow-2xs">
      <span className="w-8 h-8 rounded-lg bg-sky-600 dark:bg-sky-500 flex items-center justify-center text-white shrink-0 shadow-xs"><Building2 size={16} aria-hidden /></span>
      <span className="flex flex-col justify-center min-w-0 pr-1 max-w-[88px] min-[430px]:max-w-[150px] sm:max-w-[240px]">
        <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-ioc-text tracking-tight leading-tight truncate">ATIN_HCM</span>
        <span className="text-[0.625rem] text-slate-400 dark:text-ioc-muted font-medium leading-none mt-1 truncate">Quản lý và giám sát các trung tâm sát hạch lái xe</span>
      </span>
    </Link>
  );
}

/** Lĩnh vực đang xem trên header; bấm để quay lại trang chọn lĩnh vực. */
export function SectorSwitcher() {
  const { pathname, search } = useLocation();
  const cur = findSector(activeSectorFromLocation(pathname, search));
  if (cur?.layout === 'exam') return <ExamBrand />;
  const Icon = cur?.icon ?? LayoutGrid;
  const name = cur?.name ?? 'Tất cả lĩnh vực';
  return (
    <Link to={SECTOR_PICKER} aria-label={`${name}. Đổi lĩnh vực`} title="Đổi lĩnh vực"
      className="flex h-10 max-w-[136px] items-center gap-2 rounded-full border border-ioc-border2 bg-ioc-panel px-3.5 text-base font-semibold text-ioc-text hover:border-ioc-accent hover:text-ioc-accent focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ioc-accent sm:max-w-[260px]">
      <Icon size={18} className="shrink-0 text-ioc-accent" aria-hidden />
      <span className="truncate">{name}</span>
      <ArrowLeftRight size={15} className="shrink-0 text-ioc-muted" aria-hidden />
    </Link>
  );
}
