// Ghi thêm/sửa/xóa Cơ sở – Khu vực – Phân vùng vào cây tổ chức đã ghi (/user-management/hierarchy/tree),
// để trang Cây tổ chức thấy ngay thay đổi sau khi tải lại cây.
import { recordedAll, wrap } from './store';

const TREE = '/api/v1/user-management/hierarchy/tree';
const RE = /^\/api\/v1\/user-management\/(organizations|sites|areas|zones)(?:\/([^/]+))?$/;
let nextId = 700000;
const now = () => new Date().toISOString();

const orgsOf = (body) => (Array.isArray(body) ? body : Array.isArray(body?.data) ? body.data : Array.isArray(body?.tree) ? body.tree : []);

function* walk(kind) {
  for (const body of recordedAll(TREE)) {
    for (const o of orgsOf(body)) {
      if (kind === 'organizations') { yield { node: o, list: orgsOf(body) }; continue; }
      for (const s of o.sites ?? []) {
        if (kind === 'sites') { yield { node: s, list: o.sites, parent: o }; continue; }
        for (const a of s.areas ?? []) {
          if (kind === 'areas') { yield { node: a, list: s.areas, parent: s }; continue; }
          for (const z of a.zones ?? []) yield { node: z, list: a.zones, parent: a };
        }
      }
    }
  }
}

const ID = { organizations: 'organization_id', sites: 'site_id', areas: 'area_id', zones: 'zone_id' };
const PARENT = { sites: ['organizations', 'organization_id', 'sites'], areas: ['sites', 'site_id', 'areas'], zones: ['areas', 'area_id', 'zones'] };

/** Trả về phản hồi nếu là thao tác trên cây tổ chức, ngược lại undefined. */
export function hierarchyWrite(method, pathname, body = {}) {
  const m = RE.exec(pathname);
  if (!m) return undefined;
  const [, kind, id] = m;
  const idKey = ID[kind];
  if (method === 'POST' && !id && PARENT[kind]) {
    const [pKind, pKey, childKey] = PARENT[kind];
    const newId = ++nextId;
    let item = null;
    for (const { node } of walk(pKind)) {
      if (String(node[ID[pKind]]) !== String(body[pKey])) continue;
      item = { [idKey]: newId, id: newId, code: body.code, name: body.name, is_active: true, meta: body.meta ?? {}, created_at: now(),
        ...(kind === 'sites' ? { areas: [] } : kind === 'areas' ? { zones: [] } : {}) };
      (node[childKey] ??= []).push(item);
    }
    return wrap(item ?? { id: newId, [idKey]: newId, ...body });
  }
  if (!id) return undefined;
  let found = null;
  for (const { node, list } of [...walk(kind)]) {
    if (String(node[idKey]) !== String(id)) continue;
    if (method === 'DELETE') { list.splice(list.indexOf(node), 1); found = node; }
    else if (method === 'PATCH' || method === 'PUT') {
      const { meta, ...rest } = body;
      Object.assign(node, rest, meta ? { meta: { ...(node.meta ?? {}), ...meta } } : {});
      found = node;
    }
  }
  // Tổ chức: còn cập nhật danh sách tổ chức bằng bộ ghi chung
  if (kind === 'organizations') return undefined;
  return found || method !== 'GET' ? wrap(found ?? { [idKey]: id, ...body }) : undefined;
}
