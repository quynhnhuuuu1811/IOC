// Quản Lý Menu Doanh Nghiệp — /admin/menus (chunk gốc: AdminMenuManagement)
import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { useQueryClient } from '@tanstack/react-query';
import { ArrowDown, ArrowUp, Brain, Building2, ChevronDown, LayoutDashboard, Plus, RotateCcw, Save, Sliders, Trash2 } from 'lucide-react';
import { api, listOf, useApi } from '@/lib/api';
import { objOf, useFlash } from './components/AdminKit';
import { AddMenuItemModal, DEFAULT_EN, DEFAULT_VI, LABEL_KEYS, MBtn, MENU_ICONS, normalizeItem } from './components/AdminMenuManagementParts';

const isEdge = (l) => {
  const id = String(l?.id || '').trim().toLowerCase();
  return id === 'edge-nodes' || id === 'edge_nodes' || String(l?.path || '').trim().toLowerCase() === '/edge-nodes';
};
const sortItems = (arr) => arr.filter((l) => !isEdge(l)).sort((a, b) => (Number(a.order_index) || 0) - (Number(b.order_index) || 0)).map(normalizeItem);
const reindex = (arr) => arr.map((o, i) => ({ ...o, order_index: i + 1 }));
const cellInput = 'w-full px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-medium text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500';
const arrowBtn = 'p-1 rounded hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-30 disabled:hover:bg-transparent text-slate-600 dark:text-slate-300';

