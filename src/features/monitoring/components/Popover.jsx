import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Hộp thả xuống gắn với nút bấm, vẽ qua portal với vị trí cố định
 * (thanh công cụ có overflow-x nên không dùng absolute được — giống bản gốc).
 */
export function usePopover(width = 280) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState(null);
  const triggerRef = useRef(null);
  const panelRef = useRef(null);

  const place = () => {
    const r = triggerRef.current?.getBoundingClientRect();
    if (!r) return;
    const vw = window.innerWidth;
    const w = Math.min(width, vw - 16);
    setPos({ top: r.bottom + 6, left: Math.max(8, Math.min(r.left, vw - w - 8)), width: w });
  };
  useLayoutEffect(() => { if (open) place(); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => {
      if (triggerRef.current?.contains(e.target) || panelRef.current?.contains(e.target)) return;
      setOpen(false);
    };
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    window.addEventListener('resize', place, true);
    window.addEventListener('scroll', place, true);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('resize', place, true);
      window.removeEventListener('scroll', place, true);
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  return { open, setOpen, triggerRef, panelRef, pos };
}

export function PopoverPanel({ pop, className, children }) {
  if (!pop.open || !pop.pos) return null;
  return createPortal(
    <div ref={pop.panelRef} style={{ top: pop.pos.top, left: pop.pos.left, width: pop.pos.width }} className={`fixed z-[9999] ${className ?? ''}`}>
      {children}
    </div>,
    document.body,
  );
}
