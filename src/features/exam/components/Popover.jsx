import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';

const GAP = 6;
const EDGE = 8;

/**
 * Khung nổi gắn với một ô hoặc nút (anchor). Nằm ngoài mọi khung cuộn nên không bao giờ bị cắt:
 * thiếu chỗ phía dưới thì mở lên trên, thiếu cả hai phía thì ép vào trong màn hình.
 * wide: rộng tối thiểu bằng anchor. onOpen: chạy khi khung đã vào chỗ.
 */
export function Popover({ anchor, align = 'left', wide, onClose, onOpen, className, children, ...props }) {
  const box = useRef(null);
  const close = useRef(onClose);
  const opened = useRef(onOpen);
  const [spot, setSpot] = useState(null);
  useEffect(() => { close.current = onClose; });

  useLayoutEffect(() => {
    const place = () => {
      const a = anchor.current.getBoundingClientRect();
      if (wide) box.current.style.minWidth = `${a.width}px`;
      const { offsetWidth: width, offsetHeight: height } = box.current;
      const below = a.bottom + GAP;
      const above = a.top - GAP - height;
      const fitsBelow = below + height <= window.innerHeight - EDGE;
      const top = fitsBelow ? below : above >= EDGE ? above : Math.max(EDGE, window.innerHeight - EDGE - height);
      const left = Math.max(EDGE, Math.min(align === 'right' ? a.right - width : a.left, document.documentElement.clientWidth - EDGE - width));
      setSpot((s) => (s?.top === top && s.left === left ? s : { top, left }));
    };
    place();
    const watcher = new window.ResizeObserver(place);
    watcher.observe(box.current);
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    return () => { watcher.disconnect(); window.removeEventListener('resize', place); window.removeEventListener('scroll', place, true); };
  }, [anchor, align, wide]);

  const placed = Boolean(spot); // chưa có chỗ thì khung còn ẩn, chưa nhận tiêu điểm được
  useEffect(() => { if (placed) { box.current.focus({ preventScroll: true }); opened.current?.(); } }, [placed]);

  useEffect(() => {
    const onDown = (e) => { if (!box.current?.contains(e.target) && !anchor.current?.contains(e.target)) close.current(); };
    const onKey = (e) => { 
      if (e.key !== 'Escape' || box.current.querySelector('[data-popover]')) return; // còn khung con đang mở thì đóng khung con trước
      e.preventDefault(); // không đóng luôn hộp thoại chứa ô này
      close.current();
      (anchor.current.matches('[aria-expanded]') ? anchor.current : anchor.current.querySelector('[aria-expanded]'))?.focus();
    };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('keydown', onKey); };
  }, [anchor]);

  return createPortal(
    <div ref={box} data-popover tabIndex={-1} {...props} style={spot ?? { top: 0, left: 0, visibility: 'hidden' }} className={clsx('fixed z-[170] max-h-[calc(100vh-16px)] max-w-[calc(100vw-16px)] overflow-y-auto rounded-xl border border-line bg-bg-card shadow-xl outline-none', className)}>{children}</div>,
    // Trong hộp thoại, khung nổi khác hoặc lúc toàn màn hình thì phải nằm bên trong đó mới nhìn thấy và bấm được
    anchor.current.closest('[data-popover], dialog') ?? document.fullscreenElement ?? document.body,
  );
}
