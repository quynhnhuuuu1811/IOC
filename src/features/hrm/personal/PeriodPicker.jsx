// Chọn kỳ xem công: theo tháng hoặc một khoảng ngày bất kỳ (lưu trên URL: ?thang=2026-12 hoặc ?tu=…&den=…).
import { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronLeft, ChevronRight, CalendarDays, CalendarRange } from 'lucide-react';
import { TODAY, pad, dmy } from './util';

export const MAX_DAYS = 92; // API trả tối đa 92 ngày một lần
// 12 tháng gần nhất tính từ tháng demo
export const MONTHS = Array.from({ length: 12 }, (_, i) => { const d = new Date(Date.UTC(2026, 11 - i, 1)); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`; });
export const MIN_DAY = `${MONTHS[11]}-01`;
const CUR_MONTH = TODAY.slice(0, 7);

const iso = (d) => d.toISOString().slice(0, 10);
export const addDays = (s, n) => { const d = new Date(`${s}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
export const spanDays = (a, b) => Math.round((new Date(`${b}T00:00:00Z`) - new Date(`${a}T00:00:00Z`)) / 86400000) + 1;
export const monthEnd = (m) => { const [y, mo] = m.split('-').map(Number); return `${m}-${pad(new Date(Date.UTC(y, mo, 0)).getUTCDate())}`; };
const shiftMonth = (m, dx) => { const [y, mo] = m.split('-').map(Number); const d = new Date(Date.UTC(y, mo - 1 + dx, 1)); return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`; };
const monthLabel = (m) => `Tháng ${+m.slice(5)}/${m.slice(0, 4)}`;
const isDay = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s || '') && !Number.isNaN(Date.parse(s));
const clampDay = (s) => (s < MIN_DAY ? MIN_DAY : s > TODAY ? TODAY : s);

/** Đọc kỳ từ URL; mặc định tháng hiện tại. Trả {mode, month?, from, to}. */
export function periodFromParams(sp) {
  const tu = sp.get('tu'); const den = sp.get('den'); const thang = sp.get('thang');
  if (isDay(tu) && isDay(den)) {
    let from = clampDay(tu); let to = clampDay(den);
    if (to < from) [from, to] = [to, from];
    if (spanDays(from, to) > MAX_DAYS) from = addDays(to, -(MAX_DAYS - 1));
    return { mode: 'range', from, to };
  }
  const m = MONTHS.includes(thang) ? thang : CUR_MONTH;
  return { mode: 'month', month: m, from: `${m}-01`, to: monthEnd(m) };
}
export const periodParams = (p) => (p.mode === 'month' ? { thang: p.month } : { tu: p.from, den: p.to });
const monthP = (m) => ({ mode: 'month', month: m, from: `${m}-01`, to: monthEnd(m) });
const rangeP = (from, to) => ({ mode: 'range', from, to });

export function periodLabel(p) {
  if (p.mode === 'month') return monthLabel(p.month);
  if (p.from === p.to) return dmy(p.from);
  if (p.from.slice(0, 4) === p.to.slice(0, 4)) return `${p.from.slice(8, 10)}/${p.from.slice(5, 7)} – ${dmy(p.to)}`;
  return `${dmy(p.from)} – ${dmy(p.to)}`;
}

// Mốc nhanh, tính theo ngày demo (Thứ Bảy 19/12/2026); không vượt quá hôm nay.
function presets() {
  const dow = (new Date(`${TODAY}T00:00:00Z`).getUTCDay() + 6) % 7; // 0 = thứ Hai
  const mon = addDays(TODAY, -dow);
  const prevM = shiftMonth(CUR_MONTH, -1);
  return [
    ['Tuần này', mon, TODAY],
    ['Tuần trước', addDays(mon, -7), addDays(mon, -1)],
    ['7 ngày qua', addDays(TODAY, -6), TODAY],
    ['Tháng này', `${CUR_MONTH}-01`, TODAY],
    ['Tháng trước', `${prevM}-01`, monthEnd(prevM)],
  ];
}

export function PeriodPicker({ value: p, onChange }) {
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState(p.mode);
  const [from, setFrom] = useState(p.from);
  const [to, setTo] = useState(p.to > TODAY ? TODAY : p.to);
  const [err, setErr] = useState('');
  const box = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    setTab(p.mode); setFrom(p.from); setTo(p.to > TODAY ? TODAY : p.to); setErr('');
    const onDoc = (e) => { if (!box.current?.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') { e.stopPropagation(); setOpen(false); } };
    document.addEventListener('mousedown', onDoc); document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // ‹ › : theo tháng thì lùi/tiến một tháng; theo khoảng thì lùi/tiến đúng độ dài khoảng.
  const len = spanDays(p.from, p.to);
  const canPrev = p.mode === 'month' ? p.month > MONTHS[11] : p.from > MIN_DAY;
  const canNext = p.mode === 'month' ? p.month < CUR_MONTH : p.to < TODAY;
  const step = (dx) => {
    if (p.mode === 'month') return onChange(monthP(shiftMonth(p.month, dx)));
    if (dx < 0) { const f = addDays(p.from, -len); return onChange(rangeP(f < MIN_DAY ? MIN_DAY : f, addDays(p.to, -len))); }
    const t = addDays(p.to, len); return onChange(rangeP(addDays(p.from, len), t > TODAY ? TODAY : t));
  };

  const apply = (a = from, b = to) => {
    const e = !a || !b ? 'Chọn ngày bắt đầu và kết thúc' : b < a ? 'Ngày kết thúc phải sau hoặc bằng ngày bắt đầu'
      : b > TODAY ? 'Không chọn ngày trong tương lai' : a < MIN_DAY ? `Chỉ xem được từ ${dmy(MIN_DAY)}` : spanDays(a, b) > MAX_DAYS ? `Khoảng ngày tối đa ${MAX_DAYS} ngày` : '';
    if (e) { setErr(e); return; }
    onChange(rangeP(a, b)); setOpen(false);
  };

  return (
    <div className="pp" ref={box}>
      <div className="mnav">
        <button type="button" title={p.mode === 'month' ? 'Tháng trước' : 'Khoảng trước'} aria-label="Kỳ trước" disabled={!canPrev} onClick={() => step(-1)}><ChevronLeft className="i" /></button>
        <button type="button" className="pp-t" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
          {p.mode === 'month' ? <CalendarDays className="i" /> : <CalendarRange className="i" />}<b className="tnum">{periodLabel(p)}</b><ChevronDown className="i cv" />
        </button>
        <button type="button" title={p.mode === 'month' ? 'Tháng sau' : 'Khoảng sau'} aria-label="Kỳ sau" disabled={!canNext} onClick={() => step(1)}><ChevronRight className="i" /></button>
      </div>
      {open && (
        <div className="pp-pop" role="dialog" aria-label="Chọn thời gian">
          <div className="seg pp-seg" role="group" aria-label="Kiểu chọn">
            <button type="button" aria-pressed={tab === 'month'} onClick={() => setTab('month')}><CalendarDays className="i" />Theo tháng</button>
            <button type="button" aria-pressed={tab === 'range'} onClick={() => setTab('range')}><CalendarRange className="i" />Khoảng ngày</button>
          </div>
          {tab === 'month' ? (
            <div className="pp-b">
              <div className="pp-l">Chọn tháng</div>
              <div className="pp-mg">
                {[...MONTHS].reverse().map((m) => (
                  <button key={m} type="button" aria-pressed={p.mode === 'month' && p.month === m} onClick={() => { onChange(monthP(m)); setOpen(false); }}>
                    Th {+m.slice(5)}<small>{m.slice(0, 4)}</small>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="pp-b">
              <div className="pp-pre">
                {presets().map(([l, a, b]) => (
                  <button key={l} type="button" aria-pressed={p.mode === 'range' && p.from === a && p.to === b} onClick={() => apply(a, b)}>{l}</button>
                ))}
              </div>
              <div className="pp-row">
                <label>Từ ngày<input type="date" min={MIN_DAY} max={TODAY} value={from} onChange={(e) => { setFrom(e.target.value); setErr(''); if (to < e.target.value) setTo(e.target.value); }} /></label>
                <label>Đến ngày<input type="date" min={from || MIN_DAY} max={TODAY} value={to} onChange={(e) => { setTo(e.target.value); setErr(''); }} /></label>
              </div>
              <div className="pp-f">
                <span className={err ? 'err' : ''}>{err || (from && to && to >= from ? `${spanDays(from, to)} ngày` : '')}</span>
                <div>
                  <button type="button" className="b-big b-ghost" onClick={() => setOpen(false)}>Hủy</button>
                  <button type="button" className="b-big b-pri" onClick={() => apply()}>Áp dụng</button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
