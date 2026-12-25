// Tab "Thông tin chung & Thương hiệu" của màn Cấu hình hệ thống.
import { useEffect, useState } from 'react';
import clsx from 'clsx';
import {
  CheckCircle2, Eye, Globe, Image as ImageIcon, Lock, Monitor, Moon, Plus, RotateCcw, Save, Share2, Sparkles, Sun, Trash2,
  Type, Upload, UserPlus,
} from 'lucide-react';
import { api, useApi } from '@/lib/api';
import { objOf } from './AdminKit';
import { BOX, Chip, IconTile, OptionBtn, PeerSwitch } from './AdminSystemConfigUi';

const DEFAULT_FEATURES = ['Dashboard IOC', 'Camera AI', 'IoT môi trường', 'Quy trình xử lý (SOP)', 'Giám sát liên tục 24/7'];
const DEFAULT_TITLE = 'Hệ thống giám sát camera';
const DEFAULT_LOGIN_BG = '/images/login-bg.jpg';
const FIELD = 'w-full h-9 px-3 text-xs bg-bg-muted text-ink border border-line rounded-lg focus:outline-none focus:border-blue-500 transition-colors';
const AREA = 'w-full p-2.5 text-xs text-ink border border-line rounded-lg focus:outline-none focus:border-blue-500 resize-none transition-colors';
const LBL = 'text-xs font-semibold text-ink flex items-center gap-1.5';
const UPLOAD = 'inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-ink bg-bg-card border border-line rounded-lg hover:text-blue-700 hover:border-blue-500/40 transition-all cursor-pointer';
const DANGER = 'inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300 bg-rose-500/10 border border-rose-500/30 rounded-lg hover:bg-rose-500/20 disabled:opacity-60';

/** PATCH multipart như bản gốc (organization-branding/platform nhận FormData). */
async function patchBranding(fields) {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v !== undefined) fd.append(k, v instanceof File ? v : typeof v === 'object' ? JSON.stringify(v) : String(v));
  const res = await fetch('/api/v1/organization-branding/platform', { method: 'PATCH', body: fd });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json().catch(() => ({}));
}

function ImageBlock({ icon, label, badge, hint, preview, emptyText, minW = 'min-w-[180px]', imgCls = 'max-h-16 max-w-[200px] w-auto h-auto object-contain', accept, uploadLabel, clearLabel, onFile, onClear, busy, extra, right }) {
  return (
    <div className={clsx('flex flex-col gap-2.5', BOX)}>
      <div className="flex items-center justify-between gap-2">
        <span className={LBL}>{icon}{label}</span>
        {badge && <span className="flex shrink-0 items-center gap-1 text-2xs font-semibold text-emerald-700 dark:text-emerald-400"><CheckCircle2 size={12} />{badge}</span>}
        {right}
      </div>
      {hint && <p className="m-0 text-2xs text-ink-soft">{hint}</p>}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className={clsx('flex min-h-[84px] items-center justify-center overflow-hidden rounded-lg border border-dashed border-line bg-white px-4 py-2.5 dark:bg-slate-900', minW)}>
          {preview ? <img src={preview} alt={label} className={imgCls} /> : <span className="text-center text-xs text-slate-500 dark:text-slate-400">{emptyText}</span>}
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <label className={clsx(UPLOAD, busy && 'pointer-events-none opacity-60')}>
            <Upload size={14} /><span>{uploadLabel}</span>
            <input type="file" accept={accept} className="hidden" disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onFile(f); }} />
          </label>
          {onClear && <button type="button" disabled={busy} onClick={onClear} className={DANGER}><Trash2 size={14} /><span>{clearLabel}</span></button>}
          {extra}
        </div>
      </div>
    </div>
  );
}

