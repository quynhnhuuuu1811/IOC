import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import clsx from 'clsx';

const GAP = 6;
const EDGE = 8;
const ROOM = 120; // thấp hơn mức này thì khó chọn, khi đó cho khung đè lên ô thay vì ép nhỏ thêm

/**
 * Khung nổi gắn với một ô hoặc nút (anchor). Nằm ngoài mọi khung cuộn nên không bao giờ bị cắt:
 * thiếu chỗ phía dưới thì mở lên trên. Trong hộp thoại hoặc form (data-popover-frame) thì khung luôn nằm gọn bên trong, danh sách dài thì cuộn bên trong.
 * wide: rộng tối thiểu bằng anchor. onOpen: chạy khi khung đã vào chỗ.
 */
export function Popover({ anchor, align = 'left', wide, onClose, onOpen, className, children, ...props }) {
  const box = useRef(null);
  const close = useRef(onClose);
  const opened = useRef(onOpen);
  const [spot, setSpot] = useState(null);
  useEffect(() => { close.current = onClose; });

  useLayoutEffect(() => {
    const place = (e) => {
      const el = box.current;
      if (e?.type === 'scroll' && el.contains(e.target)) return; // đang cuộn chính danh sách này
      const a = anchor.current.getBoundingClientRect();
      const holder = anchor.current.closest('dialog, [data-popover-frame]')?.getBoundingClientRect();
      const frame = {
        top: Math.max(0, holder?.top ?? 0), left: Math.max(0, holder?.left ?? 0),
        bottom: Math.min(window.innerHeight, holder?.bottom ?? Infinity), right: Math.min(document.documentElement.clientWidth, holder?.right ?? Infinity),
      };
      if (wide) el.style.minWidth = `${a.width}px`;
      const { scrollTop } = el;
      el.style.removeProperty('max-height'); // đo chiều cao tự nhiên trước khi giới hạn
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
