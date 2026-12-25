// Thêm / Chỉnh sửa camera — 3 tab "Thông tin cơ bản", "Module AI", "Khung giờ AI" như modal gốc.
import { useMemo, useState } from 'react';
import clsx from 'clsx';
import { Brain, Camera, CheckCircle, Clock, Eye, EyeOff, Hash, Search, Sparkles, XCircle, Zap } from 'lucide-react';
import { AppDialog, Btn, Dropdown, IconInput } from './ui';
import { AI_CATEGORIES, categoryOf } from '../cameraMeta';

const TAB_BTN = 'flex items-center gap-2 px-3.5 py-1.5 text-xs font-bold rounded-lg transition-all cursor-pointer';
const TAB_ON = 'bg-blue-600 text-white shadow-xs';
const TAB_OFF = 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800';
const LABEL = 'text-xs font-semibold text-slate-600 dark:text-[var(--color-text-secondary)]';
const SECTION = 'font-bold text-[var(--color-text-muted)] dark:text-[var(--color-text-secondary)] uppercase tracking-wider text-2xs';
const Req = () => <span className="text-2xs text-rose-700 dark:text-rose-300 font-semibold">*</span>;
const Err = ({ children }) => (children ? <p className="m-0 text-2xs font-medium text-rose-700 dark:text-rose-300">{children}</p> : null);

const slugCode = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd')
  .toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

function StreamInput({ label, required, value, onChange, show, onToggle, testid, error }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className={clsx(LABEL, 'flex items-center justify-between')}>
        <span>{label}</span>
        {required ? <Req /> : <span className="text-2xs text-[var(--color-text-secondary)] font-normal">(Tùy chọn)</span>}
      </label>
      <div className="relative flex items-center">
        <IconInput icon={Zap} type={show ? 'text' : 'password'} value={value} onChange={(e) => onChange(e.target.value)}
          placeholder="rtsp://tên người dùng:password@ip:port/h264" autoComplete="off" spellCheck={false} data-testid={testid}
          inputClassName={clsx('pr-10 font-mono text-xs', error && '!border-rose-500')} />
        <button type="button" onClick={onToggle} title={show ? 'Ẩn giá trị' : 'Hiện giá trị'} aria-label={show ? 'Ẩn giá trị' : 'Hiện giá trị'}
          className="absolute right-2.5 p-1 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer z-10">
          {show ? <EyeOff size={15} /> : <Eye size={15} />}
        </button>
      </div>
      <Err>{error}</Err>
    </div>
  );
}

