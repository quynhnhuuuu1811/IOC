/** Đọc ảnh nhận diện người dùng tải lên: kiểm tra, thu nhỏ rồi trả về data URL để giữ trong kho dữ liệu. */
export const PHOTO_ACCEPT = 'image/jpeg,image/png,image/webp';
const MAX_SIDE = 640;

export async function readPhoto(file) {
  if (!PHOTO_ACCEPT.split(',').includes(file.type)) throw new Error('Chỉ nhận ảnh JPG, PNG hoặc WebP.');
  if (file.size > 10_000_000) throw new Error('Ảnh lớn hơn 10 MB.');
  const bitmap = await window.createImageBitmap(file).catch(() => { throw new Error('Không đọc được ảnh này.'); });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff'; // ảnh PNG nền trong suốt
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return canvas.toDataURL('image/jpeg', 0.85);
}

/** Tên file là SBD hoặc CCCD, phía sau có thể kèm chữ khác: 1207.jpg, 1207_Ngo Duc Huy.jpg */
export function matchPhoto(db, exam, fileName) {
  const stem = fileName.replace(/\.[^.]+$/, '').trim();
  for (const key of [stem, stem.split(/[\s_.]+/)[0]]) {
    const reg = db.registrations.find((r) => r.examId === exam.id && r.sbd.toUpperCase() === key.toUpperCase());
    const person = db.candidates.find((c) => c.cccd === (reg?.cccd ?? key));
    if (person) return person;
  }
  return null;
}
