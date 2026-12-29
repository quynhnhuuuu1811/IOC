import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Check, Link2, Plus, X } from 'lucide-react';
import { Popover } from '@/features/exam/components/Popover';
import { useDb, getDb, setDb, log } from './store';
import { dutyOf, empOf, kindOf, kindName, whoOf, KINDS } from './data';
import { Input, toast, plain, TONE, T1, T2, T3, LINE } from './ui';

/** Đổi loại của một người, dùng chung với tab Danh sách đen. say: câu báo thay cho câu mặc định. Khuôn mặt lạ chưa có hồ sơ thì được tạo hồ sơ với tên là mã của họ */
export function classify(id, kind, text = '', say = '') {
  const db = getDb(); const old = empOf(db, id); const staff = db.employees.some((e) => e.id === id);
  const next = { ...(old ?? { id, code: id, name: id, addr: '', thr: 80, note: '', face: true }), kind: kind === 'staff' ? undefined : kind, kindText: text };
  const put = (l) => (old ? l.map((p) => (p.id === id ? next : p)) : [...l, next]);
  setDb((s) => ({
    [staff ? 'employees' : 'subjects']: put(staff ? s.employees : s.subjects),
    faces: s.faces.map((f) => (whoOf(f) === id ? { ...f, emp: id, kind } : f)),
    // cảnh báo cũ của khuôn mặt lạ được gắn đúng người; lý do chỉ đổi khi vẫn là không được phép
    zones: old ? s.zones : s.zones.map((z) => { const f = s.faces.find((x) => `z${x.id}` === z.id); return f && whoOf(f) === id ? { ...z, emp: id, why: dutyOf(s.access, next, new Date(z.t)) ?? z.why } : z; }),
  }));
  log('config', 'Đối tượng nhận diện', `Đổi loại của ${next.name} từ ${kindName(old)} thành ${kindName(next)}`, 'PUT', `/api/v1/subjects/${id}`); toast(say || (kind === 'stranger' && next.name === id ? `Đã bỏ phân loại ${id}` : `Đã phân loại ${next.name}: ${kindName(next)}`));
}