export default function AdminMenuManagement() {
  const qc = useQueryClient();
  const [flash, flashNode] = useFlash();
  const orgsQ = useApi('/user-management/organizations', { page: 1, page_size: 100 });
  const orgs = useMemo(() => listOf(orgsQ.data).map((i) => ({ id: String(i.organization_id || i.id), name: i.name || `Tổ chức #${i.id}`, code: i.code || '' })), [orgsQ.data]);
  const [org, setOrg] = useState('');
  useEffect(() => { if (!org && orgs.length) setOrg(orgs[0].id); }, [orgs, org]);

  const bizPath = org ? `/organization-business/${org}` : null;
  const bizQ = useApi(bizPath, undefined, { refetchOnWindowFocus: false });
  const biz = objOf(bizQ.data);
  const catalogQ = useApi('/organization-business/catalog-pages');

  const [items, setItems] = useState([]);
  const [isCustom, setIsCustom] = useState(false);
  const [saving, setSaving] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    if (!bizQ.data) return;
    const custom = Array.isArray(biz.sidebar_config?.custom_menu) && biz.sidebar_config.custom_menu.length > 0;
    const src = custom ? biz.sidebar_config.custom_menu : biz.menu_items?.length ? biz.menu_items : biz.sidebar_items ?? [];
    setItems(sortItems([...src]));
    setIsCustom(custom);
  }, [bizQ.data]); // eslint-disable-line react-hooks/exhaustive-deps

  // Kho trang: lấy từ API; nếu rỗng thì dùng các trang mặc định có trong cấu hình nghiệp vụ của tổ chức.
  const catalog = useMemo(() => {
    const pages = objOf(catalogQ.data).pages;
    if (Array.isArray(pages) && pages.length) return pages;
    const seen = new Map();
    for (const it of [...(biz.menu_items ?? []), ...(biz.sidebar_items ?? [])]) if (it?.id && !isEdge(it) && !seen.has(it.id)) seen.set(it.id, it);
    return [...seen.values()];
  }, [catalogQ.data, biz]);

  const loading = orgsQ.isLoading || (!!org && bizQ.isLoading);
  const move = (i, d) => setItems((p) => { const j = i + d; if (j < 0 || j >= p.length) return p; const r = [...p]; [r[i], r[j]] = [r[j], r[i]]; return reindex(r); });
  const patchItem = (i, patch) => setItems((p) => p.map((o, k) => (k === i ? { ...o, ...patch } : o)));

  const save = async () => {
    for (const t of items) {
      const vi = String(t.label_vi ?? t.label ?? '').trim();
      if (!vi) return flash('Tên hiển thị của các mục menu không được để trống', 'error');
      if (vi.length > 100 || String(t.label_en ?? '').trim().length > 100) return flash('Tên hiển thị menu không được vượt quá 100 ký tự', 'error');
    }
    setSaving(true);
    try {
      const menu = items.map((s, o) => { const vi = s.label_vi ?? s.label ?? ''; return { ...s, label: vi, label_vi: vi, label_en: s.label_en ?? '', order_index: o + 1, is_custom: true }; });
      await api.patch(bizPath, { sidebar_config: { ...(biz.sidebar_config || {}), custom_menu: menu } });
      setIsCustom(true);
      await qc.invalidateQueries({ queryKey: [bizPath] });
      flash('Cấu hình menu của tổ chức đã được lưu thành công');
    } catch { flash('Có lỗi xảy ra khi lưu cấu hình menu', 'error'); } finally { setSaving(false); }
  };

  const reset = async () => {
    setResetting(true);
    try {
      const cfg = { ...(biz.sidebar_config || {}) }; delete cfg.custom_menu;
      await api.patch(bizPath, { sidebar_config: cfg });
      await qc.invalidateQueries({ queryKey: [bizPath] });
      flash('Đã khôi phục menu mặc định');
    } catch { flash('Không thể khôi phục menu mặc định', 'error'); } finally { setResetting(false); }
  };

  const add = (page) => {
    const vi = page.label_vi || page.label || DEFAULT_VI[page.id] || page.id;
    setItems((p) => [...p, { ...page, label: vi, label_vi: vi, label_en: page.label_en || DEFAULT_EN[page.id] || '', is_visible: true, order_index: p.length + 1 }]);
    setAdding(false);
    flash(`Đã thêm trang "${vi}" vào menu`);
  };

  return (
    <div className="space-y-4">
      <h1 className="sr-only">Quản Lý Menu Doanh Nghiệp</h1>
      <div className="flex flex-col items-stretch justify-between gap-3.5 rounded-2xl border border-slate-200/80 bg-white p-3.5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-4 lg:flex-row lg:items-center">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex shrink-0 items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
            <Building2 size={16} className="text-blue-600 dark:text-blue-400" /><span>Chọn tổ chức:</span>
          </div>
          <div className="relative w-64 sm:w-80">
            <select aria-label="Chọn tổ chức" value={org} onChange={(e) => setOrg(e.target.value)} disabled={!orgs.length}
              className="h-9 w-full appearance-none rounded-lg border border-slate-200 bg-white pl-3 pr-9 text-sm font-medium text-slate-900 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white">
              {orgs.map((o) => <option key={o.id} value={o.id}>{o.name}{o.code ? ` (${o.code})` : ''}</option>)}
            </select>
            <ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 dark:text-slate-400" />
          </div>
          {isCustom ? (
            <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-1 text-2xs font-bold text-indigo-700 dark:border-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-300">
              <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-500" />Tùy biến riêng
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-slate-100 px-2.5 py-1 text-2xs font-semibold text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-400">Menu mặc định</span>
          )}
        </div>
        <div className="flex shrink-0 items-center justify-end gap-2">
          <MBtn variant="outline" onClick={() => setAdding(true)} disabled={loading || !org} className="h-9 gap-1.5 text-xs"><Plus size={15} /><span>Thêm mục menu</span></MBtn>
          <MBtn variant="outline" onClick={reset} disabled={loading || resetting || !org} title="Khôi phục mặc định" className="h-9 gap-1.5 text-xs text-slate-600 dark:text-slate-300">
            <RotateCcw size={15} className={resetting ? 'animate-spin' : ''} /><span>Mặc định</span>
          </MBtn>
          <MBtn variant="primary" onClick={save} disabled={loading || saving || !org} className="h-9 gap-1.5 text-xs font-semibold"><Save size={15} /><span>{saving ? 'Đang lưu...' : 'Lưu cập nhật'}</span></MBtn>
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        {loading ? (
          <div className="space-y-4 p-6">{[...Array(6)].map((_, i) => <div key={i} className="h-14 w-full animate-pulse rounded-xl bg-slate-100 dark:bg-slate-800" />)}</div>
        ) : bizQ.error ? (
          <div className="p-12 text-center text-rose-700 dark:text-rose-400">Không thể tải menu của tổ chức</div>
        ) : items.length === 0 ? (
          <div className="p-12 text-center text-slate-500 dark:text-slate-400">Không có mục menu nào được cấu hình</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/75 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/40 dark:text-slate-400">
                  <th className="w-28 px-4 py-3.5 text-center">Thứ tự</th>
                  <th className="w-14 px-4 py-3.5 text-center">Icon</th>
                  <th className="min-w-[170px] px-4 py-3.5">Tên mặc định / Mã</th>
                  <th className="min-w-[220px] px-4 py-3.5">Tên Tiếng Việt</th>
                  <th className="min-w-[220px] px-4 py-3.5">Tên Tiếng Anh</th>
                  <th className="min-w-[150px] px-4 py-3.5">Đường dẫn (Path)</th>
                  <th className="min-w-[150px] px-4 py-3.5">Ràng buộc kích hoạt</th>
                  <th className="w-24 px-4 py-3.5 text-center">Trạng thái</th>
                  <th className="w-16 px-4 py-3.5 text-center">Hành động</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm dark:divide-slate-800">
                {items.map((t, n) => {
                  const Icon = MENU_ICONS[t.icon] || LayoutDashboard;
                  const on = t.is_visible !== false;
                  return (
                    <tr key={t.id || n} className={clsx('transition-colors', on ? 'hover:bg-slate-50/80 dark:hover:bg-slate-800/40' : 'bg-slate-50/40 opacity-50 dark:bg-slate-900/40')}>
                      <td className="px-4 py-3 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button type="button" onClick={() => move(n, -1)} disabled={n === 0} className={arrowBtn} title="Di chuyển lên"><ArrowUp size={16} /></button>
                          <span className="w-6 text-center font-bold text-slate-600 dark:text-slate-100">{n + 1}</span>
                          <button type="button" onClick={() => move(n, 1)} disabled={n === items.length - 1} className={arrowBtn} title="Di chuyển xuống"><ArrowDown size={16} /></button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <div className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-blue-700 dark:bg-slate-800 dark:text-blue-400"><Icon size={18} /></div>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900 dark:text-slate-100">{(t.labelKey && LABEL_KEYS[t.labelKey]) || t.id}</div>
                        <div className="mt-0.5 font-mono text-xs text-slate-500 dark:text-slate-400">{t.id}</div>
                      </td>
                      <td className="px-4 py-3">
                        <input type="text" value={t.label_vi ?? t.label ?? ''} onChange={(e) => patchItem(n, { label: e.target.value, label_vi: e.target.value })}
                          placeholder={DEFAULT_VI[t.id] || LABEL_KEYS[t.labelKey] || t.id} aria-label={`Tên Tiếng Việt ${t.id}`} className={cellInput} />
                      </td>
                      <td className="px-4 py-3">
                        <input type="text" value={t.label_en ?? ''} onChange={(e) => patchItem(n, { label_en: e.target.value })}
                          placeholder={DEFAULT_EN[t.id] || t.id} aria-label={`Tên Tiếng Anh ${t.id}`} className={cellInput} />
                      </td>
                      <td className="px-4 py-3 font-mono text-xs text-slate-600 dark:text-slate-400">{t.path}</td>
                      <td className="px-4 py-3">
                        {t.required_module ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-purple-200 bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700 dark:border-purple-800 dark:bg-purple-950/40 dark:text-purple-300"><Brain size={12} /><span>AI: {t.required_module}</span></span>
                        ) : t.required_feature ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:border-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300"><Sliders size={12} /><span>Feature: {t.required_feature}</span></span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600 dark:bg-slate-800 dark:text-slate-400">Core</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button type="button" role="switch" aria-checked={on} onClick={() => patchItem(n, { is_visible: !on })} title={on ? 'Ẩn mục menu' : 'Hiện mục menu'} aria-label={on ? 'Ẩn mục menu' : 'Hiện mục menu'}
                          className={clsx('relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none', on ? 'bg-blue-600' : 'bg-slate-200 dark:bg-slate-700')}>
                          <span className={clsx('pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out', on ? 'translate-x-5' : 'translate-x-0')} />
                        </button>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <button type="button" onClick={() => setItems((p) => reindex(p.filter((_, k) => k !== n)))} title="Xóa" aria-label={`Xóa ${t.id}`}
                          className="rounded-lg p-1.5 text-slate-500 dark:text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-700 dark:hover:bg-rose-950/40"><Trash2 size={16} /></button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <AddMenuItemModal open={adding} onClose={() => setAdding(false)} items={items} catalog={catalog} onAdd={add} onError={(m) => flash(m, 'error')} />
      {flashNode}
    </div>
  );
}
