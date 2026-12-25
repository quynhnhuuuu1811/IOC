// Modal thêm/sửa camera và gán AI Module cho màn /admin/devices.
import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import { Cpu, Video } from 'lucide-react';
import { useApi, listOf } from '@/lib/api';
import { Btn, Dialog, FieldLabel, SelectBox, inputCls } from './AdminDevicesUi';
import { Toggle } from './AdminKit';

const EMPTY = { name: '', code: '', organization_id: '', ip_address: '', rtsp_port: '554', main_stream: '', username: '', password: '', status: 'ONLINE' };

export function CameraFormModal({ open, camera, orgs, saving, onClose, onSubmit }) {
  const [v, setV] = useState(EMPTY);
  const [err, setErr] = useState('');
  useEffect(() => {
    if (!open) return;
    setErr('');
    setV(camera ? {
      name: camera.name || '', code: camera.code || '', organization_id: String(camera.organization_id || ''), ip_address: camera.ip_address || '',
      rtsp_port: String(camera.rtsp_port || 554), main_stream: camera.main_stream || '', username: camera.username || '', password: camera.password || '', status: camera.status || 'ONLINE',
    } : EMPTY);
  }, [open, camera]);
  const set = (k) => (e) => setV((p) => ({ ...p, [k]: e?.target ? e.target.value : e }));
  const submit = () => {
    if (!v.name.trim() || !v.code.trim()) return setErr('Vui lòng nhập tên và mã camera');
    if (!Number(v.organization_id)) return setErr('Vui lòng chọn Tổ chức');
    if (v.main_stream && !/^(rtsps?|rtmp|https?):\/\//i.test(v.main_stream) && !v.ip_address) return setErr('Đường dẫn luồng RTSP không hợp lệ');
    onSubmit({
      name: v.name.trim(), code: v.code.trim(), organization_id: Number(v.organization_id), ip_address: v.ip_address.trim() || undefined,
      rtsp_port: Number(v.rtsp_port) || 554, main_stream: v.main_stream.trim() || undefined, username: v.username.trim() || undefined,
      password: v.password || undefined, status: v.status || 'ONLINE',
    });
  };
  const orgOpts = [{ value: '', label: 'Chọn Tổ chức' }, ...orgs.map((o) => ({ value: String(o.id), label: `${o.name}:${o.id}` }))];
  return (
    <Dialog open={open} onClose={onClose} icon={Video} title={camera ? `Chỉnh sửa Camera #${camera.id}` : 'Thêm Camera Mới (Super Admin)'}
      footer={<><Btn onClick={onClose}>Hủy</Btn><Btn variant="primary" loading={saving} onClick={submit}>{camera ? 'Lưu thay đổi' : 'Tạo mới'}</Btn></>}>
      <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); submit(); }}>
        {err && <p className="col-span-full rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700 dark:text-rose-300 dark:border-rose-800 dark:bg-rose-950/40">{err}</p>}
        <FieldLabel label="Tên Camera *"><input className={inputCls} value={v.name} onChange={set('name')} placeholder="Nhập tên camera..." /></FieldLabel>
        <FieldLabel label="Mã Camera *"><input className={inputCls} value={v.code} onChange={set('code')} placeholder="Nhập mã camera..." /></FieldLabel>
        <FieldLabel label="Tổ chức *" className="col-span-full"><SelectBox value={v.organization_id} onChange={set('organization_id')} options={orgOpts} /></FieldLabel>
        <FieldLabel label="Địa chỉ IP"><input className={inputCls} value={v.ip_address} onChange={set('ip_address')} placeholder="VD: 192.168.1.100" /></FieldLabel>
        <FieldLabel label="Cổng RTSP"><input type="number" className={inputCls} value={v.rtsp_port} onChange={set('rtsp_port')} placeholder="554" /></FieldLabel>
        <FieldLabel label="Đường dẫn luồng RTSP" className="col-span-full"><input className={inputCls} value={v.main_stream} onChange={set('main_stream')} placeholder="Nhập đường dẫn luồng..." /></FieldLabel>
        <FieldLabel label="Tài khoản RTSP"><input className={inputCls} value={v.username} onChange={set('username')} placeholder="Nhập tài khoản..." autoComplete="off" /></FieldLabel>
        <FieldLabel label="Mật khẩu RTSP"><input type="password" className={inputCls} value={v.password} onChange={set('password')} placeholder="••••••••" autoComplete="new-password" /></FieldLabel>
        <FieldLabel label="Trạng thái"><SelectBox value={v.status} onChange={set('status')} options={[{ value: 'ONLINE', label: 'Trực tuyến' }, { value: 'OFFLINE', label: 'Ngoại tuyến' }]} /></FieldLabel>
      </form>
    </Dialog>
  );
}

