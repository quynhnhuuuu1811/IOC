// Modal: phát hành license mới, sửa/gia hạn, gán tổ chức, chi tiết mức dùng (/admin/licenses).
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import { Building2, ClipboardList, Cpu, Info, KeyRound, Link2, Pencil, Sparkles, Video } from 'lucide-react';
import { fmtDate } from '@/lib/format';
import { Btn, Dialog, FieldLabel, SelectBox, inputCls } from './AdminDevicesUi';
import { LicenseStatus, ModulePicker, copy, summaryText } from './AdminLicensesData';

const Seg = ({ value, onChange, options }) => (
  <div className={clsx('grid gap-2', { 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-2 sm:grid-cols-4' }[options.length])}>
    {options.map((o) => (
      <button key={o.value} type="button" onClick={() => onChange(o.value)}
        className={clsx('rounded-xl border p-2.5 text-left text-xs transition-colors', value === o.value ? 'border-blue-500 bg-blue-500/10 text-blue-700 ring-1 ring-blue-500/20 dark:text-blue-300' : 'border-slate-200 text-slate-600 hover:border-slate-300 dark:border-slate-700 dark:text-slate-300')}>
        <span className="flex items-center gap-1.5 font-bold">{o.icon && <o.icon className="h-3.5 w-3.5" />}{o.label}</span>
        {o.desc && <span className="mt-0.5 block text-2xs text-slate-500 dark:text-slate-400">{o.desc}</span>}
      </button>
    ))}
  </div>
);
const num = (v, set) => ({ type: 'number', className: inputCls, value: v, onChange: (e) => set(e.target.value) });
const Check = ({ checked, onChange, children }) => (
  <label className="flex cursor-pointer items-start gap-2 rounded-lg border border-slate-200 p-2.5 text-xs font-medium dark:border-slate-700">
    <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="mt-0.5" />{children}
  </label>
);

export function IssueModal({ open, catalog, saving, onClose, onSubmit, onError }) {
  const [mode, setMode] = useState('PROVISION');
  const [org, setOrg] = useState('');
  const [type, setType] = useState('AI_MODULE');
  const [aiOpt, setAiOpt] = useState('BUNDLE');
  const [bundle, setBundle] = useState('');
  const [bundles, setBundles] = useState([]);
  const [mods, setMods] = useState([]);
  const [single, setSingle] = useState([]);
  const [bName, setBName] = useState('');
  const [cams, setCams] = useState(10);
  const [sites, setSites] = useState(0);
  const [ret, setRet] = useState(30);
  const [iot, setIot] = useState(false);
  const [rec, setRec] = useState('RECORD_BASIC');
  const [days, setDays] = useState(365);
  const [perm, setPerm] = useState(false);
  const [note, setNote] = useState('');
  useEffect(() => {
    if (!open) return;
    setOrg(String(catalog.organizations[0]?.id ?? '')); setBundle(catalog.bundles[0]?.code ?? ''); setMods([]); setBundles([]); setNote(''); setBName('');
  }, [open, catalog]);

  const submit = () => {
    const d = parseInt(days, 10);
    if (!perm && (!(d >= 1) || d > 36500)) return onError('Số ngày hiệu lực phải từ 1 đến 36500 ngày');
    if (mode === 'PROVISION' && !org) return onError('Vui lòng chọn Doanh nghiệp / Tổ chức');
    const o = { subject_type: type, valid_days: perm ? 365 : d, is_permanent: perm, note: note.trim() };
    if (+sites > 0) o.max_sites = +sites;
    if (iot) o.iot_enabled = true;
    if (mode === 'PROVISION') o.company_id = parseInt(org, 10);
    if (type === 'AI_MODULE') {
      if (+ret > 0) o.max_retention_days = +ret;
      if (aiOpt === 'BUNDLE') Object.assign(o, { bundle_code: bundle, plan_code: bundle, max_cameras: +cams || 10 });
      else if (aiOpt === 'CUSTOM') {
        if (!mods.length) return onError('Vui lòng chọn ít nhất 1 module hoặc gói AI');
        Object.assign(o, { plan_code: 'CUSTOM', modules: mods, bundle_name: bName.trim() || `Gói AI Tùy biến (${mods.length} modules)`, max_cameras: +cams || 10 });
        if (bundles.length) o.bundle_codes = bundles;
      } else {
        if (!single.length) return onError('Vui lòng chọn ít nhất 1 module hoặc gói AI');
        Object.assign(o, { subject_key: single[0], plan_code: 'CUSTOM', max_cameras: +cams || 5 });
      }
    } else {
      o.plan_code = rec; o.allowed_modes = ['motion', 'always'];
      if (rec === 'RECORD_BASIC') Object.assign(o, { max_cameras: 8, max_retention_days: 30 });
      else if (rec === 'RECORD_PRO') Object.assign(o, { max_cameras: 20, max_retention_days: 15 });
      else Object.assign(o, { max_cameras: +cams || 10, max_retention_days: +ret || 30 });
    }
    onSubmit(mode === 'PROVISION' ? '/admin/licenses/provision' : '/admin/licenses/generate', o, mode);
  };

  return (
    <Dialog open={open} onClose={onClose} icon={Sparkles} size="lg" title="Phát Hành License Mới" subtitle="Cấu hình gói tính năng AI, ghi hình và thời hạn bản quyền"
      footer={<><Btn onClick={onClose}>Hủy bỏ</Btn><Btn variant="primary" loading={saving} onClick={submit}>{mode === 'PROVISION' ? 'Xác nhận Gán & Kích Hoạt' : 'Tạo Mã License Key'}</Btn></>}>
      <div className="grid gap-4">
        <Seg value={mode} onChange={setMode} options={[{ value: 'PROVISION', label: 'Gán trực tiếp cho Tổ chức', icon: Building2 }, { value: 'GENERATE', label: 'Tạo mã Key tự do', icon: KeyRound }]} />
        {mode === 'PROVISION' && (
          <FieldLabel label="Doanh nghiệp / Tổ chức thụ hưởng *">
            <SelectBox value={org} onChange={setOrg} options={[{ value: '', label: 'Chọn tổ chức' }, ...catalog.organizations.map((o) => ({ value: String(o.id), label: `${o.name} (${o.code})` }))]} />
          </FieldLabel>
        )}
        <FieldLabel label="Loại Bản Quyền *">
          <Seg value={type} onChange={setType} options={[{ value: 'AI_MODULE', label: 'Gói AI Module', desc: 'Phân tích video & AI', icon: Cpu }, { value: 'RECORDING', label: 'Ghi Hình (Recording)', desc: 'Lưu trữ NVR / Frigate', icon: Video }]} />
        </FieldLabel>
        {type === 'AI_MODULE' ? (
          <>
            <Seg value={aiOpt} onChange={setAiOpt} options={[{ value: 'BUNDLE', label: 'Đóng gói theo Bundle' }, { value: 'CUSTOM', label: 'Tùy Biến Đa Gói' }, { value: 'SINGLE', label: 'Module AI Đơn lẻ' }]} />
            {aiOpt === 'BUNDLE' && (
              <FieldLabel label="Chọn gói AI Bundle *">
                <SelectBox value={bundle} onChange={setBundle} options={catalog.bundles.length ? catalog.bundles.map((b) => ({ value: b.code, label: `${b.name} (${(b.modules ?? []).length} module)` })) : [{ value: '', label: '— Chưa có gói mẫu —' }]} />
              </FieldLabel>
            )}
            {aiOpt === 'CUSTOM' && (
              <>
                {catalog.bundles.length > 0 && (
                  <FieldLabel label="Chọn kết hợp các Gói Mẫu (Tùy chọn đa gói)">
                    <div className="flex flex-wrap gap-1.5">
                      {catalog.bundles.map((b) => {
                        const on = bundles.includes(b.code);
                        return <button key={b.code} type="button" onClick={() => { setBundles(on ? bundles.filter((x) => x !== b.code) : [...bundles, b.code]); if (!on) setMods([...new Set([...mods, ...(b.modules ?? [])])]); }}
                          className={clsx('rounded-lg border px-2.5 py-1 text-xs font-semibold', on ? 'border-purple-400 bg-purple-500/10 text-purple-700 dark:text-purple-300' : 'border-slate-200 text-slate-600 dark:text-slate-300 dark:border-slate-700')}>{b.name}</button>;
                      })}
                    </div>
                  </FieldLabel>
                )}
                <FieldLabel label="Danh sách Module AI được cấp phép *"><ModulePicker modules={catalog.aiModules} value={mods} onChange={setMods} /></FieldLabel>
                <FieldLabel label="Tên gói tùy biến (Tùy chọn)"><input className={inputCls} value={bName} onChange={(e) => setBName(e.target.value)} placeholder="Gói AI Tùy biến" /></FieldLabel>
              </>
            )}
            {aiOpt === 'SINGLE' && <FieldLabel label="Chọn Module AI đơn lẻ *"><ModulePicker modules={catalog.aiModules} value={single} onChange={setSingle} single /></FieldLabel>}
            <div className="grid gap-3 sm:grid-cols-3">
              <FieldLabel label="Số lượng Camera phân tích AI được phép *"><input {...num(cams, setCams)} /></FieldLabel>
              <FieldLabel label="Số cơ sở mở rộng (+)"><input {...num(sites, setSites)} /></FieldLabel>
              <FieldLabel label="Ghi hình (ngày)"><input {...num(ret, setRet)} /></FieldLabel>
            </div>
            <Check checked={iot} onChange={setIot}>Mở khóa chức năng Thiết bị IoT & Lịch sử cảm biến</Check>
          </>
        ) : (
          <>
            <FieldLabel label="Gói ghi hình (Recording Plan) *">
              <SelectBox value={rec} onChange={setRec} options={[{ value: 'RECORD_BASIC', label: 'RECORD_BASIC (8 Camera / Lưu 30 ngày)' }, { value: 'RECORD_PRO', label: 'RECORD_PRO (20 Camera / Lưu 15 ngày)' }, { value: 'CUSTOM', label: 'CUSTOM (Tùy biến Camera & Ngày lưu trữ)' }]} />
            </FieldLabel>
            {rec === 'CUSTOM' && (
              <div className="grid gap-3 sm:grid-cols-2">
                <FieldLabel label="Số Camera ghi hình *"><input {...num(cams, setCams)} /></FieldLabel>
                <FieldLabel label="Số ngày lưu trữ (Retention) *"><input {...num(ret, setRet)} /></FieldLabel>
              </div>
            )}
          </>
        )}
        <div className="grid items-end gap-3 sm:grid-cols-[1fr_auto_auto]">
          <FieldLabel label="Thời hạn hiệu lực (Ngày) *"><input {...num(days, setDays)} disabled={perm} /></FieldLabel>
          <Btn onClick={() => { setDays(365); setPerm(false); }}>1 Năm (365d)</Btn>
          <Btn variant={perm ? 'soft' : 'secondary'} onClick={() => setPerm(!perm)}>Vĩnh viễn</Btn>
        </div>
        <FieldLabel label="Ghi chú hợp đồng / khách hàng"><textarea rows={2} className={clsx(inputCls, 'h-auto py-2')} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Nhập ghi chú hợp đồng / giấy phép..." /></FieldLabel>
      </div>
    </Dialog>
  );
}

export function EditModal({ license: l, catalog, saving, onClose, onSubmit }) {
  const [v, setV] = useState({});
  useEffect(() => {
    if (!l) return;
    const lim = l.limits ?? {};
    setV({ bundle_name: l.metadata?.bundle_name ?? l.subject_display ?? '', max_cameras: lim.max_cameras ?? l.max_cameras ?? 10, max_sites: lim.max_sites ?? (l.is_basic_package ? 1 : 0),
      iot_enabled: !!lim.iot_enabled, max_retention_days: lim.max_retention_days ?? (l.is_basic_package ? 7 : 15), note: l.metadata?.note ?? '', mode: 'KEEP', extend: 365, setDays: l.valid_days || 365, reactivate: true, keys: l.ai_module_keys ?? [] });
  }, [l]);
  const set = (k) => (val) => setV((p) => ({ ...p, [k]: val?.target ? (val.target.type === 'checkbox' ? val.target.checked : val.target.value) : val }));
  const submit = () => {
    const b = { bundle_name: v.bundle_name?.trim() || undefined, max_cameras: Math.max(1, +v.max_cameras || 10), max_sites: Math.max(0, +v.max_sites || 0), iot_enabled: !!v.iot_enabled,
      max_retention_days: Math.max(1, +v.max_retention_days || 7), note: v.note?.trim(), renewal_mode: v.mode, reactivate: !!v.reactivate };
    if (l.subject_type === 'AI_MODULE') b.ai_module_keys = v.keys;
    if (v.mode === 'EXTEND') b.extend_days = Math.max(1, +v.extend || 365);
    else if (v.mode === 'SET_DAYS') Object.assign(b, { valid_days: Math.max(1, +v.setDays || 365), is_permanent: false });
    else if (v.mode === 'PERMANENT') b.is_permanent = true;
    onSubmit(l.license_id || l.id, b);
  };
  return (
    <Dialog open={!!l} onClose={onClose} icon={Pencil} size="lg" title="Chỉnh sửa & gia hạn bản quyền doanh nghiệp" subtitle={l && `${l.company_name || 'Chưa gán tổ chức'} · ${l.plan_code}`}
      footer={<><Btn onClick={onClose}>Hủy bỏ</Btn><Btn variant="primary" loading={saving} onClick={submit}>Lưu thay đổi & gia hạn</Btn></>}>
      {l && (
        <div className="grid gap-4">
          <FieldLabel label="Tên hiển thị gói bản quyền"><input className={inputCls} value={v.bundle_name ?? ''} onChange={set('bundle_name')} placeholder="Tên gói hiển thị cho doanh nghiệp..." /></FieldLabel>
          <div className="grid gap-3 sm:grid-cols-3">
            <FieldLabel label="Hạn mức camera tối đa *"><input type="number" className={inputCls} value={v.max_cameras ?? ''} onChange={set('max_cameras')} /></FieldLabel>
            <FieldLabel label="Số cơ sở cấp phép *"><input type="number" className={inputCls} value={v.max_sites ?? ''} onChange={set('max_sites')} /></FieldLabel>
            <FieldLabel label="Lưu trữ ghi hình (ngày) *"><input type="number" className={inputCls} value={v.max_retention_days ?? ''} onChange={set('max_retention_days')} /></FieldLabel>
          </div>
          <Check checked={!!v.iot_enabled} onChange={set('iot_enabled')}>Bao gồm chức năng IoT (Thiết bị & Lịch sử cảm biến)</Check>
          {l.subject_type === 'AI_MODULE' && <FieldLabel label="Danh sách module AI áp dụng trong gói"><ModulePicker modules={catalog.aiModules} value={v.keys ?? []} onChange={set('keys')} /></FieldLabel>}
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-700">
            <p className="text-xs font-bold text-slate-900 dark:text-slate-100">Gia hạn / Điều chỉnh thời hạn hiệu lực</p>
            <p className="mb-2 text-2xs text-slate-500 dark:text-slate-400">{l.is_permanent || !l.valid_to ? 'Hiện tại: Vĩnh viễn' : `Hết hạn hiện tại: ${fmtDate(l.valid_to)}`}</p>
            <Seg value={v.mode} onChange={set('mode')} options={[{ value: 'KEEP', label: 'Giữ nguyên hạn' }, { value: 'EXTEND', label: 'Gia hạn thêm (+ngày)' }, { value: 'SET_DAYS', label: 'Đặt lại số ngày' }, { value: 'PERMANENT', label: 'Đặt Vĩnh viễn' }]} />
            {v.mode === 'EXTEND' && <FieldLabel label="Số ngày cộng thêm:" className="mt-2"><input type="number" className={inputCls} value={v.extend} onChange={set('extend')} /></FieldLabel>}
            {v.mode === 'SET_DAYS' && <FieldLabel label="Tổng số ngày hiệu lực tính từ hôm nay:" className="mt-2"><input type="number" className={inputCls} value={v.setDays} onChange={set('setDays')} /></FieldLabel>}
          </div>
          {l.status !== 'ACTIVE' && <Check checked={!!v.reactivate} onChange={set('reactivate')}>Kích hoạt lại bản quyền này sang trạng thái Đang hoạt động (ACTIVE)</Check>}
          <FieldLabel label="Ghi chú hợp đồng / khách hàng"><textarea rows={2} className={clsx(inputCls, 'h-auto py-2')} value={v.note ?? ''} onChange={set('note')} /></FieldLabel>
        </div>
      )}
    </Dialog>
  );
}

export function AssignModal({ license: l, orgs, saving, onClose, onSubmit }) {
  const [org, setOrg] = useState('');
  useEffect(() => { if (l) setOrg(String(orgs[0]?.id ?? '')); }, [l, orgs]);
  return (
    <Dialog open={!!l} onClose={onClose} icon={Link2} size="sm" title="Gán & kích hoạt bản quyền cho tổ chức"
      footer={<><Btn onClick={onClose}>Hủy bỏ</Btn><Btn variant="primary" loading={saving} onClick={() => onSubmit(l.license_id || l.id, { company_id: parseInt(org, 10) })} disabled={!org}>Xác nhận gán & kích hoạt</Btn></>}>
      <FieldLabel label="Doanh nghiệp / Tổ chức thụ hưởng *">
        <SelectBox value={org} onChange={setOrg} options={[{ value: '', label: 'Chọn tổ chức' }, ...orgs.map((o) => ({ value: String(o.id), label: `${o.name} (${o.code})` }))]} />
      </FieldLabel>
    </Dialog>
  );
}

export function DetailModal({ license: l, modules, onClose, onCopied }) {
  const nameOf = (c) => modules.find((m) => m.code === c)?.name ?? c;
  const box = (k, v) => (
    <div className="rounded-xl border border-slate-200 bg-slate-50 p-2.5 dark:border-slate-700 dark:bg-slate-800/60">
      <div className="text-2xs text-slate-500 dark:text-slate-400">{k}</div><div className="mt-0.5 text-sm font-bold text-slate-900 dark:text-white">{v}</div>
    </div>
  );
  return (
    <Dialog open={!!l} onClose={onClose} icon={Info} size="lg" title="Chi tiết bản quyền & mức sử dụng"
      footer={<><Btn icon={ClipboardList} onClick={() => { copy(summaryText(l)); onCopied('Đã sao chép toàn bộ thông tin bản quyền.'); }}>Sao chép thông tin đầy đủ</Btn><Btn onClick={onClose}>Đóng</Btn></>}>
      {l && (
        <div className="grid gap-3">
          <div className="grid gap-2 sm:grid-cols-3">
            {box('Tổ chức / Doanh nghiệp', l.company_name || 'Chưa gán tổ chức')}
            {box('Loại & Gói Bản Quyền', `${l.subject_display || l.subject_type} · ${l.plan_code}`)}
            {box('Trạng thái', <LicenseStatus status={l.status} />)}
            {box('Đã áp dụng / Hạn mức', `${l.used_cameras ?? 0} / ${l.max_cameras ?? '∞'} camera`)}
            {box('Thời hạn', l.is_permanent || !l.valid_to ? 'Vĩnh viễn' : `Hết hạn: ${fmtDate(l.valid_to)}`)}
            {box('Kích hoạt', fmtDate(l.activated_at))}
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-300">Mã bản quyền đầy đủ</p>
            <p className="select-all break-all rounded-lg border border-slate-200 bg-slate-100 p-2 font-mono text-2xs dark:border-slate-700 dark:bg-slate-800">{l.license_key || l.license_key_prefix}</p>
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold text-slate-600 dark:text-slate-300">Danh sách module AI & số camera đang bật</p>
            {(l.ai_module_keys ?? []).length ? (
              <div className="grid gap-1.5 sm:grid-cols-2">
                {l.ai_module_keys.map((c) => (
                  <div key={c} className="flex items-center justify-between rounded-lg border border-purple-500/20 bg-purple-500/5 px-2.5 py-1.5 text-xs">
                    <span><span className="font-semibold">{nameOf(c)}</span> <span className="font-mono text-2xs text-slate-500 dark:text-slate-400">{c}</span></span>
                    <span className="font-mono font-bold text-purple-700 dark:text-purple-300">{l.module_usage?.[c] ?? 0} cam</span>
                  </div>
                ))}
              </div>
            ) : <p className="text-xs italic text-slate-500 dark:text-slate-400">Không bao gồm Module AI</p>}
          </div>
          {l.note && <p className="rounded-lg bg-slate-50 p-2 text-xs text-slate-600 dark:bg-slate-800/60 dark:text-slate-300">{l.note}</p>}
        </div>
      )}
    </Dialog>
  );
}
