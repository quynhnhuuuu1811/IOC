import { useId, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import { fold } from '../data/sheetTable';
import { Popover } from './Popover';

const same = (a, b) => String(a) === String(b);

/** Danh sách lựa chọn, dùng được bằng phím mũi tên, Home, End, Enter, Esc hoặc gõ chữ đầu để nhảy tới */
function Options({ id, label, anchor, list, value, onPick, onClose }) {
  const [at, setAt] = useState(() => Math.max(0, list.findIndex(([v]) => same(v, value))));
  const typed = useRef({ text: '', time: 0 });
  const go = (n) => {
    const next = Math.min(list.length - 1, Math.max(0, n));
    setAt(next);
    document.getElementById(`${id}-${next}`)?.scrollIntoView({ block: 'nearest' });
  };
  const jump = (char) => {
    const now = Date.now();
    typed.current = { text: now - typed.current.time < 700 ? typed.current.text + char : char, time: now };
    const wanted = fold(typed.current.text);
    const found = wanted ? list.findIndex(([, text]) => fold(String(text)).startsWith(wanted)) : -1;
    if (found >= 0) go(found);
  };
  const onKeyDown = (e) => {
    const moves = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: list.length - 1, PageDown: at + 8, PageUp: at - 8 };
    if (e.key in moves) { e.preventDefault(); go(moves[e.key]); } else if (e.key === 'Enter' || (e.key === ' ' && Date.now() - typed.current.time > 700)) { e.preventDefault(); onPick(list[at][0]); } else if (e.key === 'Tab') onClose();
    else if (e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); jump(e.key); }
  };
  return (
    <Popover anchor={anchor} wide role="listbox" id={id} aria-label={label} aria-activedescendant={`${id}-${at}`} onKeyDown={onKeyDown} onClose={onClose} onOpen={() => go(at)} className="!max-h-[300px] p-1.5">
      {list.map(([v, text, note], i) => {
        const on = same(v, value);
        return (
          <div key={v} id={`${id}-${i}`} role="option" aria-selected={on} data-value={v} onMouseMove={() => i !== at && setAt(i)} onClick={() => onPick(v)}
            className={clsx('flex min-h-[34px] cursor-pointer items-center gap-3 rounded-lg px-2.5 py-1.5 text-[13px] leading-snug', on ? 'font-semibold text-sky-700 dark:text-ioc-accent' : 'font-medium text-slate-800 dark:text-ioc-text', i === at ? 'bg-sky-50 dark:bg-ioc-accent-bg' : on && 'bg-sky-50/60 dark:bg-ioc-accent-bg')}>
            <span className="min-w-0 flex-1">{text}{note && <span className="block text-[12px] font-normal text-slate-500 dark:text-ioc-muted">{note}</span>}</span>
            <Check size={15} className={clsx('shrink-0 text-[#0284c7] dark:text-ioc-accent', !on && 'invisible')} aria-hidden />
          </div>
        );
      })}
    </Popover>
  );
}

/**
 * Ô chọn xổ xuống dùng chung cho mọi màn, thay cho ô chọn mặc định của trình duyệt.
 * options: [[value, chữ, ghi chú nhỏ bên dưới?]]; placeholder: chữ của lựa chọn rỗng; onChange(value).
 * dot: class màu của chấm tròn đứng trước chữ.
 * bare: chỉ có phần chữ, dùng khi khung và mũi tên do FilterBox vẽ.
 */
export function Select({ value, onChange, options, placeholder, dot, bare, disabled, className, id, 'aria-label': label, ...props }) {
  const [open, setOpen] = useState(false);
  const button = useRef(null);
  const anchor = useRef(null);
  const listId = useId();
  const list = placeholder === undefined ? options : [['', placeholder], ...options];
  const text = list.find(([v]) => same(v, value))?.[1] ?? '';
  const widest = list.reduce((best, [, t]) => (String(t).length > best.length ? String(t) : best), '');
  const show = () => { anchor.current = button.current.closest('[data-select-box]') ?? button.current; setOpen(true); };
  const close = () => setOpen(false);
  const pick = (v) => { close(); button.current.focus(); if (!same(v, value)) onChange(v); };
  return (
    <>
      <button {...props} ref={button} id={id} type="button" role="combobox" aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? listId : undefined} aria-label={label} disabled={disabled} value={value}
        onClick={() => (open ? close() : show())} onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); show(); } }}
        className={clsx('flex items-center gap-2 text-left', disabled ? 'cursor-not-allowed' : 'cursor-pointer', bare && 'h-full min-w-0 flex-1 outline-none before:absolute before:inset-0', bare && (value ? 'text-ink' : 'text-ink-soft'), className)}>
        {dot && <span className={clsx('h-2 w-2 shrink-0 rounded-full', dot)} aria-hidden />}
        {/* Giữ bề rộng theo lựa chọn dài nhất để ô không co giãn khi đổi lựa chọn */}
        <span className="grid min-w-0 flex-1"><span className="col-start-1 row-start-1 truncate">{text}</span>{!bare && <span className="invisible col-start-1 row-start-1 h-0 truncate" aria-hidden>{widest}</span>}</span>
        {!bare && <ChevronDown size={16} className={clsx('shrink-0 text-ink-soft transition-transform motion-reduce:transition-none', open && 'rotate-180')} aria-hidden />}
      </button>
      {open && <Options {...{ anchor, list, value }} id={listId} label={label ?? 'Lựa chọn'} onPick={pick} onClose={close} />}
    </>
  );
}