export default function BrandingTab({ flash }) {
  const brandQ = useApi('/organization-branding/platform');
  const authQ = useApi('/user-management/system/auth-config');
  const r = objOf(brandQ.data);
  const auth = objOf(authQ.data);
  const [busy, setBusy] = useState(false);
  const [reg, setReg] = useState(false);
  const [theme, setTheme] = useState('light');
  const [local, setLocal] = useState({});
  const [cleared, setCleared] = useState({});
  const [txt, setTxt] = useState({ title: '', og_title: '', meta_description: '', meta_keywords: '', login_title: '', login_subtitle: '' });
  const [features, setFeatures] = useState(DEFAULT_FEATURES);

  useEffect(() => { setReg(!!auth.registration_enabled); if (auth.login_theme) setTheme(auth.login_theme); }, [authQ.data]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!brandQ.data) return;
    setTxt({ title: r.title || '', og_title: r.og_title || '', meta_description: r.meta_description || '', meta_keywords: r.meta_keywords || '', login_title: r.login_title || '', login_subtitle: r.login_subtitle || '' });
    if (Array.isArray(r.login_features) && r.login_features.length) setFeatures(r.login_features);
  }, [brandQ.data]); // eslint-disable-line react-hooks/exhaustive-deps

  const texts = () => ({ ...txt, login_features: features.map((a) => a.trim()).filter(Boolean) });
  const run = async (fields, ok, fail, after) => {
    setBusy(true);
    try { await patchBranding({ ...texts(), ...fields }); after?.(); flash(ok); } catch (e) { flash(e?.message || fail, 'error'); } finally { setBusy(false); }
  };
  const upload = (key, field, ok, fail) => (file) => run({ [field]: file }, ok, fail, () => { setLocal((p) => ({ ...p, [key]: URL.createObjectURL(file) })); setCleared((p) => ({ ...p, [key]: false })); });
  const clear = (key, field, ok, fail) => () => run({ [field]: 'true' }, ok, fail, () => { setLocal((p) => ({ ...p, [key]: '' })); setCleared((p) => ({ ...p, [key]: true })); });
  const has = (key, flag, url) => !cleared[key] && (!!local[key] || (!!r[flag] && !!r[url]));
  const src = (key, flag, url, def = '') => (cleared[key] ? def : local[key] || (r[flag] && r[url]) || def);

  const setRegistration = async (on) => {
    const prev = reg; setReg(on); setBusy(true);
    try { await api.patch('/user-management/system/auth-config', { registration_enabled: on }); flash(on ? 'Đã bật chức năng đăng ký tài khoản mới' : 'Đã tắt chức năng đăng ký tài khoản mới (Chỉ đăng nhập bằng tài khoản đã cấp)'); }
    catch (e) { setReg(prev); flash(e?.message || 'Lỗi khi lưu cấu hình xác thực', 'error'); } finally { setBusy(false); }
  };
  const setLoginTheme = async (t) => {
    if (t === theme) return;
    const prev = theme; setTheme(t); setBusy(true);
    try {
      await api.patch('/user-management/system/auth-config', { login_theme: t });
      flash(t === 'dark' ? 'Đã chuyển giao diện trang đăng nhập sang chế độ Tối' : t === 'system' ? 'Đã đặt giao diện trang đăng nhập theo Thiết bị (System)' : 'Đã chuyển giao diện trang đăng nhập sang chế độ Sáng');
    } catch (e) { setTheme(prev); flash(e?.message || 'Lỗi khi lưu cấu hình xác thực', 'error'); } finally { setBusy(false); }
  };

  const logo = cleared.logo || r.logo_hidden ? '' : src('logo', 'has_logo', 'logo_url');
  const loginBg = src('loginBg', 'has_login_bg', 'login_bg_url', DEFAULT_LOGIN_BG);
  const og = src('og', 'has_og_image', 'og_image_url');
  const light = theme === 'system' ? !document.documentElement.classList.contains('dark') : theme === 'light';
  const cardTitle = txt.og_title.trim() || txt.title.trim() || DEFAULT_TITLE;
  const cardDesc = txt.meta_description.trim() || DEFAULT_TITLE;
  const setT = (k) => (e) => setTxt((p) => ({ ...p, [k]: e.target.value }));
  const ThemeIcon = theme === 'dark' ? Moon : theme === 'system' ? Monitor : Sun;

  return (
    <div className="flex flex-col gap-4 rounded-xl border border-line bg-bg-muted p-4">
      <div className="flex items-start justify-between gap-3">
        <h3 className="m-0 flex items-center gap-2 text-base font-bold text-ink"><ImageIcon size={16} className="text-blue-500" />Thương hiệu hệ thống & Trang đăng nhập</h3>
        <div className="flex items-center gap-2">
          <Chip on={reg}>Đăng ký {reg ? 'Đã bật' : 'Đã tắt'}</Chip>
          {has('logo', 'has_logo', 'logo_url') && <span className="flex shrink-0 items-center gap-1 text-2xs font-semibold text-emerald-700 dark:text-emerald-400"><CheckCircle2 size={12} />Logo tùy chỉnh</span>}
        </div>
      </div>

      <div className={clsx('flex flex-col gap-3', BOX)}>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5"><IconTile icon={UserPlus} /><label htmlFor="splash-reg-toggle" className="cursor-pointer text-xs font-semibold text-ink">Cho phép đăng ký tài khoản mới</label></div>
          <PeerSwitch id="splash-reg-toggle" checked={reg} disabled={busy || authQ.isLoading} onChange={setRegistration} />
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <OptionBtn active={!reg} icon={Lock} disabled={busy} onClick={() => setRegistration(false)}>Chỉ đăng nhập bằng tài khoản đã cấp</OptionBtn>
          <OptionBtn active={reg} icon={UserPlus} disabled={busy} onClick={() => setRegistration(true)}>Cho phép tạo tài khoản tại trang Login</OptionBtn>
        </div>
      </div>

      <div className={clsx('flex flex-col gap-3', BOX)}>
        <div className="flex items-center gap-2.5"><IconTile icon={ThemeIcon} /><span className="text-xs font-semibold text-ink">Giao diện trang đăng nhập</span></div>
        <div className="grid grid-cols-3 gap-2">
          <OptionBtn center active={theme === 'light'} icon={Sun} disabled={busy} onClick={() => setLoginTheme('light')}>Sáng</OptionBtn>
          <OptionBtn center active={theme === 'dark'} icon={Moon} disabled={busy} onClick={() => setLoginTheme('dark')}>Tối</OptionBtn>
          <OptionBtn center active={theme === 'system'} icon={Monitor} disabled={busy} onClick={() => setLoginTheme('system')}>System</OptionBtn>
        </div>
      </div>

      <ImageBlock icon={<ImageIcon size={14} className="text-blue-500" />} label="Logo trang đăng nhập" busy={busy}
        badge={null} preview={logo} emptyText={r.logo_hidden || cleared.logo ? 'Không hiển thị logo' : 'Chưa cấu hình (mặc định trắng)'}
        accept="image/png,image/jpeg,image/webp,image/svg+xml" uploadLabel={has('logo', 'has_logo', 'logo_url') ? 'Đổi ảnh' : 'Chèn ảnh'}
        onFile={upload('logo', 'file', 'Đã cập nhật logo trang đăng nhập.', 'Không lưu được logo')}
        onClear={has('logo', 'has_logo', 'logo_url') ? clear('logo', 'clear_logo', 'Đã ẩn logo trên trang đăng nhập.', 'Không lưu được logo') : null} clearLabel="Không dùng logo"
        extra={(r.has_logo || r.logo_hidden) && (
          <button type="button" disabled={busy} onClick={() => run({ reset_logo: 'true' }, 'Đã khôi phục logo trang đăng nhập mặc định.', 'Không lưu được cấu hình', () => setCleared((p) => ({ ...p, logo: false })))}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-bg-card px-3 py-2 text-xs font-medium text-ink hover:border-blue-500/40 disabled:opacity-60"><RotateCcw size={14} /><span>Khôi phục mặc định</span></button>
        )} />

      <ImageBlock icon={<Globe size={14} className="text-blue-500" />} label="Biểu tượng website (Favicon tab trình duyệt)" busy={busy} minW="min-w-[120px]" imgCls="h-12 w-12 object-contain"
        badge={has('favicon', 'has_avatar', 'avatar_url') && local.favicon ? 'Biểu tượng tùy chỉnh' : null}
        preview={src('favicon', 'has_avatar', 'avatar_url')} emptyText="Chưa cấu hình (mặc định trắng)"
        accept="image/png,image/jpeg,image/webp,image/svg+xml,image/x-icon,image/vnd.microsoft.icon" uploadLabel={has('favicon', 'has_avatar', 'avatar_url') ? 'Đổi biểu tượng' : 'Tải lên biểu tượng'}
        onFile={upload('favicon', 'avatar_file', 'Đã cập nhật biểu tượng website (Favicon).', 'Không lưu được biểu tượng website')}
        onClear={has('favicon', 'has_avatar', 'avatar_url') ? clear('favicon', 'clear_avatar', 'Đã xóa icon website (trở về mặc định trắng).', 'Không lưu được biểu tượng website') : null} clearLabel="Xóa icon (mặc định trắng)" />

      <ImageBlock icon={<ImageIcon size={14} className="text-blue-500" />} label="Ảnh nền trang đăng nhập" busy={busy} imgCls="max-h-16 max-w-[200px] w-auto h-auto rounded object-cover"
        right={<span className="shrink-0 text-2xs text-ink-soft">{has('loginBg', 'has_login_bg', 'login_bg_url') ? 'Ảnh nền tùy chỉnh' : 'Ảnh nền mặc định'}</span>}
        preview={loginBg} emptyText="" accept="image/png,image/jpeg,image/webp" uploadLabel="Đổi ảnh nền"
        onFile={upload('loginBg', 'login_bg_file', 'Đã cập nhật ảnh nền trang đăng nhập.', 'Không lưu được ảnh nền trang đăng nhập')}
        extra={has('loginBg', 'has_login_bg', 'login_bg_url') && (
          <button type="button" disabled={busy} onClick={clear('loginBg', 'clear_login_bg', 'Đã khôi phục ảnh nền trang đăng nhập mặc định.', 'Không lưu được ảnh nền trang đăng nhập')}
            className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-bg-card px-3 py-2 text-xs font-medium text-ink-soft hover:border-blue-500/40 hover:text-blue-700 disabled:opacity-60"><RotateCcw size={14} /><span>Khôi phục ảnh mặc định</span></button>
        )} />

      <ImageBlock icon={<Sparkles size={14} className="text-blue-500" />} label="Ảnh màn hình Loading (Chuyển từ Login vào Dashboard)" busy={busy}
        badge={has('loading', 'has_splash_logo', 'splash_logo_url') && local.loading ? 'Ảnh loading tùy chỉnh' : null}
        preview={src('loading', 'has_splash_logo', 'splash_logo_url')} emptyText="Chưa cấu hình (mặc định trắng)" accept="image/png,image/jpeg,image/webp,image/svg+xml"
        uploadLabel={has('loading', 'has_splash_logo', 'splash_logo_url') ? 'Đổi ảnh loading' : 'Tải lên ảnh loading'}
        onFile={upload('loading', 'splash_logo_file', 'Đã cập nhật ảnh màn hình Loading.', 'Không lưu được ảnh màn hình Loading')}
        onClear={has('loading', 'has_splash_logo', 'splash_logo_url') ? clear('loading', 'clear_splash_logo', 'Đã xóa ảnh màn hình Loading (trở về mặc định trắng).', 'Không lưu được ảnh màn hình Loading') : null} clearLabel="Xóa ảnh loading" />

      <ImageBlock icon={<Share2 size={14} className="text-blue-500" />} label="Ảnh xem trước chia sẻ liên kết (Link Preview / OG Image)" busy={busy} imgCls="max-h-16 max-w-[200px] w-auto h-auto rounded object-cover"
        hint="Hiển thị khi gửi đường dẫn hệ thống qua Zalo, Telegram, Facebook, Teams (khuyến nghị 1200×630px, PNG/JPG/WebP, ≤ 5MB)."
        badge={has('og', 'has_og_image', 'og_image_url') && local.og ? 'Ảnh preview tùy chỉnh' : null}
        preview={og} emptyText="Chưa cấu hình (chỉ hiển thị tiêu đề & mô tả)" accept="image/png,image/jpeg,image/webp"
        uploadLabel={og ? 'Đổi ảnh preview' : 'Tải lên ảnh preview'}
        onFile={upload('og', 'og_image_file', 'Đã cập nhật ảnh xem trước chia sẻ liên kết.', 'Không lưu được ảnh xem trước chia sẻ liên kết')}
        onClear={og ? clear('og', 'clear_og_image', 'Đã xóa ảnh xem trước chia sẻ liên kết.', 'Không lưu được ảnh xem trước chia sẻ liên kết') : null} clearLabel="Xóa ảnh preview" />

      <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); run({}, 'Đã lưu cấu hình tiêu đề và nội dung trang đăng nhập.', 'Không lưu được nội dung thương hiệu'); }}>
        <div className={clsx('flex flex-col gap-3', BOX)}>
          <span className={LBL}><Globe size={14} className="text-blue-500" />Metadata HTML & Xem trước liên kết (Link Preview)</span>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pf-title" className={LBL}><Globe size={13} className="text-blue-500" />Tiêu đề Website (Tab trình duyệt)</label>
              <input id="pf-title" type="text" maxLength={255} value={txt.title} onChange={setT('title')} disabled={busy} placeholder="Mặc định: Hệ thống giám sát camera" className={FIELD} />
            </div>
            <div className="flex flex-col gap-1.5">
              <label htmlFor="pf-og-title" className={LBL}><Share2 size={13} className="text-blue-500" />Tiêu đề khi chia sẻ liên kết (og:title)</label>
              <input id="pf-og-title" type="text" maxLength={255} value={txt.og_title} onChange={setT('og_title')} disabled={busy} placeholder="Để trống để dùng chung với Tiêu đề Website (mặc định: Hệ thống giám sát camera)" className={FIELD} />
            </div>
          </div>
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="pf-desc" className={LBL}><Type size={13} className="text-blue-500" />Mô tả Website & Chia sẻ liên kết (meta description / og:description)</label>
              <span className="text-2xs text-ink-soft">{txt.meta_description.length}/500</span>
            </div>
            <textarea id="pf-desc" rows={2} maxLength={500} value={txt.meta_description} onChange={setT('meta_description')} disabled={busy} placeholder="Mặc định: Hệ thống giám sát camera" className={clsx(AREA, 'bg-bg-muted')} />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="pf-kw" className={LBL}><Type size={13} className="text-blue-500" />Từ khóa HTML (meta keywords)</label>
            <input id="pf-kw" type="text" maxLength={500} value={txt.meta_keywords} onChange={setT('meta_keywords')} disabled={busy} placeholder="Mặc định: Hệ thống giám sát camera" className={FIELD} />
          </div>
          <div className="flex flex-col gap-1.5 border-t border-line pt-2">
            <span className={LBL}><Eye size={13} className="text-blue-500" />Xem trước thẻ chia sẻ liên kết (Zalo / Telegram / Facebook)</span>
            <div className="max-w-md overflow-hidden rounded-xl border border-line bg-bg-muted shadow-sm">
              {og && <div className="h-40 w-full overflow-hidden border-b border-line bg-slate-100 dark:bg-slate-900"><img src={og} alt={cardTitle} className="h-full w-full object-cover" /></div>}
              <div className="flex flex-col gap-1 p-3">
                <span className="truncate text-2xs uppercase tracking-wide text-ink-soft">{window.location.host || 'vms.atin.vn'}</span>
                <div className="line-clamp-2 text-sm font-bold text-ink">{cardTitle}</div>
                <p className="m-0 line-clamp-2 text-xs text-ink-soft">{cardDesc}</p>
                {!og && <span className="pt-1 text-2xs text-slate-500 dark:text-slate-400">Không có ảnh đính kèm — thẻ chia sẻ hiển thị dạng rút gọn</span>}
              </div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className={LBL}><Type size={13} className="text-blue-500" />Tiêu đề banner trang đăng nhập</label>
          <input type="text" value={txt.login_title} onChange={setT('login_title')} disabled={busy} placeholder="Mặc định: Trung tâm điều hành thông minh" className={clsx(FIELD, 'bg-bg')} />
        </div>
        <div className="flex flex-col gap-1.5">
          <label className={LBL}><Type size={13} className="text-blue-500" />Mô tả banner trang đăng nhập</label>
          <textarea rows={2} value={txt.login_subtitle} onChange={setT('login_subtitle')} disabled={busy} placeholder="Mặc định: Nền tảng giám sát thông minh tập trung..." className={clsx(AREA, 'bg-bg')} />
        </div>

        <div className="flex flex-col gap-2 border-t border-line pt-2">
          <div className="flex items-center justify-between">
            <label className={LBL}><Sparkles size={13} className="text-blue-500" />Thông tin tính năng nổi bật (Dưới banner đăng nhập)</label>
            <div className="flex items-center gap-2">
              <button type="button" onClick={() => setFeatures(DEFAULT_FEATURES)} disabled={busy} title="Dùng danh sách mặc định"
                className="inline-flex items-center gap-1 rounded-md border border-line bg-bg px-2 py-1 text-2xs font-medium text-ink-soft transition-colors hover:border-blue-500/30 hover:text-blue-700 disabled:opacity-60"><RotateCcw size={11} /><span>Mặc định</span></button>
              <button type="button" onClick={() => setFeatures((p) => [...p, ''])} disabled={busy}
                className="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 text-2xs font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60"><Plus size={12} /><span>Thêm mục</span></button>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {features.map((a, o) => (
              <div key={o} className="flex items-center gap-2 rounded-lg border border-line bg-bg p-1.5">
                <span className="w-5 shrink-0 text-center text-2xs font-bold text-slate-500 dark:text-slate-400">#{o + 1}</span>
                <input type="text" value={a} onChange={(e) => setFeatures((p) => p.map((x, i) => (i === o ? e.target.value : x)))} disabled={busy} placeholder="Nhập tên tính năng..."
                  aria-label={`Tính năng ${o + 1}`} className="h-7 flex-1 border-none bg-transparent px-2 text-xs text-ink focus:outline-none" />
                <button type="button" onClick={() => setFeatures((p) => p.filter((_, i) => i !== o))} disabled={busy || features.length <= 1} title="Xóa"
                  className="rounded-md p-1 text-slate-500 dark:text-slate-400 transition-colors hover:bg-rose-500/10 hover:text-rose-700 disabled:pointer-events-none disabled:opacity-30"><Trash2 size={13} /></button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-2 border-t border-line pt-2">
          <label className={LBL}><Eye size={13} className="text-blue-500" />Xem trước Banner Trang Đăng Nhập</label>
          <div className={clsx('relative select-none overflow-hidden rounded-xl border bg-cover p-5 shadow-inner transition-colors',
            light ? 'border-[#dde5f1] bg-white text-slate-900' : 'border-slate-700/60 bg-gradient-to-br from-[#0b1329] via-[#0d1b3e] to-[#0b1329] text-white')}
            style={loginBg ? { backgroundImage: `url("${loginBg}")`, backgroundPosition: '62% 48%' } : undefined}>
            {loginBg && <div aria-hidden className={clsx('pointer-events-none absolute inset-0 bg-gradient-to-r', light ? 'from-[#eef2f8]/95 via-[#eef2f8]/85 to-[#eef2f8]/40' : 'from-[#080c16]/95 via-[#080c16]/80 to-[#080c16]/35')} />}
            <div className="relative z-10">
              {logo && <div className="mb-4"><img src={logo} alt="Logo Preview" className="max-h-9 max-w-[160px] object-contain" /></div>}
              <h4 className={clsx('mb-2 text-base font-bold leading-snug tracking-tight', light ? 'text-slate-900 dark:text-slate-100' : 'text-white')}>{txt.login_title || 'Trung tâm điều hành thông minh'}</h4>
              <p className={clsx('mb-4 max-w-xl text-xs leading-relaxed', light ? 'text-slate-600 dark:text-slate-300' : 'text-slate-300')}>{txt.login_subtitle || 'Giám sát, phân tích và điều phối vận hành Khu Công Nghiệp theo thời gian thực trên một nền tảng duy nhất.'}</p>
              <ul className={clsx('m-0 flex list-none flex-wrap gap-x-5 gap-y-2 border-t p-0 pt-3', light ? 'border-[#b7c6de]/70' : 'border-slate-700/80')}>
                {features.filter(Boolean).map((a, o) => (
                  <li key={o} className={clsx('flex items-center gap-2 text-xs font-medium', light ? 'text-slate-600 dark:text-slate-300' : 'text-slate-200')}><span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#f6931d]" /><span>{a}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <div className="flex items-center justify-end gap-2 pt-2">
          <button type="submit" disabled={busy} className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:opacity-60">
            <Save size={14} /><span>{busy ? 'Đang lưu...' : 'Lưu nội dung'}</span>
          </button>
        </div>
      </form>
    </div>
  );
}
