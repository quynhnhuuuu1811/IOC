import { Camera, ScanFace } from 'lucide-react';
import clsx from 'clsx';
import { HeaderTabs } from '@/components/layout/HeaderSlot';
import { FOCUS } from './parts';
import { DEVICE_TYPES } from '../data/mockData';

const TABS = [['camera', DEVICE_TYPES.camera, Camera], ['face', DEVICE_TYPES.face, ScanFace]];

/** Kiểu tab theo thanh tab trên header của AIOC (module Nhận diện khuôn mặt). tabs: [[key, tên, Icon]] */
const TabBar = ({ label, tabs, value, onChange, className }) => (
  <nav aria-label={label} className={clsx('flex min-h-[2.57rem] w-max items-center gap-1 rounded-xl border border-slate-200/50 bg-slate-100/60 p-[2px] dark:border-ioc-border dark:bg-ioc-panel2', className)}>
    {tabs.map(([key, text, Icon]) => {
      const on = key === value;
      return (
        <button key={key} type="button" aria-current={on ? 'page' : undefined} onClick={() => onChange(key)}
          className={clsx(FOCUS, 'header-tab ioc-tab inline-flex min-h-[2.14rem] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-[13px] transition-all duration-150',
            on ? 'border-sky-400/80 bg-sky-50/90 font-semibold !text-[#0284c7] shadow-xs dark:border-sky-500/40 dark:bg-sky-500/15 dark:!text-sky-400'
              : 'border-transparent font-semibold text-slate-600 hover:!bg-white hover:!text-slate-900 hover:shadow-2xs dark:text-ioc-muted dark:hover:!bg-ioc-panel dark:hover:!text-ioc-text')}>
          <Icon size={13} className={clsx('shrink-0', on ? 'text-[#0284c7] dark:text-sky-400' : 'text-slate-400 dark:text-ioc-muted')} aria-hidden />
          {text}
        </button>
      );
    })}
  </nav>
);

/** Các tab của một màn, nằm trên header. Header chung ẩn chỗ đặt tab trên màn nhỏ nên ở đó tab nằm đầu trang. */
export const PageTabs = (props) => (
  <>
    <HeaderTabs><TabBar {...props} className="-ml-1" /></HeaderTabs>
    <TabBar {...props} className="mb-3 lg:hidden" />
  </>
);

export const DeviceTabs = (props) => <PageTabs label="Loại thiết bị" tabs={TABS} {...props} />;
