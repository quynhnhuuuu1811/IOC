// Modal "Cấu hình Tổ chức" (SuperAdmin) — 6 tab như bản gốc: Thương hiệu, Bố cục, Menu, AI, Tính năng, Bảo mật.
import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { Image, LayoutTemplate, Menu, Cpu, Puzzle, ShieldCheck, Settings, Save, Upload, Plus, Trash2 } from 'lucide-react';
import { api, useApi, listOf, unwrap } from '@/lib/api';
import { objOf, Toggle } from './AdminKit';
import { LModal, LButton, LInput, LSelect } from './AdminUsersUi';
import { LayoutTab, MenuTab, ModulesTab, FeaturesTab } from './AdminCompaniesSettingsTabs';

const TABS = [
  { id: 'branding', label: 'Thương hiệu & Logo', icon: Image }, { id: 'layout', label: 'Bố cục & Giao diện', icon: LayoutTemplate, sa: true },
  { id: 'menu', label: 'Quản lý Menu', icon: Menu, sa: true }, { id: 'modules', label: 'Cấu hình AI / Modules', icon: Cpu, sa: true },
  { id: 'features', label: 'Tính năng mở rộng', icon: Puzzle, sa: true }, { id: 'security', label: 'Bảo mật & Phiên', icon: ShieldCheck, sa: true },
];
const CHANNELS = [['zalo', 'Zalo OA / Nhóm Zalo'], ['telegram', 'Telegram Bot / Nhóm'], ['phone', 'Số điện thoại trực ban'], ['email', 'Email vận hành'], ['portal', 'Cổng hỗ trợ / Website'], ['ticket', 'Hệ thống Ticket / Helpdesk'], ['other', 'Kênh khác']];
const SOUNDS = [['coi_canh_bao', 'Còi cảnh báo'], ['chuong', 'Chuông'], ['bip', 'Tiếng bíp'], ['none', 'Tắt âm thanh']];
const DEF_POLICY = { min_length: 12, max_length: 64, require_lowercase: true, require_uppercase: true, require_digit: true, require_special: true };

const Box = ({ title, desc, className, children }) => (
  <div className={clsx('rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60', className)}>
    <label className="mb-2 block text-sm font-bold text-slate-900 dark:text-white">{title}</label>
    {desc && <p className="-mt-1 mb-2 text-xs text-slate-500 dark:text-slate-400">{desc}</p>}
    {children}
  </div>
);

function ImageBox({ title, src, round }) {
  return (
    <Box title={title}>
      <div className="flex h-40 flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white text-slate-500 dark:text-slate-400 dark:border-slate-700 dark:bg-slate-900">
        {src ? <img src={src} alt={title} className={round ? 'h-28 w-28 rounded-full object-cover shadow-md ring-4 ring-white' : 'h-full w-full object-contain p-4'} />
          : <><span className={clsx('flex h-16 w-16 items-center justify-center bg-slate-100 dark:bg-slate-800', round ? 'rounded-full' : 'rounded-xl')}><Image size={30} /></span><span className="text-sm font-medium">Chưa tải ảnh lên</span></>}
      </div>
      <LButton variant="secondary" icon={Upload} className="mt-3 w-full">Tải lên</LButton>
    </Box>
  );
}

