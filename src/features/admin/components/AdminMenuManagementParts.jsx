// Thành phần riêng của màn Quản lý Menu (bám class Tailwind của chunk AdminMenuManagement gốc).
import { useState } from 'react';
import clsx from 'clsx';
import {
  LayoutDashboard, Monitor, PlayCircle, Network, Map, Cpu, AlertTriangle, Brain, Sliders, Camera, Server, HardDrive, Settings,
  Wrench, BarChart3, Store, Users, Car, Mic, Activity, Layers, HelpCircle, FileText, ShieldAlert, TrendingUp, UserCheck,
  ShoppingBag, Flame, Shield, Trash2, Waves, Workflow, Radio, History, Zap, AlertCircle, ScanFace, HardHat, ShieldBan, Swords,
  PocketKnife, Hand, Footprints, PersonStanding, CigaretteOff, LifeBuoy, TrafficCone, Thermometer, Smile, ArrowLeftRight,
  Plus, X, Search, Check,
} from 'lucide-react';

export const MENU_ICONS = {
  LayoutDashboard, Monitor, PlayCircle, Network, Map, Cpu, AlertTriangle, Brain, Sliders, Camera, Server, HardDrive, Settings,
  Wrench, BarChart3, Store, Users, Car, Mic, Activity, Layers, HelpCircle, FileText, ShieldAlert, TrendingUp, UserCheck,
  ShoppingBag, Flame, Shield, Trash2, Waves, Workflow, Radio, History, Zap, AlertCircle, ScanFace, HardHat, ShieldBan, Swords,
  PocketKnife, Hand, Footprints, PersonStanding, CigaretteOff, LifeBuoy, TrafficCone, Thermometer, Smile, ArrowLeftRight,
};

/** Tên mặc định nhúng trong bản gốc (vi / en) cho các trang lõi. */
export const DEFAULT_VI = {
  dashboard: 'Dashboard', monitoring: 'Giám sát trực tiếp', playback: 'Phát lại', 'org-hierarchy': 'Cây tổ chức', 'org-floorplan': 'Sơ đồ mặt bằng',
  map: 'Bản đồ GIS', events: 'Cảnh báo & Sự kiện', sop: 'Quy trình ứng phó SOP', 'access-control': 'Kiểm soát ra vào', counting: 'Đếm người & Lưu lượng',
  traffic: 'Giám sát giao thông', parking: 'Bãi đỗ xe thông minh', 'ip-audio': 'Hệ thống loa IP', retail: 'Phân tích bán lẻ', staff: 'Quản lý nhân viên',
  customer: 'Quản lý khách hàng', 'camera-health': 'Sức khỏe Camera', cameras: 'Quản lý Camera', devices: 'Quản lý camera', 'iot-devices': 'Quản lý thiết bị IoT',
  'iot-history': 'Lịch sử dữ liệu IoT', 'vms-recorders': 'Đầu ghi hình NVR', storage: 'Quản lý lưu trữ Video', 'system-logs': 'Nhật ký hệ thống',
  system: 'Quản trị hệ thống', tools: 'Công cụ chẩn đoán hạ tầng', help: 'Trợ giúp & Hướng dẫn', rules: 'Cấu hình Luật AI', reports: 'Báo cáo & Thống kê',
};
export const DEFAULT_EN = {
  dashboard: 'Dashboard', monitoring: 'Live Monitoring', playback: 'Playback', 'org-hierarchy': 'Organization Hierarchy', 'org-floorplan': 'Floor Plan',
  map: 'GIS Map', events: 'Events & Alerts', sop: 'SOP Response Workflows', 'access-control': 'Access Control', counting: 'People Counting & Footfall',
  traffic: 'Traffic Monitoring', parking: 'Smart Parking', 'ip-audio': 'IP Audio System', retail: 'Retail Analytics', staff: 'Staff & Attendance Management',
  customer: 'Customer & Behavior Analytics', 'camera-health': 'Camera Health', cameras: 'Camera Management', devices: 'Camera & VMS Devices',
  'iot-devices': 'IoT Sensor Devices', 'iot-history': 'IoT Data History', 'vms-recorders': 'NVR Recorders', storage: 'Video Storage Management',
  'system-logs': 'System Logs', system: 'System Administration', tools: 'Diagnostic Tools', help: 'Help & Documentation', rules: 'AI Rules Configuration', reports: 'Reports & Analytics',
};