const ROW = 'flex min-h-9 w-full items-center gap-2.5 rounded-lg px-2.5 text-left text-sm font-medium hover:bg-sky-50 focus:outline-none focus-visible:bg-sky-50 dark:hover:bg-ioc-accent-bg dark:focus-visible:bg-ioc-accent-bg';
export const MenuRow = ({ icon: Icon, tone, on, children, ...p }) => <button type="button" {...p} aria-pressed={on} className={clsx(ROW, on ? 'text-sky-700 dark:text-sky-300' : tone ?? T1)}>{Icon && <Icon size={15} className="shrink-0" aria-hidden />}{children}{on && <Check size={15} className="ml-auto shrink-0" aria-hidden />}</button>;
/** Bảng chọn mở cạnh một phần tử: các lựa chọn [mã, nhãn, màu?] và ô tự điền. children: các việc khác ở cuối bảng */
export function PickMenu({ label, head, anchor, opts, isOn, onPick, custom, placeholder, onClose, children }) {
  const [text, setText] = useState(''); const at = useMemo(() => ({ current: anchor }), [anchor]); const pick = (o) => { if (!isOn(o)) onPick(o); onClose(); };
  // gõ trùng tên một lựa chọn có sẵn thì dùng luôn lựa chọn đó
  const add = () => { const t = text.trim(); if (t) pick(opts.find((o) => plain(o[1]) === plain(t)) ?? custom(t)); };
  const move = (e) => { const d = { ArrowDown: 1, ArrowUp: -1 }[e.key]; if (!d) return; e.preventDefault(); const l = [...e.currentTarget.querySelectorAll('button:not(:disabled), input')]; const i = l.indexOf(document.activeElement); l[i < 0 ? 0 : (i + d + l.length) % l.length].focus(); };
  return (
    <Popover anchor={at} onClose={onClose} role="dialog" aria-label={label} onKeyDown={move} className="w-64 p-1.5">
      {head}
      {opts.map((o) => <MenuRow key={o[1]} on={isOn(o)} onClick={() => pick(o)}>{o[2] && <span className={clsx('h-2.5 w-2.5 shrink-0 rounded-full', TONE[o[2]].bar)} aria-hidden />}<span className="min-w-0 truncate">{o[1]}</span></MenuRow>)}
      <form className="flex gap-1.5 px-1 py-1.5" onSubmit={(e) => { e.preventDefault(); add(); }}><Input aria-label={`Tự điền ${placeholder.toLowerCase()}`} placeholder={`${placeholder}...`} maxLength={40} value={text} onChange={(e) => setText(e.target.value)} /><button type="submit" aria-label="Dùng nội dung vừa điền" disabled={!text.trim()} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sky-600 text-white hover:bg-sky-700 disabled:opacity-40"><Plus size={16} aria-hidden /></button></form>
      <div className={clsx('border-t pt-1.5 empty:hidden', LINE)}>{children}</div>
    </Popover>
  );
}
/** Bảng mở từ một phương tiện trong khối; loại xe lấy từ camera nên không chọn ở đây */
export function CarMenu({ name, role, tone, shot, anchor, onLink, onRemove, onClose }) {
  const at = useMemo(() => ({ current: anchor }), [anchor]);
  return (
    <Popover anchor={at} onClose={onClose} role="dialog" aria-label={`Phương tiện ${name}`} className="w-64 p-1.5">
      <div className="flex items-center gap-2.5 px-2.5 pb-2 pt-1"><img src={shot} alt="" className={clsx('h-12 w-12 shrink-0 rounded-lg border object-cover', LINE)} /><p className="min-w-0 text-xs"><b className={clsx('block truncate text-sm', T1)}>{name}</b><span className={clsx('font-semibold', TONE[tone].text)}>{role}</span></p></div>
      <div className={clsx('border-t pt-1.5', LINE)}>{onLink && <MenuRow icon={Link2} tone={T2} onClick={onLink}>Nối mối quan hệ</MenuRow>}<MenuRow icon={X} tone={T2} onClick={onRemove}>Bỏ khỏi khối</MenuRow></div>
    </Popover>
  );
}
/** Bảng mở từ một ảnh trong khối, id là mã người: chọn loại, nối mối quan hệ, bỏ khỏi khối. onDone: vừa đổi loại xong */
export default function KindMenu({ id, shot, anchor, onDone, onLink, onRemove, onClose }) {
  const db = useDb(); const p = empOf(db, id); const cur = kindOf(p); const name = p?.name ?? id;
  const opts = [...(db.employees.some((e) => e.id === id) ? ['staff'] : []), 'guest', 'contractor', 'vip', 'stranger', 'black'].map((k) => [k, KINDS[k][0], KINDS[k][1]]);
  // loại tự điền chỉ thuộc về người này, không thành lựa chọn cho người khác
  if (cur === 'other') opts.push(['other', kindName(p), KINDS.other[1]]);
  return (
    <PickMenu label={`Chọn loại cho ${name}`} anchor={anchor} opts={opts} isOn={([k, l]) => k === cur && (k !== 'other' || l === kindName(p))} onPick={([k, l]) => { classify(id, k, k === 'other' ? l : ''); onDone(); }} custom={(t) => ['other', t]} placeholder="Loại khác" onClose={onClose}
      head={<div className="flex items-center gap-2.5 px-2.5 pb-2 pt-1"><img src={shot} alt="" className={clsx('h-12 w-12 shrink-0 rounded-lg border object-cover', LINE)} /><p className={clsx('min-w-0 text-xs', T3)}><b className={clsx('block truncate text-sm', T1)}>{name}</b><span className={clsx('font-semibold', TONE[KINDS[cur][1]].text)}>{(cur === 'staff' && p.title) || kindName(p)}</span></p></div>}>
      {onLink && <MenuRow icon={Link2} tone={T2} onClick={onLink}>Nối mối quan hệ</MenuRow>}<MenuRow icon={X} tone={T2} onClick={onRemove}>Bỏ khỏi khối</MenuRow>
    </PickMenu>
  );
}
