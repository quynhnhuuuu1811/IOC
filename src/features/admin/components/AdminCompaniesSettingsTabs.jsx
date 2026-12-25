// Các tab "Bố cục & Giao diện", "Quản lý Menu", "Cấu hình AI / Modules", "Tính năng mở rộng" của modal Cấu hình Tổ chức.
import clsx from 'clsx';
import { RotateCcw, BadgeCheck, Cpu } from 'lucide-react';
import { Toggle } from './AdminKit';
import { LSelect, LInput, LButton } from './AdminUsersUi';

export const BUSINESS_TYPES = [
  ['kcn', 'Khu Công Nghiệp & Đô Thị (Industrial & Urban IOC)'], ['retail', 'Thương Mại & Chuỗi Bán Lẻ (Commercial & Retail)'],
  ['vp_bank', 'Tài Chính & Ngân Hàng (Banking & Finance)'], ['electric', 'Năng Lượng & Tiện Ích (Energy & Utilities)'],
  ['traffic', 'Giao Thông Thông Minh (Smart Traffic / ITS)'], ['xa_phuong', 'An Ninh Trật Tự & Đô Thị (Public Security)'],
  ['general', 'Hạ Tầng Kỹ Thuật VMS Tiêu Chuẩn (General VMS)'],
];
const DASHBOARDS = [
  ['kcn_ioc', 'Trung tâm Điều hành KCN (IOC)', 'Bản đồ số GIS, camera matrix, sự cố an ninh'], ['kcn_stats', 'KCN Số Liệu & Thống Kê (Pure Analytics & Records)'],
  ['kcn_map', 'Sơ đồ & Hạ tầng KCN'], ['retail_sales', 'Bán lẻ & Phễu Chuyển đổi', 'Phễu chuyển đổi, footfall, mật độ khách'], ['banking', 'Ngân hàng & Phòng giao dịch'],
  ['npcetc', 'Năng lượng & Điện lực'], ['traffic', 'Giao thông Thông minh (ITS)'], ['xa_phuong', 'An ninh Trật tự Đô thị'],
  ['exam_centers', 'Trung tâm sát hạch lái xe', 'Trung tâm theo cơ sở (Site) hoặc khu vực (Area), bản đồ khóa vùng, camera & AI'], ['general', 'Hệ thống VMS Tiêu chuẩn', 'Quản lý camera và sự kiện cơ bản'],
];
const REPORTS = [['retail_analytics', 'Báo cáo Phân tích Khách & Hiệu suất Bán hàng'], ['kcn_incidents', 'Báo cáo Sự cố An ninh & Vi phạm Vận hành KCN'], ['general', 'Báo cáo Tổng hợp Mặc định']];
const THEMES = [['theme_retail', 'Giao diện Bán lẻ (Indigo & Emerald)', '#6366f1'], ['theme_kcn', 'Giao diện KCN IOC (Dark Blue)', '#38bdf8'], ['theme_banking', 'Giao diện Ngân hàng', '#0284c7']];
const LANDING = [['dashboard', 'Bảng Điều Hành (Dashboard)'], ['live', 'Giám Sát Trực Tiếp (Live Matrix)'], ['reports', 'Báo Cáo Tổng Hợp (Reports)']];
const SIDEBAR = [['expanded', 'Thanh điều hướng Tiêu chuẩn (Đầy đủ tiêu đề)'], ['compact', 'Thanh điều hướng Tối giản (Thu gọn biểu tượng)']];
const MENU_LAYOUT = [['left_drawer', 'Menu Ngăn kéo Trượt Trái'], ['left_docked', 'Menu Cố định Trái (Icon/Mở rộng)']];
const SUBSTREAM = [6, 4, 8, 9, 16, 25, 36, 49, 64, 81, 100, 0];

const Section = ({ title, children, className }) => (
  <div className={clsx('rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60', className)}>
    <label className="mb-2 block text-sm font-bold text-slate-900 dark:text-white">{title}</label>
    {children}
  </div>
);
const opts = (arr) => arr.map(([value, label]) => ({ value, label }));

