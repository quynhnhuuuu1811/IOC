import { useEffect, useRef, useState } from 'react';
import { CircleAlert, CircleCheck, IdCard, ScanLine } from 'lucide-react';
import clsx from 'clsx';
import { Action, TextButton } from './parts';
import { SAMPLE_CARD, listenReader, parseQr } from '../data/cardReader';

const QUIET = 500; // đầu quét không gửi phím Enter thì sau ngần này mili giây không gõ thêm là đã hết chuỗi

const BOX = 'flex min-h-[4rem] flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border px-4 py-2.5';
const BOX_TONE = {
  brand: 'border-sky-200 bg-sky-50 text-sky-900 dark:border-sky-800/70 dark:bg-sky-950/50 dark:text-sky-200',
  success: 'border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-200',
  danger: 'border-rose-200 bg-rose-50 text-rose-900 dark:border-rose-800/70 dark:bg-rose-950/50 dark:text-rose-200',
};

/** Khung đang chờ thẻ: nhận chuỗi từ đầu quét QR qua ô nhập ẩn, đồng thời nghe máy đọc chip */
function Waiting({ onCard, onStop }) {
  const [online, setOnline] = useState(false);
  const [failed, setFailed] = useState(false);
  const [focused, setFocused] = useState(false);
  const input = useRef(null);
  const timer = useRef(0);
  const found = useRef(onCard);
  useEffect(() => { found.current = onCard; });

  useEffect(() => {
    input.current.focus();
    const stop = listenReader({ onStatus: setOnline, onCard: (card) => found.current(card), onError: () => setFailed(true) });
    return () => { stop(); window.clearTimeout(timer.current); };
  }, []);

  const read = () => {
    window.clearTimeout(timer.current);
    const text = input.current.value;
    input.current.value = '';
    if (!text.trim()) return;
    const card = parseQr(text);
    if (card) onCard(card); else setFailed(true);
  };
  const typing = () => { setFailed(false); window.clearTimeout(timer.current); timer.current = window.setTimeout(read, QUIET); };
  const endKey = (e) => {
    if (e.key !== 'Enter' && !(e.key === 'Tab' && input.current.value)) return;
    e.preventDefault(); // phím kết thúc của đầu quét, không phải lệnh lưu form
    read();
  };
  const text = failed ? 'Không đọc được thẻ. Đặt lại thẻ hoặc quét lại mã QR.' : focused ? 'Đặt thẻ CCCD lên máy đọc hoặc quét mã QR trên thẻ' : 'Bấm vào khung này trước khi quét mã QR';
  const Icon = failed ? CircleAlert : ScanLine;

  return (
    <div className={clsx(BOX, BOX_TONE[failed ? 'danger' : 'brand'], focused && 'ring-2 ring-sky-500/30')}>
      <label className="flex min-w-0 flex-[1_1_18rem] cursor-pointer items-center gap-3">
        <input ref={input} aria-label="Dữ liệu từ máy quét CCCD" autoComplete="off" onInput={typing} onKeyDown={endKey} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)} className="sr-only" />
        <Icon size={22} className={clsx('shrink-0', !failed && focused && 'animate-pulse motion-reduce:animate-none')} aria-hidden />
        <span className="min-w-0">
          <span role="status" className="block text-[13px] font-semibold">{text}</span>
          <span className="mt-0.5 block text-xs font-medium opacity-80">Máy đọc chip: {online ? 'đã kết nối' : 'chưa kết nối'}</span>
        </span>
      </label>
      <span className="flex items-center gap-1">
        {SAMPLE_CARD && <TextButton onClick={() => onCard(SAMPLE_CARD)}>Dùng thẻ mẫu</TextButton>}
        <TextButton onClick={onStop}>Nhập tay</TextButton>
      </span>
    </div>
  );
}

/**
 * Phần Quét CCCD ở đầu form thí sinh. scanning: đang chờ thẻ; card: thẻ vừa đọc được hoặc null; note: việc cán bộ cần biết sau khi đọc.
 * onScan(true | false): bắt đầu hoặc dừng chờ thẻ; onCard: nhận dữ liệu thẻ.
 */
export function CardScan({ scanning, card, note, onScan, onCard }) {
  if (scanning) return <Waiting onCard={onCard} onStop={() => onScan(false)} />;
  if (!card) return <Action icon={IdCard} tone="softBrand" className="w-full" onClick={() => onScan(true)}>Quét CCCD</Action>;
  return (
    <div className={clsx(BOX, BOX_TONE.success)}>
      <CircleCheck size={22} className="shrink-0" aria-hidden />
      <span role="status" className="min-w-0 flex-[1_1_16rem]">
        <span className="block text-[13px] font-semibold">Đã đọc thẻ của {card.name}</span>
        {note && <span className="mt-0.5 block text-xs font-medium opacity-80">{note}</span>}
      </span>
      <TextButton onClick={() => onScan(true)}>Quét lại</TextButton>
    </div>
  );
}
