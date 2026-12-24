import { useMemo } from 'react';
import {
  LayoutDashboard, Monitor, PlayCircle, Network, ScanFace, Car, ShieldBan, PersonStanding, Hand, CigaretteOff, Swords,
  PocketKnife, LifeBuoy, Users, Footprints, Trash2, Flame, TrafficCone, Mic, Waves, HardHat, ArrowLeftRight, Camera, Radio,
  History, HardDrive, FileText, Wrench, Settings, HelpCircle, Bot, Map, AlertTriangle, Brain, BarChart3, MapPin, Server, Store,
  UserCheck, ShoppingBag, Cpu, Building2, CheckSquare, ClipboardCheck, Factory, MapPinned, Workflow, TrendingUp, ShieldAlert,
  Shield, Zap, AlertCircle, Layers, Activity, Sliders, Thermometer, Smile,
} from 'lucide-react';
import { useApi, listOf, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { prefixSectorPath } from '@/features/dashboard/sectorChoice';

/** Thứ tự + nhãn dự phòng + biểu tượng các dịch vụ AI (bản gốc: constants `ae` + modules.<CODE>.label). */
export const AI_MENU = [
  ['FACE', 'Nhận diện khuôn mặt', ScanFace],
  ['PLATE', 'Hệ thống giám sát phương tiện', Car],
  ['ZONE', 'Giám sát vùng cấm', ShieldBan],
  ['FALL_DETECTION', 'Phát hiện té ngã', PersonStanding],
  ['DANGER_ZONE_HAND_INTRUSION', 'Phát hiện đưa tay vào vùng nguy hiểm', Hand],
  ['SMOKING_DETECTION', 'Phát hiện hút thuốc', CigaretteOff],
  ['FIGHT_DETECTION', 'Phát hiện đánh nhau', Swords],
  ['SUICIDE_ATTEMPT', 'Phát hiện hành vi tự tử', LifeBuoy],
  ['WEAPON_DETECTION', 'Phát hiện cầm hung khí', PocketKnife],
  ['CROWD_DETECTION', 'Phát hiện đám đông', Users],
  ['INTRUSION_DETECTION', 'Phát hiện xâm nhập', Footprints],
  ['LITTERING_DETECTION', 'Phát hiện vứt rác', Trash2],
  ['FIRE', 'Cảnh báo cháy khói', Flame],
  ['SIDEWALK_ENCROACHMENT', 'Lấn chiếm vỉa hè', TrafficCone],
  ['SPEECH_TO_TEXT', 'Chuyển đổi giọng nói (Speech-to-Text)', Mic],
  ['WATER_LEVEL_DETECTION', 'Giám sát mực nước', Waves],
  ['PPE', 'Giám sát PPE', HardHat],
  ['FOOTFALL', 'Đếm lưu lượng', ArrowLeftRight],
];

/** Tương thích ngược cho code đang dùng AI_ICONS / AI_ROUTED */
export const AI_ICONS = Object.fromEntries(AI_MENU.map(([c, , i]) => [c, i]));
export const AI_LABELS = Object.fromEntries(AI_MENU.map(([c, l]) => [c, l]));
export const AI_ROUTED = AI_MENU.map(([c]) => c);
export const AI_FALLBACK_ICON = Bot;

/** Mã rút gọn trên đường dẫn /ai-modules/:code → mã dịch vụ (bản gốc: AIModuleDetail, hàm chuẩn hóa mã). */
export const AI_CODE_ALIASES = { CROWD: 'CROWD_DETECTION', FIGHT: 'FIGHT_DETECTION', FALL: 'FALL_DETECTION', SMOKING: 'SMOKING_DETECTION', WEAPON: 'WEAPON_DETECTION', LITTERING: 'LITTERING_DETECTION', SIDEWALK: 'SIDEWALK_ENCROACHMENT', WATER_LEVEL: 'WATER_LEVEL_DETECTION', MUC_NUOC: 'WATER_LEVEL_DETECTION', FLOOD: 'WATER_LEVEL_DETECTION' };
export const normalizeAiCode = (c) => { const k = String(c || '').trim().toUpperCase().replace(/-/g, '_'); return AI_CODE_ALIASES[k] || k; };

/* ------------------------------------------------------------------------------------------------
 * Menu trái dựng từ cấu hình tổ chức (GET /organization-business/me → sidebar_items), chép logic
 * Sidebar-*.js bản gốc (rút gọn phần phân quyền: vai trò Demo = ORG_ADMIN có đủ quyền):
 *   1. chuẩn hóa sidebar_items như Ln() (bỏ footfall/heatmap…, gom nhóm, thay mục báo cáo bằng
 *      mục "retail-report" mặc định của loại tổ chức, khử trùng theo path)
 *   2. lọc is_visible / tính năng bị tắt / module AI chưa bật; system & help xuống chân menu
 *   3. bổ sung mục mặc định (Be) và dịch vụ AI động từ /ai-modules chưa có trong menu
 *   4. sắp xếp theo order_index, thiếu thì theo hạng mặc định (ga), rồi chia nhóm (je)
 * ---------------------------------------------------------------------------------------------- */

/** Bảng tên biểu tượng → component (bản gốc: `ss`) */
const ICONS = {
  LayoutDashboard, Monitor, PlayCircle, Map, AlertTriangle, Brain, Camera, HardDrive, BarChart3, MapPin, Settings, Wrench, Server,
  Radio, FileText, Store, UserCheck, ShoppingBag, HelpCircle, Car, Mic, Cpu, Trash2, Waves, Building2, CheckSquare, ClipboardCheck,
  History, Factory, MapPinned, Network, Workflow, TrendingUp, ShieldAlert, Flame, Shield, Zap, Users, AlertCircle, Layers, Activity,
  Sliders, ScanFace, HardHat, ShieldBan, Swords, PocketKnife, Hand, Footprints, PersonStanding, CigaretteOff, LifeBuoy, TrafficCone,
  Thermometer, Smile, ArrowLeftRight,
  hierarchy: Network, 'org-hierarchy': Network, 'org-sites': Factory, 'org-zones': MapPinned, 'org-devices': Cpu,
  'iot-devices': Radio, 'iot-history': History, 'org-sop': Workflow, sop: Workflow, 'system-logs': FileText, system_logs: FileText,
  water_level: Waves, 'water-level': Waves, water_level_detection: Waves, 'water-level-detection': Waves,
};
/** Tên biểu tượng chung chung: nhường cho biểu tượng riêng của module AI (bản gốc: `Aa`) */
const GENERIC_ICONS = new Set(['', 'BarChart3', 'Brain', 'LayoutDashboard', 'AlertTriangle', 'AlertCircle', 'Shield', 'UserCheck', 'Users', 'Activity']);
/** Mục bị Ln() loại khỏi sidebar_items (bản gốc: `wc`) */
const DROPPED_IDS = new Set(['footfall', 'pos_conversion', 'vip_member', 'retail_footfall', 'retail_pos_conversion', 'retail_forecast', 'retail_vip_member', 'traffic_stats', 'heatmap', 'zone_occupancy', 'dwell_time', 'retail_traffic_stats', 'retail_heatmap', 'retail_zone_occupancy', 'retail_dwell_time']);
const DROPPED_PATHS = ['/ai-modules/heatmap', '/ai-modules/traffic_stats', '/ai-modules/zone_occupancy', '/ai-modules/dwell_time', '/ai-modules/footfall', '/ai-modules/pos_conversion', '/ai-modules/forecast', '/ai-modules/vip_member'];
const CONFIG_IDS = ['devices', 'edge-nodes', 'iot-devices', 'iot-history', 'storage', 'areas', 'system', 'tools', 'system-logs', 'system_logs'];
/** Module AI không hiện thành mục riêng (bản gốc: tập `d`/`h` trong Sidebar) */
const AI_HIDDEN = new Set(['CUSTOMER', 'RETAIL_CUSTOMER', 'STAFF', 'RETAIL_STAFF', 'STORE_STATUS', 'RETAIL_OPERATIONS', 'HEATMAP', 'RETAIL_HEATMAP', 'TRAFFIC_STATS', 'RETAIL_TRAFFIC_STATS', 'ZONE_OCCUPANCY', 'RETAIL_ZONE_OCCUPANCY', 'DWELL_TIME', 'RETAIL_DWELL_TIME', 'RETAIL_FOOTFALL']);

/** Mục mặc định luôn có (bản gốc: `Be`), nhãn theo locales-vi sidebar.* */
const DEFAULT_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/dashboard' },
  { id: 'monitoring', label: 'Giám Sát Trực Tiếp', icon: Monitor, path: '/monitoring' },
  { id: 'playback', label: 'Phát lại', icon: PlayCircle, path: '/playback' },
  { id: 'org-hierarchy', label: 'Cây tổ chức', icon: Network, path: '/org/hierarchy' },
  { id: 'events', label: 'Quản lý sự kiện', icon: AlertTriangle, path: '/events' },
  { id: 'devices', label: 'Quản lý camera', icon: Camera, path: '/devices' },
  { id: 'iot-devices', label: 'Quản lý thiết bị IoT', icon: Radio, path: '/iot-devices' },
  { id: 'iot-history', label: 'Lịch sử thiết bị IoT', icon: History, path: '/iot-history' },
  { id: 'storage', label: 'Quản Lý Lưu Trữ', icon: HardDrive, path: '/storage' },
  { id: 'system-logs', label: 'Nhật ký hệ thống', icon: FileText, path: '/system-logs' },
  { id: 'tools', label: 'Công Cụ', icon: Wrench, path: '/tools' },
];
/** Nhãn dự phòng theo id/path (bản gốc: nhánh cuối của Ta()) */
const FALLBACK_LABELS = {
  dashboard: 'Dashboard', monitoring: 'Giám Sát Trực Tiếp', playback: 'Phát lại', events: 'Quản lý sự kiện', devices: 'Quản lý camera',
  'edge-nodes': 'Quản Lý thiết bị biên', 'iot-devices': 'Quản lý thiết bị IoT', 'iot-history': 'Lịch sử thiết bị IoT',
  storage: 'Quản Lý Lưu Trữ', tools: 'Công Cụ', reports: 'Báo cáo', report: 'Báo cáo', 'retail-report': 'Báo cáo',
  system: 'Quản Trị Hệ Thống', help: 'Trợ giúp', 'org-hierarchy': 'Cây tổ chức', 'org-floorplan': 'Sơ đồ mặt bằng',
  'system-logs': 'Nhật ký hệ thống', sop: 'Xử lý cảnh báo', 'org-sop': 'Xử lý cảnh báo',
};
const GROUPS = [
  { id: 'operations', label: 'Vận hành' },
  { id: 'ai-services', label: 'Dịch Vụ' },
  { id: 'configuration', label: 'Cấu hình & Thiết bị' },
];