function CardPick({ items, value, onChange }) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {items.map(([id, name, desc, color]) => (
        <button key={id} type="button" onClick={() => onChange(id)}
          className={clsx('flex items-start gap-2 rounded-xl border p-3 text-left transition-colors', value === id ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-500/20 dark:bg-blue-950/40' : 'border-slate-200 bg-white hover:border-slate-300 dark:border-slate-700 dark:bg-slate-900')}>
          {color && <span className="mt-0.5 h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: color }} />}
          <span className="min-w-0">
            <span className="block text-xs font-bold text-slate-900 dark:text-white">{name}</span>
            {desc && <span className="block text-2xs text-slate-500 dark:text-slate-400">{desc}</span>}
          </span>
        </button>
      ))}
    </div>
  );
}

export function LayoutTab({ biz, setBiz, meta, setMeta }) {
  const lc = biz.layout_config || {};
  const setLc = (k, v) => setBiz((b) => ({ ...b, layout_config: { ...b.layout_config, [k]: v } }));
  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      <p className="rounded-xl border border-indigo-200 bg-indigo-50 p-3 text-xs text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/40 dark:text-indigo-300 md:col-span-2">
        Đặc quyền SuperAdmin: Thiết lập cấu trúc giao diện, mẫu bảng điều hành, trang khởi đầu và bảng màu nhận diện cho doanh nghiệp.
      </p>
      <Section title="Loại Hình Nghiệp Vụ Doanh Nghiệp (Business Type)" className="md:col-span-2">
        <LSelect value={biz.business_type} onChange={(v) => setBiz((b) => ({ ...b, business_type: v }))} options={opts(BUSINESS_TYPES)} />
      </Section>
      <Section title="Mẫu Bảng Điều Hành (Dashboard Template)" className="md:col-span-2"><CardPick items={DASHBOARDS} value={lc.dashboard_type} onChange={(v) => setLc('dashboard_type', v)} /></Section>
      <Section title="Mẫu Báo Cáo Chuyên Sâu (Report Template)"><LSelect value={lc.report_type} onChange={(v) => setLc('report_type', v)} options={opts(REPORTS)} /></Section>
      <Section title="Màn Hình Mặc Định Khi Đăng Nhập (Initial Landing View)"><LSelect value={lc.landing_page} onChange={(v) => setLc('landing_page', v)} options={opts(LANDING)} /></Section>
      <Section title="Bảng Màu & Nhận Diện (Theme Palette)" className="md:col-span-2"><CardPick items={THEMES.map(([id, n, c]) => [id, n, null, c])} value={lc.theme_key} onChange={(v) => setLc('theme_key', v)} /></Section>
      <Section title="Chế Độ Thanh Điều Hướng (Sidebar Navigation Mode)"><LSelect value={lc.sidebar_mode} onChange={(v) => setLc('sidebar_mode', v)} options={opts(SIDEBAR)} /></Section>
      <Section title="Kiểu Bố Cục Menu (Menu Layout Style)"><LSelect value={lc.menu_layout_mode} onChange={(v) => setLc('menu_layout_mode', v)} options={opts(MENU_LAYOUT)} /></Section>
      <Section title="Mô Hình Phân Cấp Cây Tổ Chức">
        <LSelect value={lc.hierarchy_mode || 'standard'} onChange={(v) => setLc('hierarchy_mode', v)} options={[{ value: 'standard', label: 'Tiêu chuẩn (4 cấp: Cơ sở → Khu vực → Phân vùng)' }, { value: 'compact', label: 'Tinh gọn (3 cấp: Cơ sở → Phân vùng, ẩn Khu vực)' }]} />
      </Section>
      <Section title="Bản đồ cấp Tổ chức (Org)">
        <LSelect value={meta.allow_org_map ? '1' : '0'} onChange={(v) => setMeta((m) => ({ ...m, allow_org_map: v === '1' }))} options={[{ value: '0', label: 'Không dùng bản đồ Tổ chức' }, { value: '1', label: 'Cho phép vẽ bản đồ Tổ chức' }]} />
      </Section>
      <Section title="Cột chọn camera bên trái trang giám sát trực tiếp (/monitoring)">
        <LSelect value={lc.monitoring_left_sidebar ? '1' : '0'} onChange={(v) => setLc('monitoring_left_sidebar', v === '1')} options={[{ value: '0', label: 'Tắt cột bên trái (Mặc định — Lưới toàn màn hình)' }, { value: '1', label: 'Bật cột danh sách Camera bên trái (Kéo thả & Chọn nhanh)' }]} />
      </Section>
      <Section title="Bố cục bắt đầu phát luồng phụ (/monitoring)">
        <LSelect value={String(lc.monitoring_sub_stream_min_grid ?? 6)} onChange={(v) => setLc('monitoring_sub_stream_min_grid', Number(v))}
          options={SUBSTREAM.map((n) => ({ value: String(n), label: n ? `Từ layout ${n} ô trở lên` : 'Không áp dụng (Toàn bộ layout đều phát luồng chính)' }))} />
      </Section>
    </div>
  );
}

