import { useState } from 'react';
import clsx from 'clsx';
import { Megaphone, Mic, BellRing } from 'lucide-react';
import { usePopover, PopoverPanel } from './Popover';

/**
 * Nút "Nói qua loa" và hộp đàm thoại PTT (bản gốc: SpeakerPttPopover, dữ liệu /speakers/options).
 * Bản mirror không có âm thanh thật: nút nhấn để nói chỉ đổi trạng thái.
 */
export function SpeakerButton({ camera, options }) {
  const pop = usePopover(300);
  const [talking, setTalking] = useState(false);
  const speakers = Array.isArray(options?.speakers) ? options.speakers : [];
  const assigned = options?.assignedByCamera?.[camera.id];
  const list = assigned ? speakers.filter((s) => [].concat(assigned).map(String).includes(String(s.id))) : speakers;
  const [sel, setSel] = useState('');
  const canPtt = options?.canPtt !== false;

  return (
    <div className="relative">
      <button ref={pop.triggerRef} type="button" onClick={() => pop.setOpen((o) => !o)} title="Nói qua loa"
        className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-md border border-slate-200/80 bg-slate-100 text-slate-600 transition-all hover:bg-slate-200 hover:text-slate-900 dark:border-transparent dark:bg-white/10 dark:text-white/80">
        <Megaphone size={16} />
      </button>
      <PopoverPanel pop={pop} className="z-[10001] flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-3 text-slate-900 shadow-2xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        <div className="flex items-center gap-2 text-sm font-bold"><Megaphone size={16} className="text-blue-600" />Loa thông báo IP</div>
        {list.length === 0 ? (
          <p className="rounded-lg border border-dashed border-slate-200 p-3 text-center text-xs text-slate-500 dark:text-slate-400 dark:border-slate-700">Chưa có loa IP khả dụng</p>
        ) : (
          <select value={sel} onChange={(e) => setSel(e.target.value)} className="h-8 w-full rounded-lg border border-slate-200 bg-white px-2 text-xs dark:border-slate-700 dark:bg-slate-800">
            <option value="">Chọn loa IP</option>
            {list.map((s) => <option key={s.id} value={s.id}>{s.name || s.code}</option>)}
          </select>
        )}
        <button type="button" disabled={!canPtt || list.length === 0} onClick={() => setTalking((t) => !t)}
          className={clsx('flex h-10 items-center justify-center gap-2 rounded-lg text-xs font-bold text-white transition-all disabled:cursor-not-allowed disabled:opacity-40',
            talking ? 'animate-pulse bg-rose-600 hover:bg-rose-500' : 'bg-blue-600 hover:bg-blue-500')}>
          <Mic size={16} />{talking ? 'Nhấn để dừng' : 'Nhấn để nói'}
        </button>
        <button type="button" disabled={list.length === 0} className="flex h-8 items-center justify-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 text-xs font-semibold text-amber-700 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40 dark:border-amber-800 dark:bg-amber-950/40 dark:text-amber-400">
          <BellRing size={14} />Phát cảnh báo
        </button>
      </PopoverPanel>
    </div>
  );
}
