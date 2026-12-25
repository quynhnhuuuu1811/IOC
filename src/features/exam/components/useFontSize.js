import { useLayoutEffect, useState } from 'react';

const KEY = 'aioc.exam.font-size';
export const DEFAULT_FONT = 'SM';
export const FONT_SIZES = { XS: 12, SM: 14, BASE: 16, LG: 18, XL: 20, '2XL': 24, '3XL': 30 };

const stored = () => { const name = localStorage.getItem(KEY); return Object.hasOwn(FONT_SIZES, name ?? '') ? name : DEFAULT_FONT; };

export function useFontSize() {
  const [name, setName] = useState(stored);
  useLayoutEffect(() => {
    const root = document.documentElement;
    const { fontScale } = root.dataset;
    const { fontSize } = root.style;
    root.dataset.fontScale = name.toLowerCase();
    root.style.fontSize = `${FONT_SIZES[name]}px`;
    localStorage.setItem(KEY, name);
    return () => {
      if (fontScale === undefined) delete root.dataset.fontScale; else root.dataset.fontScale = fontScale;
      root.style.fontSize = fontSize;
    };
  }, [name]);
  return [name, setName];
}

const roomier = (px, scale) => (px < FONT_SIZES.XL ? '' : `
@media (max-width: ${1280 * scale}px) {
  main [class*="xl:grid-cols-["]:not([class*="xl:grid-cols-[repeat"]) { grid-template-columns: minmax(0, 1fr) !important; }
  main [class*="xl:flex-row"] { flex-direction: column !important; align-items: stretch !important; }
  main [class*="sm:flex-nowrap"] { flex-wrap: wrap !important; flex-basis: 100% !important; }
  dialog [class*="xl:grid-cols-["] { grid-template-columns: minmax(0, 1fr) !important; }
  dialog [class*="xl:pt-"] { padding-top: 0 !important; }
}
@media (max-width: ${1024 * scale}px) {
  main [class*="lg:grid-cols-"], main [class*="xl:grid-cols-[repeat"] { grid-template-columns: repeat(2, minmax(0, 1fr)) !important; }
  dialog [class*="md:grid-cols-["], dialog [class*="lg:grid-cols-["] { grid-template-columns: minmax(0, 1fr) !important; }
}
@media (max-width: ${800 * scale}px) { /* Giám sát trực tiếp: hình camera ở trên, danh sách ở dưới, giống trên màn nhỏ */
  [data-live] { height: auto !important; max-height: none !important; }
  [data-live] > div { flex-direction: column !important; }
  [data-live] aside { order: 1; border-right-width: 0 !important; }
  [data-live] aside:not([aria-hidden="true"]), [data-live] aside > div { width: 100% !important; min-width: 0 !important; }
  [data-live] aside .overflow-y-auto { max-height: 27.14rem; }
  [data-live] section li { aspect-ratio: 16 / 9; }
  [data-live] section time, [data-live] section li .inset-0 > svg { display: none; }
}
@media (max-width: ${768 * scale}px) {
  dialog [class*="sm:grid-cols-2"] { grid-template-columns: minmax(0, 1fr) !important; }
}`);

const headerFits = (px, scale) => (px <= FONT_SIZES[DEFAULT_FONT] ? '' : `
@media (max-width: ${(px > FONT_SIZES.XL ? 1024 : 640) * scale}px) {
  header div:has(> [title^="Thời tiết"]) { display: none !important; }
  header div:has(> h1) { flex: 1 1 0; min-width: 0; }
  header h1 { min-width: 0; }
  header .ioc-tab svg { display: none; }
}`);

const snugTables = (scale) => `
@media (min-width: ${1024 * scale}px) and (max-width: ${1400 * scale}px) {
  main table th { letter-spacing: 0 !important; }
  main table tr > :is(th, td):not(:first-child, :last-child) { padding-left: .43rem !important; padding-right: .43rem !important; }
}`;

export const fontCss = (name) => {
  const px = FONT_SIZES[name];
  const scale = px / FONT_SIZES[DEFAULT_FONT];
  if (name === DEFAULT_FONT) return snugTables(1);
  return `${snugTables(scale)} svg.lucide:not([class*=" h-"]) { zoom: ${scale}; }${roomier(px, scale)}${headerFits(px, scale)}`;
};