/** Bản dịch labelKey (lấy từ tệp ngôn ngữ vi của bản gốc). */
export const LABEL_KEYS = {
  'sidebar.dashboard': 'Dashboard', 'sidebar.liveMonitoring': 'Giám Sát Trực Tiếp', 'sidebar.playback': 'Phát lại', 'kcn.adminMenu.kcnHierarchy': 'Cây tổ chức',
  'kcn.floorplan.navLabel': 'Sơ đồ mặt bằng', 'sidebar.sop': 'Quy trình ứng phó SOP', 'sidebar.reports': 'Báo cáo & Thống kê', 'sidebar.eventsAlerts': 'Quản lý sự kiện',
  'modules.FACE.label': 'Nhận diện khuôn mặt', 'modules.PLATE.label': 'Hệ thống giám sát phương tiện', 'modules.ZONE.label': 'Giám sát vùng cấm',
  'modules.FIRE.label': 'Cảnh báo cháy khói', 'modules.PPE.label': 'Giám sát PPE', 'modules.FOOTFALL.label': 'Đếm lưu lượng',
  'modules.SPEECH_TO_TEXT.label': 'Chuyển đổi giọng nói (Speech-to-Text)', 'modules.CROWD_DETECTION.label': 'Phát hiện đám đông',
  'modules.INTRUSION_DETECTION.label': 'Phát hiện xâm nhập', 'modules.FALL_DETECTION.label': 'Phát hiện té ngã', 'modules.FIGHT_DETECTION.label': 'Phát hiện đánh nhau',
  'modules.SMOKING_DETECTION.label': 'Phát hiện hút thuốc', 'modules.WEAPON_DETECTION.label': 'Phát hiện cầm hung khí',
  'modules.DANGER_ZONE_HAND_INTRUSION.label': 'Phát hiện đưa tay vào vùng nguy hiểm', 'modules.SIDEWALK_ENCROACHMENT.label': 'Lấn chiếm vỉa hè',
  'modules.LITTERING_DETECTION.label': 'Phát hiện vứt rác', 'modules.WATER_LEVEL_DETECTION.label': 'Giám sát mực nước', 'modules.SUICIDE_ATTEMPT.label': 'Phát hiện hành vi tự tử',
  'sidebar.deviceManagement': 'Quản lý camera', 'sidebar.iotDevices': 'Quản lý thiết bị IoT', 'sidebar.iotHistory': 'Lịch sử thiết bị IoT',
  'sidebar.storageManagement': 'Quản Lý Lưu Trữ', 'sidebar.systemLogs': 'Nhật ký hệ thống', 'sidebar.systemManagement': 'Quản Trị Hệ Thống',
  'sidebar.tools': 'Công Cụ', 'sidebar.help': 'Trợ giúp',
};