function BasicTab({ form, set, errors, hierarchy, isEdit }) {
  const [showMain, setShowMain] = useState(!isEdit);
  const [showSub, setShowSub] = useState(!isEdit);
  const toggleAll = () => { const v = !(showMain && showSub); setShowMain(v); setShowSub(v); };
  const org = hierarchy.orgs[0];
  const siteOpts = [{ value: '', label: 'Chọn Cơ sở / Site' }, ...hierarchy.sites.map((s) => ({ value: String(s.id), label: `${s.name} (${s.code})` }))];
  const areaOpts = [{ value: '', label: 'Chọn Phân khu / Area' }, ...hierarchy.areas
    .filter((a) => !form.site_id || String(a.siteId) === form.site_id).map((a) => ({ value: String(a.id), label: `${a.name} (${a.code})` }))];
  const zoneOpts = [{ value: '', label: 'Chọn Zone' }, ...hierarchy.zones
    .filter((z) => (!form.area_id || String(z.areaId) === form.area_id) && (!form.site_id || String(z.siteId) === form.site_id))
    .map((z) => ({ value: String(z.id), label: `${z.name} (${z.code})` }))];
  const bothShown = showMain && showSub;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label className={clsx(LABEL, 'flex items-center justify-between')}><span>Tên Camera</span><Req /></label>
        <IconInput icon={Camera} type="text" placeholder="Nhập tên camera..." value={form.name} onChange={(e) => set({ name: e.target.value })}
          inputClassName={errors.name && '!border-rose-500'} />
        <Err>{errors.name}</Err>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className={clsx(LABEL, 'flex items-center justify-between')}><span>Mã Camera</span><Req /></label>
        <div className="relative flex items-center">
          <IconInput icon={Hash} type="text" placeholder="Nhập mã camera..." value={form.code} onChange={(e) => set({ code: e.target.value })}
            inputClassName={clsx('pr-9', errors.code && '!border-rose-500')} />
          <button type="button" title="Tạo mã từ tên" aria-label="Tạo mã từ tên" onClick={() => set({ code: slugCode(form.name) })}
            className="absolute right-2 p-1 text-blue-700 hover:text-blue-700 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 rounded-md transition-colors cursor-pointer">
            <Sparkles size={15} />
          </button>
        </div>
        <Err>{errors.code}</Err>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className={LABEL}><span>Tổ chức</span></label>
        <Dropdown className="h-10" disabled value="org" onChange={() => {}}
          options={[{ value: 'org', label: org ? `${org.name} (${org.code})` : 'Chọn tổ chức' }]} />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="flex flex-col gap-1.5">
          <label className={LABEL}><span>Cơ sở / Site</span></label>
          <Dropdown className="h-10" value={form.site_id} options={siteOpts} onChange={(v) => set({ site_id: v, area_id: '', zone_id: '' })} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className={LABEL}><span>Phân khu / Area</span></label>
          <Dropdown className="h-10" value={form.area_id} options={areaOpts} onChange={(v) => set({ area_id: v, zone_id: '' })} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className={LABEL}><span className="flex items-center gap-1">Zone quản lý <Req /></span></label>
          <Dropdown className="h-10" value={form.zone_id} options={zoneOpts} onChange={(v) => set({ zone_id: v })} />
          <Err>{errors.zone_id}</Err>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <label className={LABEL}>Trạng Thái</label>
        <Dropdown className="h-10" value={form.status} onChange={(v) => set({ status: v })}
          options={[{ value: 'ONLINE', label: 'Trực tuyến' }, { value: 'OFFLINE', label: 'Ngoại tuyến' }, { value: 'MAINTENANCE', label: 'Bảo trì' }]} />
      </div>

      <div className="border-t border-slate-200 dark:border-[var(--color-border)] pt-4 flex flex-col gap-3">
        <div className="flex items-center justify-between gap-2">
          <div className={SECTION}>Luồng RTSP / HLS Stream</div>
          <button type="button" onClick={toggleAll} data-testid="camera-modal-toggle-streams-btn"
            className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md text-2xs font-semibold border border-slate-200 dark:border-[var(--color-border)] bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:border-blue-500 transition-colors cursor-pointer">
            {bothShown ? <EyeOff size={13} /> : <Eye size={13} />}
            <span>{bothShown ? 'Ẩn đường dẫn' : 'Hiện đường dẫn'}</span>
          </button>
        </div>
        {isEdit && !bothShown && (
          <p className="text-2xs text-slate-500 dark:text-slate-400 m-0">Đường dẫn luồng RTSP được ẩn mặc định để bảo vệ mật khẩu và địa chỉ IP camera.</p>
        )}
        <StreamInput label="Luồng chính" required value={form.main_stream} onChange={(v) => set({ main_stream: v })}
          show={showMain} onToggle={() => setShowMain((s) => !s)} testid="camera-modal-main-stream-input" error={errors.main_stream} />
        <StreamInput label="Luồng phụ" value={form.sub_stream} onChange={(v) => set({ sub_stream: v })}
          show={showSub} onToggle={() => setShowSub((s) => !s)} testid="camera-modal-sub-stream-input" />
      </div>

      <div className="border-t border-slate-200 dark:border-[var(--color-border)] pt-4 flex flex-col gap-3">
        <div className={SECTION}>Cấu hình bổ sung</div>
        <div className="flex flex-col gap-1.5 mt-1">
          <label className={LABEL}>Mô tả</label>
          <textarea value={form.description} onChange={(e) => set({ description: e.target.value })}
            className="w-full p-4 text-xs bg-[var(--color-bg-input)] border border-[var(--color-border)] rounded-lg text-[var(--color-text-primary)] outline-none transition-all focus:border-[var(--color-primary)] placeholder-[var(--color-text-muted)]/50 min-h-[80px]"
            placeholder="Thêm ghi chú về mục đích hoặc khu vực giám sát của camera..." />
        </div>
      </div>
    </div>
  );
}