/** Nhóm module: "Các Module AI Lõi" + mỗi danh mục (CATEGORY) với các module con. */
function groupModules(all) {
  const cats = all.filter((m) => String(m.module_type).toUpperCase() === 'CATEGORY');
  const catIds = new Set(cats.map((c) => c.id));
  const ai = all.filter((m) => String(m.module_type || 'AI').toUpperCase() !== 'CATEGORY');
  const core = ai.filter((m) => !catIds.has(m.parent_id));
  const groups = cats.map((c) => ({ id: c.id, title: c.name, items: ai.filter((m) => m.parent_id === c.id) })).filter((g) => g.items.length);
  return [{ id: 'standalone', title: 'Các Module AI Lõi', items: core }, ...groups].filter((g) => g.items.length);
}

export function AssignAiModal({ camera, saving, onClose, onSave }) {
  const mods = useApi(camera ? '/ai-modules' : null, { include_categories: true, include_disabled: true, limit: 500 });
  const svc = useApi(camera ? `/cameras/${camera.id}/ai-services` : null);
  const all = useMemo(() => listOf(mods.data), [mods.data]);
  const groups = useMemo(() => groupModules(all), [all]);
  const [sel, setSel] = useState(new Set());
  useEffect(() => {
    if (!camera || !all.length) return;
    const services = listOf(svc.data);
    const ids = services.length
      ? services.filter((s) => s.enabled).map((s) => String(s.ai_module_id))
      : all.filter((m) => (camera.ai_modules ?? []).includes(m.code)).map((m) => String(m.id));
    setSel(new Set(ids));
  }, [camera, all, svc.data]);
  const toggle = (id, on) => setSel((p) => { const n = new Set(p); on ? n.add(String(id)) : n.delete(String(id)); return n; });
  const setGroup = (items, on) => setSel((p) => { const n = new Set(p); items.forEach((m) => (on ? n.add(String(m.id)) : n.delete(String(m.id)))); return n; });
  const total = groups.reduce((s, g) => s + g.items.length, 0);
  const save = () => onSave({ services: all.filter((m) => String(m.module_type || 'AI').toUpperCase() !== 'CATEGORY').map((m) => ({ ai_module_id: m.id, enabled: sel.has(String(m.id)) })) });

  return (
    <Dialog open={!!camera} onClose={onClose} icon={Cpu} size="lg" title="Gán Phân Hệ AI Module cho Camera"
      subtitle={camera && `Camera: ${camera.name || camera.code} (#${camera.code})`}
      footer={<div className="flex w-full items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-500 dark:text-slate-400">Đã chọn {sel.size} / {total} phân hệ</span>
        <div className="flex gap-2"><Btn onClick={onClose}>Hủy</Btn><Btn variant="primary" icon={Cpu} loading={saving} onClick={save}>Lưu Cấu Hình AI</Btn></div>
      </div>}>
      {mods.isLoading ? <p className="py-8 text-center text-sm italic text-slate-500 dark:text-slate-400">Đang tải danh sách AI Modules...</p>
        : !groups.length ? <p className="py-8 text-center text-sm italic text-slate-500 dark:text-slate-400">Không tìm thấy phân hệ AI nào trong hệ thống.</p>
          : (
            <div className="flex flex-col gap-4">
              {groups.map((g) => {
                const on = g.items.filter((m) => sel.has(String(m.id))).length;
                return (
                  <section key={g.id}>
                    <div className="mb-2 flex items-center justify-between">
                      <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">{g.title} <span className="ml-1 rounded-full bg-slate-100 px-1.5 py-0.5 text-2xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">{on}/{g.items.length}</span></h3>
                      <div className="flex gap-2 text-xs font-semibold">
                        <button type="button" className="text-emerald-700 dark:text-emerald-300 hover:underline" onClick={() => setGroup(g.items, true)}>Bật hết</button>
                        <span className="text-slate-300">|</span>
                        <button type="button" className="text-slate-500 dark:text-slate-400 hover:underline" onClick={() => setGroup(g.items, false)}>Tắt hết</button>
                      </div>
                    </div>
                    <div className="grid gap-2 sm:grid-cols-2">
                      {g.items.map((m) => {
                        const checked = sel.has(String(m.id));
                        return (
                          <div key={m.id} onClick={() => toggle(m.id, !checked)}
                            className={clsx('flex cursor-pointer items-center justify-between gap-2 rounded-xl border p-2.5 transition-colors', checked ? 'border-purple-300 bg-purple-50/60 dark:border-purple-800 dark:bg-purple-950/30' : 'border-slate-200 hover:border-slate-300 dark:border-slate-800')}>
                            <div className="min-w-0">
                              <p className="truncate text-xs font-bold text-slate-900 dark:text-white">{m.name}</p>
                              <p className="truncate font-mono text-2xs text-slate-500 dark:text-slate-400">{m.code}</p>
                            </div>
                            <Toggle checked={checked} onChange={(c) => toggle(m.id, c)} label={m.name} />
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
    </Dialog>
  );
}