/** Chuẩn hóa một mục menu như hàm H() của bản gốc. */
export function normalizeItem(a) {
  const id = String(a?.id || '').trim();
  const vi = a?.label_vi || a?.label || DEFAULT_VI[id] || id;
  let en = a?.label_en || DEFAULT_EN[id] || '';
  if (DEFAULT_EN[id] && (!en || en === vi || /[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(en))) en = DEFAULT_EN[id];
  return { ...a, label: vi, label_vi: vi, label_en: en };
}

const btnBase = 'inline-flex items-center justify-center border font-semibold transition-all duration-150 select-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50 shrink-0';
const btnVariant = {
  primary: 'bg-blue-600 hover:bg-blue-700 active:bg-blue-800 text-white border-transparent shadow-sm focus-visible:ring-blue-500',
  secondary: 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-700 shadow-sm focus-visible:ring-slate-400',
  outline: 'bg-transparent border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 focus-visible:ring-slate-400',
};
const btnSize = { sm: 'h-8 px-2.5 text-xs gap-1.5 rounded-lg', md: 'h-9 px-3.5 text-sm gap-2 rounded-lg' };
export const MBtn = ({ variant = 'primary', size = 'md', className, ...rest }) => (
  <button type="button" className={clsx(btnBase, btnVariant[variant], btnSize[size], className)} {...rest} />
);

const inputCls = 'w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500';
const labelCls = 'block text-xs font-bold text-slate-600 dark:text-slate-300 uppercase tracking-wider mb-1.5';
const tabCls = (on) => clsx('py-3 px-4 font-semibold text-sm border-b-2 transition-colors',
  on ? 'border-blue-600 text-blue-700 dark:text-blue-400 dark:border-blue-400' : 'border-transparent text-slate-500 hover:text-slate-900 dark:text-slate-400');
const EMPTY = { id: '', label_vi: '', label_en: '', path: '', icon: 'LayoutDashboard', required_module: '' };

/** Hộp thoại "Thêm Mục Vào Menu": kho trang hệ thống hoặc tự tạo. */
export function AddMenuItemModal({ open, onClose, items, catalog, onAdd, onError }) {
  const [tab, setTab] = useState('catalog');
  const [q, setQ] = useState('');
  const [d, setD] = useState(EMPTY);
  if (!open) return null;

  const ids = new Set(items.map((s) => String(s.id || '').toLowerCase()));
  const paths = new Set(items.map((s) => String(s.path || '').toLowerCase()));
  const kw = q.trim().toLowerCase();
  const avail = catalog.filter((s) => {
    if (ids.has(String(s.id || '').toLowerCase()) || paths.has(String(s.path || '').toLowerCase())) return false;
    if (!kw) return true;
    const vi = s.label_vi || s.label || DEFAULT_VI[s.id] || '';
    const en = s.label_en || DEFAULT_EN[s.id] || '';
    return [vi, en, s.id, s.path].some((v) => String(v || '').toLowerCase().includes(kw));
  });

  const submitCustom = (e) => {
    e.preventDefault();
    const vi = d.label_vi.trim(); const path = d.path.trim();
    if (!vi || !path) return onError('Vui lòng nhập tên hiển thị và đường dẫn URL');
    if (vi.length > 100 || d.label_en.trim().length > 100) return onError('Tên hiển thị menu không được vượt quá 100 ký tự');
    if (path.length > 255) return onError('Đường dẫn URL không được vượt quá 255 ký tự');
    if (d.id.trim().length > 64) return onError('Mã định danh menu không được vượt quá 64 ký tự');
    onAdd({ id: d.id.trim() || `custom-${Date.now()}`, label: vi, label_vi: vi, label_en: d.label_en.trim(), path, icon: d.icon, required_module: d.required_module.trim() || null, required_feature: null });
    setD(EMPTY);
  };

  return (
    <div onClick={(e) => e.target === e.currentTarget && onClose()} className="fixed inset-0 z-[210] flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div role="dialog" aria-modal="true" className="flex max-h-[85vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-100 p-5 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700 dark:bg-blue-950/50 dark:text-blue-400"><Plus size={20} /></div>
            <div>
              <h3 className="text-lg font-bold text-slate-900 dark:text-white">Thêm Mục Vào Menu</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">Chọn trang có sẵn trong hệ thống hoặc tạo liên kết tùy biến</p>
            </div>
          </div>
          <button type="button" aria-label="Đóng" onClick={onClose} className="rounded-xl p-2 text-slate-500 dark:text-slate-400 hover:bg-slate-100 hover:text-slate-900 dark:hover:bg-slate-800 dark:hover:text-slate-100"><X size={20} /></button>
        </div>
        <div className="flex border-b border-slate-100 bg-slate-50/50 px-5 dark:border-slate-800 dark:bg-slate-800/40">
          <button type="button" onClick={() => setTab('catalog')} className={tabCls(tab === 'catalog')}>Kho Trang Hệ Thống</button>
          <button type="button" onClick={() => setTab('custom')} className={tabCls(tab === 'custom')}>Tự Tạo Trang Mới</button>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {tab === 'catalog' ? (
            <div className="space-y-4">
              <div className="relative">
                <Search size={18} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
                <input type="text" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm kiếm theo tên trang hoặc đường dẫn..." className={clsx(inputCls, 'pl-10 pr-4')} />
              </div>
              {avail.length === 0 ? (
                <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
                  {kw ? 'Không tìm thấy trang nào phù hợp' : 'Tất cả các trang trong kho hệ thống đã có trong menu'}
                </div>
              ) : (
                <div className="space-y-2">
                  {avail.map((s) => {
                    const Icon = MENU_ICONS[s.icon] || LayoutDashboard;
                    const vi = s.label_vi || s.label || DEFAULT_VI[s.id] || s.id;
                    const en = s.label_en || DEFAULT_EN[s.id] || '';
                    return (
                      <div key={s.id} className="flex items-center justify-between rounded-xl border border-slate-100 bg-white p-3 transition-colors hover:border-blue-200 dark:border-slate-800 dark:bg-slate-800/50 dark:hover:border-blue-800/60">
                        <div className="flex items-center gap-3">
                          <div className="rounded-lg bg-slate-100 p-2 text-blue-700 dark:bg-slate-800 dark:text-blue-400"><Icon size={18} /></div>
                          <div>
                            <div className="text-sm font-semibold text-slate-900 dark:text-white">{vi}{en && <span className="ml-2 text-xs font-normal text-slate-500 dark:text-slate-400">({en})</span>}</div>
                            <div className="font-mono text-xs text-slate-500 dark:text-slate-400">{s.path}</div>
                          </div>
                        </div>
                        <MBtn size="sm" variant="secondary" onClick={() => onAdd({ ...s, label: vi, label_vi: vi, label_en: en })}><Plus size={14} /><span>Thêm vào</span></MBtn>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            <form onSubmit={submitCustom} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div><label className={labelCls}>Tên Tiếng Việt *</label><input type="text" required value={d.label_vi} onChange={(e) => setD({ ...d, label_vi: e.target.value })} placeholder="Nhập tên menu (Tiếng Việt)..." className={inputCls} /></div>
                <div><label className={labelCls}>Tên Tiếng Anh</label><input type="text" value={d.label_en} onChange={(e) => setD({ ...d, label_en: e.target.value })} placeholder="Nhập tên menu (Tiếng Anh)..." className={inputCls} /></div>
              </div>
              <div><label className={labelCls}>Đường dẫn URL (Path) *</label><input type="text" required value={d.path} onChange={(e) => setD({ ...d, path: e.target.value })} placeholder="Nhập đường dẫn trang..." className={inputCls} /></div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className={labelCls}>Icon hiển thị</label>
                  <select value={d.icon} onChange={(e) => setD({ ...d, icon: e.target.value })} className={inputCls}>
                    {Object.keys(MENU_ICONS).map((k) => <option key={k} value={k}>{k}</option>)}
                  </select>
                </div>
                <div><label className={labelCls}>Mã nhận diện (ID)</label><input type="text" value={d.id} onChange={(e) => setD({ ...d, id: e.target.value })} placeholder="Tự sinh nếu để trống" className={inputCls} /></div>
              </div>
              <div><label className={labelCls}>Ràng buộc AI Module (Tùy chọn)</label><input type="text" value={d.required_module} onChange={(e) => setD({ ...d, required_module: e.target.value })} placeholder="Nhập mã module liên kết..." className={inputCls} /></div>
              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4 dark:border-slate-800">
                <MBtn variant="outline" onClick={onClose}>Hủy</MBtn>
                <MBtn type="submit" variant="primary"><Check size={16} /><span>Thêm vào menu</span></MBtn>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
