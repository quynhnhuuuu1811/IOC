import { useLayoutEffect, useState } from 'react';

const KEY = 'aioc.exam.font-size';
export const DEFAULT_FONT = 'SM';
export const FONT_SIZES = { XS: 12, SM: 14, BASE: 16, LG: 18, XL: 20, '2XL': 24, '3XL': 30 };

const stored = () => { const name = localStorage.getItem(KEY); return Object.hasOwn(FONT_SIZES, name ?? '') ? name : DEFAULT_FONT; };

/**
 * Cỡ chữ của phân hệ, giữ lại trên trình duyệt. Áp vào thẻ html giống AIOC (data-font-scale), mọi kích thước tính bằng rem đổi theo.
 * Rời phân hệ thì trả lại cỡ chữ cũ nên các phân hệ khác không bị ảnh hưởng.
 */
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

/**
 * AIOC chỉ tự co giãn các class từ text-[8px] tới text-[15px] viết số nguyên. Các cỡ còn lại đang dùng trong phân hệ được đổi theo cỡ gốc ở đây;
 * ở cỡ mặc định 14px chúng giữ đúng số px như tên class. Biểu tượng cũng có kích thước cố định nên phóng theo.
 */
const FIXED_SIZES = [13.5, 16, 17];
const scaled = (prefix, px) => `.${prefix}text-\\[${String(px).replace('.', '\\.')}px\\] { font-size: ${(px / FONT_SIZES[DEFAULT_FONT]).toFixed(4)}rem !important; }`;

/**
 * Mốc sm, lg, xl của Tailwind tính theo bề rộng cửa sổ, không theo cỡ chữ. Từ cỡ XL trở lên, lùi các mốc này theo tỉ lệ chữ để lưới ít cột hơn,
 * giống như đang xem trên cửa sổ hẹp hơn, thay vì ép chữ to vào cột cũ.
 */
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

/** Chữ to trên cửa sổ hẹp: ẩn ô thời tiết, biểu tượng trên tab và rút gọn tiêu đề trước, để nút tài khoản (nơi đổi lại cỡ chữ) không bị đẩy ra ngoài màn hình. */
const headerFits = (px, scale) => (px <= FONT_SIZES[DEFAULT_FONT] ? '' : `
@media (max-width: ${(px > FONT_SIZES.XL ? 1024 : 640) * scale}px) {
  header div:has(> [title^="Thời tiết"]) { display: none !important; }
  header div:has(> h1) { flex: 1 1 0; min-width: 0; }
  header h1 { min-width: 0; }
  header .ioc-tab svg { display: none; }
}`);

export const fontCss = (name) => {
  if (name === DEFAULT_FONT) return '';
  const px = FONT_SIZES[name];
  const scale = px / FONT_SIZES[DEFAULT_FONT];
  return `${FIXED_SIZES.map((size) => scaled('', size)).join('\n')}
${scaled('\\!', 13.5)}
svg.lucide:not([class*=" h-"]) { zoom: ${scale}; }${roomier(px, scale)}${headerFits(px, scale)}`;
};
