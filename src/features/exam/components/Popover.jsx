import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';

const GAP = 6;
const EDGE = 8;
const ROOM = 120;

export function Popover({ anchor, align = 'left', wide, onClose, onOpen, className, children, ...props }) {
  const box = useRef(null);
  const close = useRef(onClose);
  const opened = useRef(onOpen);
  const [spot, setSpot] = useState(null);
  useEffect(() => { close.current = onClose; });

  useLayoutEffect(() => {
    const place = (e) => {
      const el = box.current;
      if (e?.type === 'scroll' && el.contains(e.target)) return;
      const a = anchor.current.getBoundingClientRect();
      const holder = anchor.current.closest('dialog, [data-popover-frame]')?.getBoundingClientRect();
      const frame = {
        top: Math.max(0, holder?.top ?? 0), left: Math.max(0, holder?.left ?? 0),
        bottom: Math.min(window.innerHeight, holder?.bottom ?? Infinity), right: Math.min(document.documentElement.clientWidth, holder?.right ?? Infinity),
      };
      if (wide) el.style.minWidth = `${a.width}px`;
      const { scrollTop } = el;
      el.style.removeProperty('max-height');
      const { offsetWidth: width, offsetHeight: natural } = el;
      const under = frame.bottom - EDGE - a.bottom - GAP;
      const over = a.top - GAP - frame.top - EDGE;
      const down = natural <= under || (natural > over && under >= over);
      const room = down ? under : over;
      const cover = natural > room && room < ROOM;
      const height = Math.min(natural, cover ? frame.bottom - frame.top - 2 * EDGE : room);
      if (height < natural) el.style.setProperty('max-height', `${height}px`, 'important');
      el.scrollTop = scrollTop;
      const top = cover ? Math.max(frame.top + EDGE, Math.min(a.bottom + GAP, frame.bottom - EDGE - height)) : down ? a.bottom + GAP : a.top - GAP - height;
      const left = Math.max(frame.left + EDGE, Math.min(align === 'right' ? a.right - width : a.left, frame.right - EDGE - width));
      setSpot((s) => (s?.top === top && s.left === left ? s : { top, left }));
    };
    place();
    const watcher = new window.ResizeObserver(() => place());
    watcher.observe(box.current);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => { watcher.disconnect(); window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [anchor, align, wide]);

  const placed = Boolean(spot);
  useEffect(() => { if (placed) { box.current.focus({ preventScroll: true }); opened.current?.(); } }, [placed]);

  useEffect(() => {
    const onDown = (e) => { if (!box.current?.contains(e.target) && !anchor.current?.contains(e.target)) close.current(); };
    const onKey = (e) => { 
      if (e.key !== 'Escape' || box.current.querySelector('[data-popover]')) return;
      e.preventDefault();
      close.current();
      (anchor.current.matches('[aria-expanded]') ? anchor.current : anchor.current.querySelector('[aria-expanded]'))?.focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [anchor]);

  return createPortal(
    <div ref={box} data-popover tabIndex={-1} {...props} style={spot ?? { top: 0, left: 0, visibility: 'hidden' }} className={clsx('fixed z-[170] max-h-[calc(100vh-16px)] max-w-[calc(100vw-16px)] overflow-y-auto rounded-xl border border-line bg-bg-card shadow-xl outline-none', className)}>{children}</div>,
    anchor.current.closest('[data-popover], dialog') ?? document.fullscreenElement ?? document.body,
  );
}
