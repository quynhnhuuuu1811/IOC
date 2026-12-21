import { createContext, useContext, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';

/**
 * Chỗ trống giữa header để trang đặt thanh tab riêng (như /system của bản gốc).
 * Trang dùng: <HeaderTabs>...</HeaderTabs>. Khi có tab, header ẩn tiêu đề trang.
 */
const Ctx = createContext(null);

export function HeaderSlotProvider({ children }) {
  const [node, setNode] = useState(null);
  const [used, setUsed] = useState(0);
  return <Ctx.Provider value={{ node, setNode, used, setUsed }}>{children}</Ctx.Provider>;
}

export const useHeaderSlot = () => useContext(Ctx);

export function HeaderTabs({ children }) {
  const ctx = useContext(Ctx);
  useEffect(() => {
    if (!ctx) return undefined;
    ctx.setUsed((n) => n + 1);
    return () => ctx.setUsed((n) => n - 1);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  if (!ctx?.node) return null;
  return createPortal(children, ctx.node);
}
