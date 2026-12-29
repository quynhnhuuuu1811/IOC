import { useState } from 'react';
import clsx from 'clsx';
import { ImageUp, Search } from 'lucide-react';
import { useDb } from './store';
import { plainCam, startOfDay } from './data';
import { Btn, Field, Input, Modal, Select, isoMin, TONE, T1, T3, LINE } from './ui';

/** Hộp tìm bằng ảnh, dùng chung cho các trang nhận diện. init: thiết bị và khoảng thời gian chọn sẵn; noCode: tên thiết bị không kèm mã; onDone nhận { img, cam, min, from, to } */
export default function ImageSearch({ init = {}, noCode, note = 'Bản mô phỏng không so khớp khuôn mặt thật; kết quả lọc theo thiết bị, tỷ lệ và thời gian.', onClose, onDone }) {
  const db = useDb(); const [img, setImg] = useState(null); const [err, setErr] = useState(''); const [cam, setCam] = useState(init.cam ?? ''); const [min, setMin] = useState(80); const [from, setFrom] = useState(isoMin(init.from ?? startOfDay())); const [to, setTo] = useState(isoMin(init.to ?? Date.now()));
  const read = (f) => { if (!f) return; if (!/^image\/(jpeg|png|webp)$/.test(f.type) || f.size > 10485760) { setErr('Chỉ nhận ảnh JPG, PNG, WEBP không quá 10 MB.'); return; } setErr(''); const r = new FileReader(); r.onload = () => setImg(r.result); r.readAsDataURL(f); };
  return (
    <Modal title="Tìm kiếm bằng ảnh" icon={ImageUp} size="max-w-xl" onClose={onClose} footer={<><Btn onClick={onClose}>Hủy</Btn><Btn variant="primary" icon={Search} disabled={!img || from > to} onClick={() => onDone({ img, cam, min, from: +new Date(from), to: +new Date(to) })}>Tìm kiếm</Btn></>}>
      <label onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); read(e.dataTransfer.files[0]); }} className={clsx('relative flex min-h-[10rem] cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed p-4 text-center hover:border-sky-500', LINE)}>{img ? <img src={img} alt="Ảnh cần tìm" className="max-h-48 rounded-lg" /> : <><ImageUp size={26} className={TONE.sky.text} aria-hidden /><b className={clsx('text-sm', T1)}>Kéo thả hoặc bấm để chọn ảnh</b><span className={clsx('text-xs', T3)}>JPG, JPEG, PNG, WEBP, tối đa 10 MB</span></>}<input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => read(e.target.files[0])} /></label>
      {err && <p className={clsx('mt-2 text-xs', TONE.rose.text)}>{err}</p>}
      <div className="mt-4 grid gap-3 sm:grid-cols-2"><Field label="Thiết bị"><Select value={cam} onChange={setCam} options={[['', 'Tất cả thiết bị'], ...db.cams.filter((c) => c.mods.includes('FACE')).map((c) => [c.id, noCode ? plainCam(c) : c.name])]} /></Field><Field label="Tỷ lệ nhận diện tối thiểu"><Select value={min} onChange={(v) => setMin(+v)} options={[50, 60, 70, 80, 85, 90, 95].map((x) => [x, `≥ ${x}%`])} /></Field><Field label="Từ thời gian"><Input type="datetime-local" value={from} onChange={(e) => setFrom(e.target.value)} /></Field><Field label="Đến thời gian" error={from > to && 'Phải sau thời gian bắt đầu.'}><Input type="datetime-local" value={to} onChange={(e) => setTo(e.target.value)} /></Field></div>
      <p className={clsx('mt-3 text-xs', T3)}>{note}</p>
    </Modal>
  );
}