export function CompanySettingsModal({ company, platform, onClose, onSaved, flash }) {
  const id = company.id;
  const tabs = TABS.filter((t) => !t.sa || platform);
  const [tab, setTab] = useState('branding');
  const [dirty, setDirty] = useState(new Set());
  const [saving, setSaving] = useState(false);
  const orgQ = useApi(`/user-management/organizations/${id}`);
  const bizQ = useApi(`/organization-business/${id}`);
  const featQ = useApi(`/organization-features/${id}`);
  const modsQ = useApi('/ai-modules', { include_categories: true, include_disabled: true, limit: 500 });
  const orgSetQ = useApi('/ai-modules/organization-settings/list', { organization_id: id });
  const featSetQ = useApi('/ai-modules/organization-feature-settings/list', { organization_id: id });
  const licQ = useApi('/admin/licenses', { company_id: id, limit: 100 });

  const [brand, setBrand] = useState({ title: '', default_theme: '', primary_color: '', font_scale: '', hotline: '', email: '', channels: [], sound: 'coi_canh_bao' });
  const [biz, setBiz] = useState({ business_type: 'kcn', layout_config: {} });
  const [meta, setMeta] = useState({});
  const [menuItems, setMenuItems] = useState([]);
  const [customMenu, setCustomMenu] = useState(false);
  const [enabled, setEnabled] = useState({});
  const [master, setMaster] = useState(true);
  const [featOn, setFeatOn] = useState({});
  const [policy, setPolicy] = useState(DEF_POLICY);
  const [kickout, setKickout] = useState(false);

  useEffect(() => {
    const o = { ...company, ...objOf(orgQ.data) };
    const sup = o.meta?.support || {};
    setBrand((b) => ({ ...b, title: o.meta?.display_title || o.name || '', default_theme: o.default_theme || '', primary_color: o.meta?.primary_color || '', font_scale: o.font_scale ?? '', hotline: sup.hotline || '', email: sup.email || '', channels: sup.channels || [] }));
    setMeta(o.meta || {}); setPolicy({ ...DEF_POLICY, ...(o.password_policy || {}) }); setKickout(!!(o.single_session_kickout ?? o.meta?.single_session_kickout));
  }, [orgQ.data, company]);
  useEffect(() => {
    const b = objOf(bizQ.data);
    if (!b.business_type) return;
    setBiz({ business_type: b.business_type, layout_config: b.layout_config || {} });
    setMenuItems(b.sidebar_config?.custom_menu || b.menu_items || []);
    setCustomMenu(!!b.sidebar_config?.custom_menu?.length);
  }, [bizQ.data]);
  const feats = objOf(featQ.data);
  const modules = useMemo(() => listOf(modsQ.data).filter((m) => !m.parent_id && m.module_type !== 'IOT'), [modsQ.data]);
  useEffect(() => {
    const settings = listOf(orgSetQ.data);
    const on = {};
    for (const m of modules) {
      const s = settings.find((x) => x.ai_module_id === m.id || x.code === m.code);
      on[m.id] = s ? !!s.is_enabled : (feats.enabled_ai_modules ? feats.enabled_ai_modules.includes(m.code) : m.company_is_enabled !== false);
    }
    setEnabled(on); setMaster(!feats.ai_modules_explicitly_disabled);
    if (feats.alert_sound_preset) setBrand((b) => ({ ...b, sound: feats.alert_sound_preset }));
  }, [modules, orgSetQ.data, featQ.data]); // eslint-disable-line react-hooks/exhaustive-deps
  const licensed = useMemo(() => Object.fromEntries(listOf(licQ.data).flatMap((l) => (l.ai_module_keys || l.modules || []).map((k) => [k, l]))), [licQ.data]);
  const features = listOf(featSetQ.data);

  const mark = () => setDirty((d) => new Set(d).add(tab));
  const setB = (k) => (e) => { setBrand((b) => ({ ...b, [k]: e?.target ? e.target.value : e })); mark(); };
  const switchTab = (t) => { if (t !== tab && dirty.has(tab)) flash('Tab hiện tại có thay đổi chưa lưu. Vui lòng quay lại và nhấn Lưu cấu hình cho từng tab.', 'error'); setTab(t); };

  const save = async () => {
    setSaving(true);
    try {
      const org = `/user-management/organizations/${id}`;
      if (tab === 'branding') {
        const fs = brand.font_scale === '' ? null : Number(brand.font_scale);
        await api.patch(org, { default_theme: brand.default_theme || null, default_font_scale: fs, font_scale: fs, meta: { ...meta, display_title: brand.title, primary_color: brand.primary_color || null, support: { hotline: brand.hotline, email: brand.email, channels: brand.channels } } });
      } else if (tab === 'layout') {
        await api.patch(`/organization-business/${id}`, { business_type: biz.business_type, layout_config: biz.layout_config });
        await api.patch(org, { meta: { allow_org_map: !!meta.allow_org_map, allow_free_camera_placement: !!meta.allow_free_camera_placement } });
      } else if (tab === 'menu') {
        await api.patch(`/organization-business/${id}`, { sidebar_config: customMenu ? { custom_menu: menuItems } : {} });
      } else if (tab === 'modules') {
        await api.patch('/ai-modules/organization-settings/bulk', { organization_id: id, ai_modules_explicitly_disabled: !master, settings: modules.map((m) => ({ ai_module_id: m.id, is_enabled: !!enabled[m.id] })) });
      } else if (tab === 'features') {
        await api.patch('/ai-modules/organization-feature-settings/bulk', { organization_id: id, settings: Object.entries(featOn).map(([feature_key, is_enabled]) => ({ feature_key, is_enabled })) });
      } else if (tab === 'security') {
        await api.patch(org, { password_policy: policy, meta: { single_session_kickout: kickout, password_policy: policy } });
      }
      setDirty((d) => { const n = new Set(d); n.delete(tab); return n; });
      flash('Đã lưu cấu hình doanh nghiệp thành công!'); onSaved?.();
    } catch (e) { flash(e?.body?.detail || e?.message || 'Lỗi lưu cấu hình doanh nghiệp', 'error'); } finally { setSaving(false); }
  };
  const resetMenu = async () => {
    try { const r = await api.get(`/organization-business/menu-templates/${biz.business_type}`); const items = listOf(r); if (items.length) setMenuItems(items); flash('Đã tải lại danh sách menu theo mẫu của loại tổ chức'); }
    catch { flash('Không thể tải mẫu menu', 'error'); }
  };

  return (
    <LModal open onClose={onClose} size="xl" icon={Settings} title="Cấu hình Tổ chức" description={company.name}
      footer={<><LButton variant="secondary" onClick={onClose}>Hủy</LButton><LButton icon={Save} loading={saving} onClick={save}>{saving ? 'Đang lưu...' : 'Lưu cấu hình'}</LButton></>}>
      <div className="flex flex-col gap-4 text-slate-900 dark:text-slate-100" onChangeCapture={mark}>
        <div className="grid gap-2 rounded-xl border border-slate-200 bg-slate-100 p-1 dark:border-slate-800 dark:bg-slate-900" style={{ gridTemplateColumns: `repeat(${tabs.length}, minmax(0, 1fr))` }}>
          {tabs.map(({ id: t, label, icon: Icon }) => (
            <LButton key={t} variant={tab === t ? 'primary' : 'ghost'} onClick={() => switchTab(t)} className="h-8 px-2">
              <Icon size={15} /><span className="truncate">{label}</span>{dirty.has(t) && <span className="ml-1 inline-block h-1.5 w-1.5 rounded-full bg-amber-400" title="Có thay đổi chưa lưu" />}
            </LButton>
          ))}
        </div>

        {tab === 'branding' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Box title="Tiêu đề Hiển thị" className="md:col-span-2"><LInput value={brand.title} onChange={setB('title')} placeholder={company.name} /></Box>
            <Box title="Giao diện mặc định của tổ chức">
              <LSelect value={brand.default_theme} onChange={setB('default_theme')} options={[{ value: '', label: 'Mặc định toàn hệ thống (Kế thừa từ Hệ thống)' }, { value: 'light', label: 'Giao diện Sáng (Light)' }, { value: 'dark', label: 'Giao diện Tối (Dark)' }]} />
            </Box>
            <Box title="Màu sắc nhận diện thương hiệu">
              <div className="flex items-center gap-2">
                <input type="color" aria-label="Chọn màu" value={brand.primary_color || '#2563eb'} onChange={setB('primary_color')} className="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-700" />
                <LInput value={brand.primary_color} onChange={setB('primary_color')} placeholder="#2563eb" />
                <LButton variant="secondary" className="shrink-0 whitespace-nowrap" onClick={() => { setBrand((b) => ({ ...b, primary_color: '' })); mark(); }}>Khôi phục màu mặc định</LButton>
              </div>
            </Box>
            <Box title="Cỡ chữ mặc định của tổ chức">
              <LSelect value={String(brand.font_scale)} onChange={setB('font_scale')} options={[{ value: '', label: 'Mặc định hệ thống — Tiêu chuẩn (16px)' }, ...[14, 15, 17, 18].map((n) => ({ value: String(n / 16), label: `${n}px` }))]} />
            </Box>
            <Box title="Kiểu âm thanh cảnh báo (2 giây)"><LSelect value={brand.sound} onChange={setB('sound')} options={SOUNDS.map(([value, label]) => ({ value, label }))} /></Box>
            <ImageBox title="Logo Thương hiệu" src={`/api/v1/organization-branding/${id}/logo`} />
            <ImageBox title="Ảnh đại diện Tổ chức" round />
            <Box title="Thông tin hỗ trợ vận hành (/help)" desc="Thiết lập hotline, email và các kênh hỗ trợ vận hành hiển thị trên trang Trợ giúp của tổ chức." className="md:col-span-2">
              <div className="grid gap-3 sm:grid-cols-2">
                <div><span className="mb-1 block text-xs font-semibold">Hotline hỗ trợ</span><LInput value={brand.hotline} onChange={setB('hotline')} placeholder="1900 xxxx hoặc +84 24 xxxx xxxx" /></div>
                <div><span className="mb-1 block text-xs font-semibold">Email hỗ trợ</span><LInput value={brand.email} onChange={setB('email')} placeholder="support@company.com" /></div>
              </div>
              <div className="mt-3 flex items-center justify-between"><span className="text-xs font-semibold">Kênh hỗ trợ vận hành</span>
                <LButton variant="secondary" icon={Plus} className="h-8" onClick={() => { setBrand((b) => ({ ...b, channels: [...b.channels, { type: 'zalo', name: '', value: '' }] })); mark(); }}>Thêm kênh hỗ trợ</LButton></div>
              {!brand.channels.length && <p className="mt-2 text-xs italic text-slate-500 dark:text-slate-400">Chưa cấu hình kênh hỗ trợ vận hành nào.</p>}
              {brand.channels.map((c, i) => {
                const upd = (k, v) => { setBrand((b) => ({ ...b, channels: b.channels.map((x, j) => (j === i ? { ...x, [k]: v } : x)) })); mark(); };
                return (
                  <div key={i} className="mt-2 grid gap-2 sm:grid-cols-[180px_1fr_1fr_auto]">
                    <LSelect value={c.type} onChange={(v) => upd('type', v)} options={CHANNELS.map(([value, label]) => ({ value, label }))} />
                    <LInput value={c.name} onChange={(e) => upd('name', e.target.value)} placeholder="Tên hiển thị kênh (VD: Trực ban 24/7)" />
                    <LInput value={c.value} onChange={(e) => upd('value', e.target.value)} placeholder="Nhập thông tin liên hệ..." />
                    <LButton variant="ghost" icon={Trash2} aria-label="Xóa kênh" onClick={() => { setBrand((b) => ({ ...b, channels: b.channels.filter((_, j) => j !== i) })); mark(); }} />
                  </div>
                );
              })}
            </Box>
          </div>
        )}
        {tab === 'layout' && <LayoutTab biz={biz} setBiz={(f) => { setBiz(f); mark(); }} meta={meta} setMeta={(f) => { setMeta(f); mark(); }} />}
        {tab === 'menu' && <MenuTab items={menuItems} setItems={(f) => { setMenuItems(f); mark(); }} custom={customMenu} setCustom={(v) => { setCustomMenu(v); mark(); }} onReset={resetMenu} />}
        {tab === 'modules' && <ModulesTab modules={modules} enabled={enabled} setEnabled={(f) => { setEnabled(f); mark(); }} master={master} setMaster={(v) => { setMaster(v); mark(); }} licensed={licensed} />}
        {tab === 'features' && <FeaturesTab features={features} enabled={featOn} setEnabled={(f) => { setFeatOn(f); mark(); }} />}
        {tab === 'security' && (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Box title="Chính sách mật khẩu">
              <div className="grid grid-cols-2 gap-3">
                <div><span className="mb-1 block text-xs font-semibold">Độ dài tối thiểu</span><LInput type="number" min={6} max={64} value={policy.min_length} onChange={(e) => setPolicy((p) => ({ ...p, min_length: Number(e.target.value) }))} /></div>
                <div><span className="mb-1 block text-xs font-semibold">Độ dài tối đa</span><LInput type="number" min={8} max={128} value={policy.max_length} onChange={(e) => setPolicy((p) => ({ ...p, max_length: Number(e.target.value) }))} /></div>
              </div>
              {[['require_lowercase', 'Chữ thường (a-z)'], ['require_uppercase', 'Chữ hoa (A-Z)'], ['require_digit', 'Chữ số (0-9)'], ['require_special', 'Ký tự đặc biệt']].map(([k, l]) => (
                <label key={k} className="mt-2 flex items-center gap-2 text-xs"><input type="checkbox" className="h-4 w-4 accent-blue-600" checked={!!policy[k]} onChange={(e) => setPolicy((p) => ({ ...p, [k]: e.target.checked }))} />{l}</label>
              ))}
            </Box>
            <Box title="Phiên đăng nhập">
              <div className="flex items-start gap-3">
                <Toggle checked={kickout} onChange={(v) => { setKickout(v); mark(); }} label="Single Session Kickout" />
                <span className="text-xs text-slate-600 dark:text-slate-300">Tự động đăng xuất phiên cũ khi đăng nhập trên thiết bị mới (Single Session Kickout)</span>
              </div>
            </Box>
          </div>
        )}
        {(orgQ.isLoading || bizQ.isLoading) && <p className="text-center text-xs italic text-slate-500 dark:text-slate-400">Đang tải cấu hình...</p>}
        {unwrap(orgQ.error) && <p className="text-xs text-rose-700 dark:text-rose-300">Lỗi tải cấu hình doanh nghiệp</p>}
      </div>
    </LModal>
  );
}
