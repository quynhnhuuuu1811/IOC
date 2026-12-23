import { CircleAlert, ClipboardCheck, Clock3, UserRoundCheck, UserRoundMinus, Users } from 'lucide-react';
import clsx from 'clsx';

const CARD_TONE = {
  sky: 'bg-sky-50 text-sky-600 dark:bg-sky-900/40 dark:text-sky-300',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-900/40 dark:text-amber-300',
  red: 'bg-red-50 text-red-600 dark:bg-red-900/40 dark:text-red-300',
  slate: 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
  violet: 'bg-violet-50 text-violet-600 dark:bg-violet-900/40 dark:text-violet-300',
};
const TURN_CARDS = [
  ['', 'Tổng lượt thi', Users, 'sky'],
  ['valid', 'Hợp lệ', UserRoundCheck, 'emerald'],
  ['waiting', 'Chờ nhận diện', Clock3, 'amber'],
  ['review', 'Cần hậu kiểm', ClipboardCheck, 'red'],
  ['absent', 'Vắng mặt', UserRoundMinus, 'slate'],
  ['unclear', 'Chưa đủ căn cứ', CircleAlert, 'violet'],
];
const COLUMNS = { 4: 'xl:grid-cols-4', 5: 'md:grid-cols-3 xl:grid-cols-5', 6: 'md:grid-cols-3 xl:grid-cols-6' };

const CardBody = ({ label, Icon, tone, value, note }) => (
  <>
    <span className={clsx('grid h-11 w-11 shrink-0 place-items-center rounded-lg max-sm:hidden', CARD_TONE[tone])}><Icon size={22} aria-hidden /></span>
    <span className="min-w-0 flex-1">
      <span className="block truncate text-[13px] text-ink-soft">{label}</span>
      <span className="mt-0.5 flex items-baseline justify-between gap-2">
        <b className="text-[24px] font-semibold leading-tight tabular-nums text-ink">{value}</b>
        {note && <span className="text-[13px] tabular-nums text-ink-soft">{note}</span>}
      </span>
    </span>
  </>
);

/** Card chỉ để xem, số do màn hình tự tính. items: [{ label, Icon, tone, value, note }] */
export const InfoCards = ({ items }) => (
  <div className={clsx('mb-4 grid grid-cols-2 gap-3', COLUMNS[items.length])} role="group" aria-label="Thống kê">
    {items.map((x) => <div key={x.label} className="flex min-w-0 items-center gap-3 rounded-xl border border-line bg-bg-card p-4"><CardBody {...x} /></div>)}
  </div>
);

/** Card của lượt thi, tỷ lệ tính trên tổng số dòng đang khớp bộ lọc. Nhóm Chưa đủ căn cứ chỉ hiện khi có. */
export function TurnCards({ rows }) {
  const items = TURN_CARDS.map(([key, label, Icon, tone]) => {
    const value = key ? rows.filter((r) => r.stateKey === key).length : rows.length;
    const share = rows.length ? (value / rows.length) * 100 : 0;
    return { key, label, Icon, tone, value, note: key && `${share.toLocaleString('vi-VN', { maximumFractionDigits: 1 })}%` };
  });
  return <InfoCards items={items.filter((x) => x.key !== 'unclear' || x.value > 0)} />;
}
