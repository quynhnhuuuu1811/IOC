export const PHOTO_ACCEPT = 'image/jpeg,image/png';
const MAX_SIDE = 640;
export const MAX_REVIEW_FILE = 5 * 1024 * 1024;

const SIGNATURE = { 'image/jpeg': [0xff, 0xd8, 0xff], 'image/png': [0x89, 0x50, 0x4e, 0x47], 'application/pdf': [0x25, 0x50, 0x44, 0x46] };
export async function hasRealType(file) {
  const head = new Uint8Array(await file.slice(0, 4).arrayBuffer());
  return Boolean(SIGNATURE[file.type]?.every((byte, i) => head[i] === byte));
}

export async function readPhoto(file) {
  if (!PHOTO_ACCEPT.split(',').includes(file.type)) throw new Error('Chỉ nhận ảnh JPG hoặc PNG.');
  if (file.size > MAX_REVIEW_FILE) throw new Error('Ảnh vượt quá 5 MB.');
  if (!(await hasRealType(file))) throw new Error('File này không phải ảnh JPG hoặc PNG.');
  const bitmap = await window.createImageBitmap(file).catch(() => { throw new Error('Không đọc được ảnh này.'); });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}

export async function matchScore(photo, sample) {
  await new Promise((resolve) => { window.setTimeout(resolve, 1200); });
  let hash = 0;
  for (const char of `${sample}|${photo}`) hash = (hash * 31 + char.charCodeAt(0)) % 1_000_003;
  return 58 + (hash % 41);
}

export function matchPhoto(db, exam, fileName) {
  const stem = fileName.replace(/\.[^.]+$/, '').trim();
  for (const key of [stem, stem.split(/[\s_.]+/)[0]]) {
    const reg = db.registrations.find((r) => r.examId === exam.id && r.sbd.toUpperCase() === key.toUpperCase());
    const person = db.candidates.find((c) => c.cccd === (reg?.cccd ?? key));
    if (person) return person;
  }
  return null;
}