function ModulesTab({ modules, selected, toggle }) {
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState('all');
  const [cat, setCat] = useState('all');
  const on = modules.filter((m) => selected.has(m.code)).length;
  const counts = useMemo(() => {
    const c = { all: modules.length };
    for (const m of modules) c[categoryOf(m.code)] = (c[categoryOf(m.code)] ?? 0) + 1;
    return c;
  }, [modules]);
  const rows = modules.filter((m) => (cat === 'all' || categoryOf(m.code) === cat)
    && (filter === 'all' || (filter === 'on') === selected.has(m.code))
    && (!q || `${m.name} ${m.code}`.toLowerCase().includes(q.toLowerCase())));
  const chip = (active) => clsx('px-2.5 py-1 text-2xs font-bold rounded-lg border transition-all cursor-pointer',
    active ? 'bg-blue-600 text-white border-blue-600' : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-800');

  return (
    <div className="flex flex-col gap-3 min-h-[300px]">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-blue-100 dark:bg-blue-950/60 text-blue-700 dark:text-blue-400"><Brain size={18} /></div>
          <div>
            <h4 className="text-base font-bold text-slate-900 dark:text-slate-100 m-0">Cấu hình Module AI</h4>
            <span className="text-2xs text-slate-500 dark:text-slate-400">{on} / {modules.length} Đã bật</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-56">
            <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
            <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm kiếm Module AI..." aria-label="Tìm kiếm Module AI"
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 outline-none focus:border-blue-500 transition-colors" />
          </div>
          <div className="flex items-center gap-1">
            <button type="button" className={chip(filter === 'all')} onClick={() => setFilter('all')}>Tất cả ({modules.length})</button>
            <button type="button" className={chip(filter === 'on')} onClick={() => setFilter('on')}>Đã bật ({on})</button>
            <button type="button" className={chip(filter === 'off')} onClick={() => setFilter('off')}>Đã tắt ({modules.length - on})</button>
          </div>
        </div>
      </div>
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {AI_CATEGORIES.filter((c) => c.key === 'all' || counts[c.key]).map((c) => {
          const active = cat === c.key;
          return (
            <button key={c.key} type="button" onClick={() => setCat(c.key)}
              className={clsx('px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer',
                active ? 'bg-blue-600 text-white shadow-sm' : 'bg-slate-100 dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white border border-slate-200 dark:border-slate-800')}>
              <span>{c.label}</span>
              <span className={clsx('px-1.5 py-0.5 rounded-full text-2xs font-bold', active ? 'bg-white/20 text-white' : 'bg-white dark:bg-slate-800 text-slate-500 dark:text-slate-400')}>{counts[c.key] ?? 0}</span>
            </button>
          );
        })}
      </div>
      <div className="space-y-2.5 max-h-[50vh] overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 bg-slate-50/50 dark:bg-slate-950/60">
        {rows.length === 0 && <p className="m-0 py-8 text-center text-xs text-slate-500 dark:text-slate-400">Không tìm thấy Module AI phù hợp</p>}
        {rows.map((m) => {
          const p = selected.has(m.code);
          return (
            <div key={m.id ?? m.code}
              className={clsx('shrink-0 p-3 rounded-xl border transition-all flex flex-col gap-2.5',
                p ? 'bg-blue-50/90 dark:bg-blue-600/20 border-blue-400 dark:border-blue-500/80 shadow-xs' : 'bg-white dark:bg-slate-900/80 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700')}>
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-3 min-w-0 cursor-pointer flex-1 select-none">
                  <input type="checkbox" checked={p} onChange={() => toggle(m.code)}
                    className="w-4 h-4 rounded text-blue-700 dark:text-blue-300 border-slate-300 dark:border-slate-700 accent-blue-600 cursor-pointer" />
                  <div className="flex items-center gap-2 min-w-0">
                    <Brain size={15} className={clsx('shrink-0', p ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400')} />
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{m.name}</span>
                    <code className={clsx('text-2xs font-mono px-1.5 py-0.5 rounded shrink-0',
                      p ? 'bg-blue-100 text-blue-800 dark:bg-blue-500/20 dark:text-blue-300 font-bold' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400')}>{m.code}</code>
                  </div>
                </label>
                <div className="flex items-center gap-2 shrink-0">
                  <div className={p ? 'text-blue-700 dark:text-blue-400' : 'text-slate-500 dark:text-slate-400'}>
                    {p ? <CheckCircle size={18} /> : <XCircle size={18} />}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ScheduleTab({ modules, selected, goModules }) {
  const on = modules.filter((m) => selected.has(m.code));
  if (!on.length) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 py-10 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 text-center">
        <div className="grid place-items-center w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400"><Brain size={22} /></div>
        <p className="m-0 text-xs font-semibold text-slate-600 dark:text-slate-100">Chưa bật chức năng AI nào cho camera này</p>
        <button type="button" onClick={goModules}
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white cursor-pointer transition-colors">
          <Brain size={13} /> Chọn Module AI
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-2.5">
      {on.map((m) => (
        <div key={m.code} className="flex items-center justify-between gap-2 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/80">
          <div className="flex items-center gap-2 min-w-0">
            <Brain size={15} className="shrink-0 text-blue-600 dark:text-blue-400" />
            <span className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate">{m.name}</span>
            <code className="text-2xs font-mono px-1.5 py-0.5 rounded shrink-0 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400">{m.code}</code>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-2xs font-semibold border bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/30">
            <Clock size={11} /><span>24/7</span>
          </span>
        </div>
      ))}
    </div>
  );
}

const toForm = (c) => ({
  name: c?.name ?? '', code: c?.code ?? '',
  site_id: c?.site_id != null ? String(c.site_id) : '', area_id: c?.area_id != null ? String(c.area_id) : '', zone_id: c?.zone_id != null ? String(c.zone_id) : '',
  status: c?.status ?? 'ONLINE', main_stream: c?.main_stream ?? '', sub_stream: c?.sub_stream ?? '', description: c?.description ?? '',
});

export default function CameraFormModal({ open, camera, initialTab = 'basic', hierarchy, modules, saving, onClose, onSubmit }) {
  const isEdit = !!camera;
  const [tab, setTab] = useState(initialTab);
  const [form, setForm] = useState(() => toForm(camera));
  const [selected, setSelected] = useState(() => new Set(camera?.ai_modules ?? []));
  const [errors, setErrors] = useState({});
  const set = (patch) => { setForm((f) => ({ ...f, ...patch })); setErrors((e) => { const n = { ...e }; for (const k of Object.keys(patch)) delete n[k]; return n; }); };
  const toggle = (code) => setSelected((s) => { const n = new Set(s); if (n.has(code)) n.delete(code); else n.add(code); return n; });

  const submit = (e) => {
    e?.preventDefault();
    const err = {};
    if (!form.name.trim()) err.name = 'Tên camera là bắt buộc';
    if (!form.code.trim()) err.code = 'Mã camera là bắt buộc';
    if (!form.zone_id) err.zone_id = 'Zone quản lý là bắt buộc';
    if (!form.main_stream.trim()) err.main_stream = 'Luồng RTSP chính là bắt buộc';
    setErrors(err);
    if (Object.keys(err).length) { setTab('basic'); return; }
    const find = (arr, id) => arr.find((x) => String(x.id) === id);
    const site = find(hierarchy.sites, form.site_id); const area = find(hierarchy.areas, form.area_id); const zone = find(hierarchy.zones, form.zone_id);
    onSubmit({
      ...form, name: form.name.trim(), code: form.code.trim(),
      site_id: site?.id ?? null, site_name: site?.name ?? null, area_id: area?.id ?? null, area_name: area?.name ?? null,
      zone_id: zone?.id ?? null, zone_name: zone?.name ?? null, sub_stream: form.sub_stream || null,
      ai_modules: [...selected],
    });
  };

  return (
    <AppDialog open={open} onClose={onClose} maxWidth="max-w-[880px]"
      title={isEdit ? 'Chỉnh sửa Camera' : 'Thêm Camera Mới'}
      description={isEdit ? 'Cập nhật cấu hình camera' : 'Cấu hình camera mới để giám sát'}
      icon={<Camera size={22} />} iconClassName="bg-slate-100 dark:bg-slate-800 text-blue-700 dark:text-blue-400"
      footer={<>
        <Btn onClick={onClose} disabled={saving}>Hủy</Btn>
        <Btn variant="primary" type="submit" form="camera-form" loading={saving}>
          {!saving && <CheckCircle size={16} />}
          <span>{isEdit ? 'Lưu thay đổi' : 'Tạo Camera'}</span>
        </Btn>
      </>}>
      <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5 mb-2" role="tablist">
        <button type="button" role="tab" aria-selected={tab === 'basic'} className={clsx(TAB_BTN, tab === 'basic' ? TAB_ON : TAB_OFF)} onClick={() => setTab('basic')}>
          <Camera size={14} /><span>Thông tin cơ bản</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === 'modules'} className={clsx(TAB_BTN, tab === 'modules' ? TAB_ON : TAB_OFF)} onClick={() => setTab('modules')}>
          <Brain size={14} /><span>Module AI</span>
        </button>
        <button type="button" role="tab" aria-selected={tab === 'schedule'} data-testid="camera-modal-tab-ai-schedule" className={clsx(TAB_BTN, tab === 'schedule' ? TAB_ON : TAB_OFF)} onClick={() => setTab('schedule')}>
          <Clock size={14} /><span>Khung giờ AI</span>
        </button>
      </div>
      <form id="camera-form" className="flex flex-col gap-4" onSubmit={submit} noValidate>
        {tab === 'basic' && <BasicTab form={form} set={set} errors={errors} hierarchy={hierarchy} isEdit={isEdit} />}
        {tab === 'modules' && <ModulesTab modules={modules} selected={selected} toggle={toggle} />}
        {tab === 'schedule' && <ScheduleTab modules={modules} selected={selected} goModules={() => setTab('modules')} />}
      </form>
    </AppDialog>
  );
}