const low = (v) => String(v ?? '').toLowerCase();
const pathOf = (it) => low(it?.path || it?.rawPath);
const basePath = (p) => String(p || '').split('?')[0];

/** Mã module AI của một mục menu (bản gốc: ie()) */
function moduleCode(it) {
  if (it?.rawModule?.code) return String(it.rawModule.code).toUpperCase();
  if (it?.required_module) return String(it.required_module).toUpperCase().replace(/-/g, '_');
  const m = pathOf(it).match(/\/ai-modules\/([a-z0-9_-]+)/i);
  if (m) return normalizeAiCode(m[1]);
  const id = low(it?.id);
  return id.startsWith('ai-module-') ? id.replace('ai-module-', '').toUpperCase().replace(/-/g, '_') : null;
}

/** Nhãn hiển thị (bản gốc: Ta(), ngôn ngữ vi) */
function labelOf(it) {
  const id = low(it.id);
  const usable = (s) => !!(s && typeof s === 'string' && s.trim() && s.trim() !== it.id && !/^(sidebar|modules|kcn|retail)\./.test(s));
  const vi = String(it.label_vi ?? it.label ?? '').trim();
  if (usable(vi)) return vi;
  const code = moduleCode(it);
  if (code && AI_LABELS[code]) return AI_LABELS[code];
  if (it.rawModule?.name) return it.rawModule.name;
  return FALLBACK_LABELS[id] ?? FALLBACK_LABELS[basePath(pathOf(it)).replace(/^\//, '')] ?? (vi || it.id);
}

/** Biểu tượng (bản gốc: wa()) */
function iconOf(it) {
  const id = low(it.id);
  if (id === 'edge-nodes' || id === 'edge_nodes') return Cpu;
  if (id === 'iot-devices' || id === 'iot_devices') return Radio;
  if (id === 'iot-history' || id === 'iot_history') return History;
  if (id === 'applications') return Server;
  if (typeof it.icon === 'function' || (it.icon && typeof it.icon === 'object')) return it.icon;
  const name = typeof it.icon === 'string' ? it.icon.trim() : '';
  const code = moduleCode(it);
  if (code && AI_ICONS[code] && (!name || !ICONS[name] || GENERIC_ICONS.has(name))) return AI_ICONS[code];
  return ICONS[name] || BarChart3;
}

/** Hạng sắp xếp mặc định khi thiếu order_index (bản gốc: ga()) */
function rankOf(it) {
  const p = basePath(pathOf(it)); const id = low(it.id);
  if (id === 'dashboard' || p === '/dashboard' || p === '/') return 10;
  if (id === 'monitoring' || p === '/monitoring') return 11;
  if (id === 'playback' || p === '/playback') return 12;
  if (id === 'org-hierarchy' || id === 'hierarchy' || p === '/org/hierarchy') return 13;
  if (id === 'org-floorplan' || id === 'floorplan' || p === '/org/floorplan') return 16;
  if (id === 'report' || id === 'reports' || id === 'retail-report' || p === '/report') return 18;
  if (id === 'events' || p === '/events') return 20;
  if (p.startsWith('/ai-modules') || id.startsWith('ai-') || id.startsWith('ai_')) return 30;
  return { devices: 41, 'edge-nodes': 42, 'iot-devices': 43, 'iot-history': 44, storage: 45, 'system-logs': 46, tools: 47, system: 48 }[id]
    ?? { '/devices': 41, '/iot-devices': 43, '/iot-history': 44, '/storage': 45, '/system-logs': 46, '/tools': 47, '/system': 48 }[p] ?? 35;
}

/** Nhóm (bản gốc: je()) */
function groupOf(it) {
  const id = low(it.id); const p = pathOf(it); const g = low(it.group);
  if (g === 'ai-services' || p.includes('/ai-modules/') || id.startsWith('ai-') || it.isDynamicAI) return 'ai-services';
  if (g === 'configuration' || p.startsWith('/admin/') || CONFIG_IDS.includes(id) || id === 'applications' || p.startsWith('/system')) return 'configuration';
  return 'operations';
}

/** Chuẩn hóa sidebar_items (bản gốc: Ln() trong index-*.js, loại tổ chức "general") */
function normalizeItems(raw) {
  let items = (Array.isArray(raw) ? raw : [])
    .filter((v) => v && v.id !== 'general' && v.id !== 'live')
    .filter((v) => {
      const id = low(v.id); const p = pathOf(v);
      return !(id === 'map' || id === 'national_map' || p.startsWith('/map') || DROPPED_IDS.has(id) || DROPPED_PATHS.includes(p) || /tab=(traffic_stats|heatmap|zone_occupancy|dwell_time|footfall|pos_conversion|vip_member)/.test(p));
    })
    .map((v) => {
      let { id, path, group } = v;
      if (['kcn-hierarchy', 'hierarchy'].includes(id) || ['/kcn/hierarchy', '/org/hierarchy'].includes(path)) { id = 'org-hierarchy'; path = '/org/hierarchy'; group = 'operations'; }
      else if (id === 'events' || path === '/events') group = 'event-center';
      else if (CONFIG_IDS.includes(id)) group = 'configuration';
      return { ...v, id, path, group };
    });
  if (!items.some((v) => v.id === 'org-hierarchy' || basePath(v.path) === '/org/hierarchy')) items.push({ id: 'org-hierarchy', icon: 'Network', path: '/org/hierarchy', group: 'operations' });
  if (!items.some((v) => v.id === 'system-logs' || basePath(v.path) === '/system-logs')) items.push({ id: 'system-logs', icon: 'FileText', path: '/system-logs', group: 'configuration' });
  // Trang mặc định của loại tổ chức (Fe): mục báo cáo cấu hình bị thay bằng "retail-report"
  items = items.filter((v) => v.id !== 'report' && v.id !== 'retail-report' && v.id !== 'reports' && basePath(v.path) !== '/report');
  items.push({ id: 'retail-report', icon: 'retail-report', path: '/report' });
  const seen = new Set();
  return items.filter((v) => { const k = basePath(pathOf(v)) || low(v.id); if (!k || seen.has(k)) return false; seen.add(k); return true; });
}

/**
 * @returns {{ groups: {id,label,items}[], footer: item[] }} item = { id, label, icon, path }
 */
export function buildOrgMenu({ sidebarItems, hiddenDefaultMenus = [], disabledFeatures = [], aiModules = null }) {
  const disabled = new Set(disabledFeatures.map(low));
  const feature = (k) => !k || !disabled.has(low(k));
  const hidden = new Set(hiddenDefaultMenus.map(low));
  const helpHidden = hidden.has('help') || hidden.has('/help');
  const mods = Array.isArray(aiModules) ? aiModules : null;
  const enabledCodes = mods && new Set(mods.filter((m) => m?.company_is_enabled !== false && m?.is_active !== false).map((m) => String(m.code).toUpperCase()));
  const aiOk = (code) => !code || !enabledCodes || enabledCodes.has(code);

  const all = normalizeItems(sidebarItems);
  const sysItem = all.find((v) => low(v.id) === 'system' || pathOf(v) === '/system');
  const helpItem = all.find((v) => low(v.id) === 'help' || pathOf(v) === '/help');
  const main = all.filter((v) => !['system', 'help'].includes(low(v.id)) && !['/system', '/help'].includes(pathOf(v)) && !/^\/traffic/.test(pathOf(v)));

  const seen = new Set();
  const out = [];
  const push = (it) => { const k = basePath(pathOf(it)) || low(it.id); if (k && !seen.has(k)) { seen.add(k); out.push(it); } };

  main
    .filter((v) => v.is_visible !== false && !v.footer)
    .filter((v) => {
      const id = low(v.id); const p = pathOf(v);
      if (['ai-modules', 'ai_modules', 'applications', 'areas', 'org-sites', 'kcn-sites', 'sites', 'org-zones', 'kcn-zones', 'zones', 'edge-nodes', 'edge_nodes'].includes(id)) return false;
      if (p === '/ai-modules' || p === '/ai-modules/' || p.startsWith('/areas') || p === '/edge-nodes') return false;
      if (id === 'org-hierarchy') return feature('org-hierarchy');
      if (id === 'retail-report') return feature('retail-report');
      if (v.required_feature && !feature(v.required_feature)) return false;
      return aiOk(moduleCode(v)) && (!moduleCode(v) || feature('ai-modules'));
    })
    .forEach(push);
  DEFAULT_ITEMS.filter((d) => feature(d.id)).forEach(push);
  if (mods && feature('ai-modules')) {
    mods
      .filter((m) => String(m?.module_type || 'AI').toUpperCase() !== 'CATEGORY' && m?.company_is_enabled !== false && m?.is_active !== false)
      .filter((m) => { const c = String(m.code || '').toUpperCase(); return !AI_HIDDEN.has(c) && !c.startsWith('RETAIL_') && AI_ICONS[c]; })
      .forEach((m) => {
        const c = String(m.code).toUpperCase();
        push({ id: `ai-module-${m.code}`, label: AI_LABELS[c] || m.name, icon: AI_ICONS[c], path: `/ai-modules/${String(m.code).toLowerCase()}`, isDynamicAI: true, rawModule: m, group: 'ai-services' });
      });
  }

  const sorted = [...out].sort((a, b) => {
    const x = a.order_index; const y = b.order_index;
    if (x != null && y != null && x !== y) return Number(x) - Number(y);
    return rankOf(a) - rankOf(b);
  });
  const groups = GROUPS.map((g) => ({ ...g, items: [] }));
  for (const it of sorted) {
    groups.find((g) => g.id === groupOf(it)).items.push({ id: it.id, label: labelOf(it), icon: iconOf(it), path: basePath(it.path) });
  }

  const footer = [];
  if (sysItem?.is_visible !== false) footer.push({ id: 'system', label: sysItem ? labelOf({ ...sysItem, id: 'system' }) : 'Quản Trị Hệ Thống', icon: Settings, path: '/system' });
  if (feature('help') && !helpHidden && helpItem?.is_visible !== false) footer.push({ id: 'help', label: helpItem ? labelOf({ ...helpItem, id: 'help' }) : 'Trợ giúp', icon: HelpCircle, path: '/help' });
  return { groups: groups.filter((g) => g.items.length), footer };
}

/** Cấu hình tổ chức đang đăng nhập: /organization-business/me + /organization-features/me (như OrganizationBusinessProvider) */
export function useOrgBusiness() {
  const { organizationId } = useAuth() ?? {};
  const params = organizationId ? { organization_id: organizationId } : undefined;
  const biz = useApi('/organization-business/me', params, { staleTime: 5 * 60e3 });
  const feat = useApi('/organization-features/me', params, { staleTime: 5 * 60e3 });
  const b = unwrap(biz.data) ?? {};
  const f = unwrap(feat.data) ?? {};
  const layout = b.layout_config ?? {};
  return {
    loading: biz.isLoading,
    businessType: b.business_type || 'general',
    sidebarItems: b.sidebar_items ?? [],
    hiddenDefaultMenus: b.hidden_default_menus ?? [],
    layoutConfig: layout,
    disabledFeatures: f.disabled_features ?? [],
    menuLayoutMode: layout.menu_layout_mode === 'left_docked' || layout.menu_layout_mode === 'left_drawer' ? layout.menu_layout_mode : 'left_drawer',
    themeKey: layout.theme_key || null,
  };
}

/** Menu trái của vai trò tổ chức, dựng từ cấu hình tổ chức */
export function useOrgMenu(biz) {
  const { organizationId } = useAuth() ?? {};
  const ai = useApi('/ai-modules', { include_categories: true, limit: 500, organization_id: organizationId ?? 112 }, { staleTime: 5 * 60e3 });
  const aiList = ai.data ? listOf(ai.data) : null;
  return useMemo(() => buildOrgMenu({
    sidebarItems: biz.sidebarItems, hiddenDefaultMenus: biz.hiddenDefaultMenus, disabledFeatures: biz.disabledFeatures, aiModules: aiList,
  }), [biz.sidebarItems, biz.hiddenDefaultMenus, biz.disabledFeatures, aiList]);
}

/**
 * Thu gọn menu theo lĩnh vực demo đang xem (sector.menu): nhóm Dịch Vụ chỉ giữ module AI có mã
 * trong `ai`, bỏ các đường dẫn trong `hide`. Lĩnh vực không khai báo menu thì giữ nguyên.
 */
export function menuForSector(menu, sector) {
  if (!sector) return menu;
  const cfg = sector.menu;
  const ai = cfg?.ai && new Set(cfg.ai);
  const hide = new Set(cfg?.hide ?? []);
  const keep = (it) => {
    if (hide.has(it.path)) return false;
    const m = it.path.match(/^\/ai-modules\/([^/?]+)/);
    return !m || !ai || ai.has(normalizeAiCode(m[1]));
  };
  const mapItem = (it) => ({ ...it, path: prefixSectorPath(sector.id, it.path) });
  return {
    groups: menu.groups
      .map((g) => ({ ...g, items: g.items.filter(keep).map(mapItem) }))
      .filter((g) => g.items.length),
    footer: menu.footer.filter(keep).map(mapItem),
  };
}
