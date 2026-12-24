// Tra cứu hành trình (bản gốc: PlateJourneySearch).
import { useState } from 'react';
import { MapPin, Car, Search, Calendar, Clock } from 'lucide-react';
import { Btn, EmptyBlock, FilterLabel, TextInput } from '../components/kit';
import { RangeTabs, useTimeRange } from '../components/history';
import JourneyMapModal from './JourneyMapModal';

const CARD = 'flex flex-col gap-2 rounded-xl border border-line bg-white p-4 shadow-sm dark:bg-bg-card';

export default function PlateJourneySearch({ title = 'Tra cứu hành trình' }) {
  const [plate, setPlate] = useState('');
  const [open, setOpen] = useState(null);
  const tr = useTimeRange();
  const submit = (e) => {
    e?.preventDefault();
    const p = plate.trim();
    if (p) setOpen({ plate: p, from: tr.range.from || null, to: tr.range.to || null });
  };
  return (
    <div className="box-border flex w-full flex-col gap-4 text-ink">
      <form onSubmit={submit} className="flex flex-col gap-4 rounded-xl border border-line bg-white p-4 shadow-sm dark:bg-bg-card">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line/50 pb-3">
          <div className="flex items-center gap-2.5">
            <MapPin size={22} className="shrink-0 text-blue-600 dark:text-blue-400" />
            <h2 className="m-0 text-xl font-bold text-slate-800 dark:text-slate-100">{title}</h2>
          </div>
        </div>
        <div className="flex flex-wrap items-end gap-4">
          <div className="flex min-w-[200px] flex-col">
            <FilterLabel icon={Car}>Biển số xe</FilterLabel>
            <TextInput id="journey-plate" icon={Search} value={plate} onChange={(e) => setPlate(e.target.value)} placeholder="Nhập biển số xe..." inputClassName="font-bold uppercase tracking-wider placeholder:font-medium placeholder:normal-case placeholder:tracking-normal" />
          </div>
          <div className="flex min-w-0 flex-col">
            <FilterLabel icon={Calendar}>Khung thời gian</FilterLabel>
            <RangeTabs tr={tr} />
          </div>
          <div className="flex items-center justify-end sm:ml-auto">
            <Btn type="submit" variant="primary" size="sm" className="w-full sm:w-auto" disabled={!plate.trim()}><Search size={14} /><span>Tra cứu hành trình</span></Btn>
          </div>
        </div>
      </form>
      <div className="flex flex-col gap-4">
        <div className="flex flex-col items-center justify-center rounded-2xl border border-line bg-white p-6 text-center shadow-sm dark:bg-bg-card sm:p-8">
          <div className="py-14"><EmptyBlock icon={MapPin} title="Chưa có dữ liệu tra cứu hành trình"
            description={'Nhập biển số phương tiện và chọn khoảng thời gian, sau đó nhấn "Tra cứu hành trình" để xem lộ trình di chuyển và danh sách sự kiện trên bản đồ.'} /></div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className={CARD}>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-500/10 font-bold text-blue-500"><Car size={18} /></div>
            <h4 className="m-0 text-sm font-bold text-ink">Biển số phương tiện</h4>
            <p className="m-0 text-xs leading-relaxed text-ink-soft">Nhập chính xác biển kiểm soát xe cần tra cứu để hệ thống tổng hợp lịch sử các điểm camera nhận diện.</p>
          </div>
          <div className={CARD}>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/10 font-bold text-emerald-500"><Clock size={18} /></div>
            <h4 className="m-0 text-sm font-bold text-ink">Khoảng thời gian linh hoạt</h4>
            <p className="m-0 text-xs leading-relaxed text-ink-soft">Tùy chọn tra cứu nhanh theo Hôm nay, Tuần này, Tháng này hoặc chọn khung thời gian bắt đầu và kết thúc tùy ý.</p>
          </div>
          <div className={CARD}>
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-500/10 font-bold text-purple-500"><MapPin size={18} /></div>
            <h4 className="m-0 text-sm font-bold text-ink">Bản đồ lộ trình &amp; Mô phỏng</h4>
            <p className="m-0 text-xs leading-relaxed text-ink-soft">Trực quan hóa đường đi thực tế qua OSRM, hiển thị thứ tự các điểm camera và hỗ trợ mô phỏng xe chạy dọc tuyến.</p>
          </div>
        </div>
      </div>
      {open && <JourneyMapModal plateNumber={open.plate} fromTime={open.from} toTime={open.to} onClose={() => setOpen(null)} />}
    </div>
  );
}
