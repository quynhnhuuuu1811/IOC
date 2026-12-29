import p1 from './photos/khuon-mat-01.jpg';
import p2 from './photos/khuon-mat-02.jpg';
import p3 from './photos/khuon-mat-03.jpg';
import p4 from './photos/khuon-mat-04.jpg';
import p5 from './photos/khuon-mat-05.jpg';
import p6 from './photos/khuon-mat-06.jpg';
import p7 from './photos/khuon-mat-07.jpg';
import p8 from './photos/khuon-mat-08.jpg';
import p9 from './photos/khuon-mat-09.jpg';
import p10 from './photos/khuon-mat-10.jpg';

/** Ảnh khuôn mặt dùng tạm, theo mã người trong data.js. Mỗi ảnh chỉ dùng cho một người */
const PHOTOS = { e5: p1, s4: p2, e2: p3, s5: p4, s6: p5, e7: p6, s2: p7, e10: p8, s1: p9, s3: p10 };
/** Ảnh của một người, ưu tiên ảnh vừa tải lên (img); bỏ trống khi chưa đăng ký khuôn mặt hoặc chưa có ảnh */
export const photoOf = (p) => (p?.face ? p.img ?? PHOTOS[p.id] : undefined);
export const initials = (name) => name.trim().split(/\s+/).slice(-2).map((w) => w[0]).join('').toUpperCase();
