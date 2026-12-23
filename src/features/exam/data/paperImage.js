/**
 * Vẽ một trang giấy đang có trên màn hình thành ảnh, dùng cho file PDF, PowerPoint và TIFF.
 * Chỉ hiểu những gì trang báo cáo có: nền, đường kẻ và chữ. Trang phải đang được dàn trang (không display: none).
 */
export const SHARPNESS = 2;

const SIDES = {
  Top: (r) => [r.left, r.top, r.right, r.top], Bottom: (r) => [r.left, r.bottom, r.right, r.bottom],
  Left: (r) => [r.left, r.top, r.left, r.bottom], Right: (r) => [r.right, r.top, r.right, r.bottom],
};

function drawBox(ctx, el, style) {
  const box = el.getBoundingClientRect();
  if (!/^(transparent|rgba\(.*, 0\))$/.test(style.backgroundColor)) { ctx.fillStyle = style.backgroundColor; ctx.fillRect(box.left, box.top, box.width, box.height); }
  Object.entries(SIDES).forEach(([side, line]) => {
    const width = parseFloat(style[`border${side}Width`]);
    if (!width || style[`border${side}Style`] === 'none') return;
    const [x1, y1, x2, y2] = line(box);
    ctx.strokeStyle = style[`border${side}Color`];
    ctx.lineWidth = width;
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke();
  });
}

/** Vẽ từng từ đúng chỗ trình duyệt đã đặt, nên xuống dòng và căn lề giống hệt trên màn hình */
function drawText(ctx, node, style) {
  ctx.fillStyle = style.color;
  ctx.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const range = document.createRange();
  for (const { 0: word, index } of node.data.matchAll(/\S+/g)) {
    range.setStart(node, index);
    range.setEnd(node, index + word.length);
    const box = range.getBoundingClientRect();
    const text = style.textTransform === 'uppercase' ? word.toUpperCase() : word;
    const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } = ctx.measureText(text);
    ctx.fillText(text, box.left, box.top + (box.height - up - down) / 2 + up);
  }
}

function draw(ctx, el) {
  const style = window.getComputedStyle(el);
  drawBox(ctx, el, style);
  const cut = style.overflowX === 'hidden';
  if (cut) { const b = el.getBoundingClientRect(); ctx.save(); ctx.beginPath(); ctx.rect(b.left - 1, b.top - 1, b.width + 2, b.height + 2); ctx.clip(); }
  el.childNodes.forEach((child) => {
    if (child.nodeType === window.Node.TEXT_NODE) drawText(ctx, child, style);
    else if (child.nodeType === window.Node.ELEMENT_NODE) draw(ctx, child);
  });
  if (cut) ctx.restore();
}

export async function paintPage(page) {
  await document.fonts.ready;
  const box = page.getBoundingClientRect();
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(box.width * SHARPNESS);
  canvas.height = Math.round(box.height * SHARPNESS);
  const ctx = canvas.getContext('2d');
  ctx.scale(SHARPNESS, SHARPNESS);
  ctx.translate(-box.left, -box.top);
  draw(ctx, page);
  return canvas;
}

export const toJpeg = async (canvas) => new Uint8Array(await (await new Promise((done) => { canvas.toBlob(done, 'image/jpeg', 0.92); })).arrayBuffer());