export function MenuTab({ items, setItems, custom, setCustom, onReset }) {
  const upd = (i, k, v) => setItems((arr) => arr.map((x, j) => (j === i ? { ...x, [k]: v } : x)));
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex items-center gap-3">
          <Toggle checked={custom} onChange={setCustom} label="Tùy biến menu riêng cho tổ chức này" />
          <div>
            <p className="text-sm font-bold text-slate-900 dark:text-white">Tùy biến menu riêng cho tổ chức này</p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{custom ? 'Đang sử dụng cấu hình menu riêng biệt ghi đè lên mẫu của loại tổ chức' : 'Đang kế thừa cấu hình menu tự động theo Loại hình tổ chức'}</p>
          </div>
        </div>
        <LButton variant="secondary" icon={RotateCcw} onClick={onReset}>Lấy lại từ mẫu loại tổ chức</LButton>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
        <table className="w-full min-w-[640px] text-left text-xs">
          <thead className="bg-slate-100/90 dark:bg-[#1e293b]">
            <tr>{['Tên mặc định / Mã', 'Tên Tiếng Việt', 'Tên Tiếng Anh', 'Ràng buộc kích hoạt', 'Hiển thị'].map((h) => <th key={h} className="px-3 py-2.5 font-semibold uppercase tracking-wider text-slate-600 dark:text-slate-100">{h}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-slate-200/80 dark:divide-slate-800">
            {!items.length && <tr><td colSpan={5} className="py-6 text-center italic text-slate-500 dark:text-slate-400">Chưa có dữ liệu</td></tr>}
            {items.map((m, i) => (
              <tr key={m.id}>
                <td className="px-3 py-2"><p className="font-semibold">{m.label || m.id}</p><code className="text-2xs text-slate-500 dark:text-slate-400">{m.path || m.id}</code></td>
                <td className="px-3 py-2"><LInput value={m.label_vi ?? ''} disabled={!custom} onChange={(e) => upd(i, 'label_vi', e.target.value)} className="h-8 text-xs" /></td>
                <td className="px-3 py-2"><LInput value={m.label_en ?? ''} disabled={!custom} onChange={(e) => upd(i, 'label_en', e.target.value)} className="h-8 text-xs" /></td>
                <td className="px-3 py-2 text-2xs text-slate-500 dark:text-slate-400">{m.required_feature || m.required_module || '—'}</td>
                <td className="px-3 py-2"><Toggle checked={m.is_visible !== false} disabled={!custom} onChange={(v) => upd(i, 'is_visible', v)} label={`Hiển thị ${m.label}`} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ModulesTab({ modules, enabled, setEnabled, master, setMaster, licensed }) {
  const count = modules.filter((m) => enabled[m.id]).length;
  const desc = master ? (count ? `Đang bật nhóm AI với ${count} mô-đun AI được chọn bên dưới.` : 'Đã bật công tắc tổng AI — hãy chọn ít nhất 1 mô-đun AI bên dưới để kích hoạt.')
    : (count ? `Đang tạm tắt toàn bộ chức năng AI với tổ chức (${count} mô-đun AI đã chọn bên dưới vẫn được giữ nguyên cấu hình).` : 'Tổ chức đang dùng chế độ VMS thuần (chưa bật AI). Bật công tắc này hoặc chọn bất kỳ mô-đun AI nào bên dưới để kích hoạt.');
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-900/60">
        <Toggle checked={master} onChange={setMaster} label="Kích hoạt nhóm chức năng AI cho tổ chức" />
        <div><p className="text-sm font-bold text-slate-900 dark:text-white">Kích hoạt nhóm chức năng AI cho tổ chức</p><p className="text-xs text-slate-500 dark:text-slate-400">{desc}</p></div>
      </div>
      {!modules.length && <p className="py-6 text-center text-sm italic text-slate-500 dark:text-slate-400">Chưa có dữ liệu</p>}
      <div className="grid gap-2 sm:grid-cols-2">
        {modules.map((m) => {
          const lic = licensed[m.code];
          return (
            <div key={m.id} className={clsx('flex items-start gap-3 rounded-xl border p-3', enabled[m.id] ? 'border-blue-200 bg-blue-50/60 dark:border-blue-900 dark:bg-blue-950/30' : 'border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900')}>
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 text-blue-700 dark:text-blue-400"><Cpu size={15} /></div>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-slate-900 dark:text-white">{m.name}</p>
                <p className="line-clamp-2 text-2xs text-slate-500 dark:text-slate-400">{m.description}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <code className="rounded bg-slate-100 px-1.5 text-2xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{m.code}</code>
                  {lic && <span className="inline-flex items-center gap-0.5 rounded border border-emerald-200 bg-emerald-50 px-1.5 text-2xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"><BadgeCheck size={10} />Đã cấp bản quyền</span>}
                </div>
              </div>
              <Toggle checked={!!enabled[m.id]} onChange={(v) => setEnabled((e) => ({ ...e, [m.id]: v }))} label={m.name} />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function FeaturesTab({ features, enabled, setEnabled }) {
  if (!features.length) return <p className="rounded-2xl border border-dashed border-slate-300 py-10 text-center text-sm italic text-slate-500 dark:text-slate-400 dark:border-slate-700">Chưa có tính năng mở rộng nào được cấu hình cho tổ chức.</p>;
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {features.map((f) => {
        const k = f.feature_key || f.key || f.id;
        return (
          <div key={k} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900">
            <div className="min-w-0"><p className="truncate text-sm font-semibold">{f.name || f.label || k}</p><code className="text-2xs text-slate-500 dark:text-slate-400">{k}</code></div>
            <Toggle checked={enabled[k] ?? f.is_enabled !== false} onChange={(v) => setEnabled((e) => ({ ...e, [k]: v }))} label={f.name || k} />
          </div>
        );
      })}
    </div>
  );
}
