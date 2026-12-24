import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { activeSectorFromLocation, readSector } from '@/features/dashboard/sectorChoice';

const activeSectorKey = () => {
  if (typeof window !== 'undefined') {
    const base = (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '');
    const rawPath = window.location.pathname || '';
    const pathname = base && rawPath.startsWith(`${base}/`) ? rawPath.slice(base.length) : rawPath;
    const cur = activeSectorFromLocation(pathname, window.location.search);
    if (cur) return cur;
  }
  return readSector() || 'default';
};

export class ApiError extends Error {
  constructor(status, body) { super(body?.message || `HTTP ${status}`); this.status = status; this.body = body; }
}

const qs = (params) => {
  if (!params) return '';
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
  const s = sp.toString();
  return s ? `?${s}` : '';
};

export const BASE = import.meta.env?.BASE_URL || '/';
export const assetUrl = (p) => `${BASE}${String(p || '').replace(/^\/+/, '')}`;

const MOCKS_ENABLED = import.meta.env?.VITE_ENABLE_MOCKS !== 'false';
let mockResolverP = null;
const getMockResolver = () => (mockResolverP ||= import('@/mocks/handlers').then((m) => m.resolveMockApi));

export async function request(method, path, { params, body } = {}) {
  // Khi bật chế độ mock (mặc định bản demo/mirror), gọi thẳng bộ mock nội bộ để không bao giờ bị lỗi
  // "API chưa sẵn sàng (nhận phản hồi HTML)" do Service Worker ngủ, reload cứng (Cmd+Shift+R) hay mất scope.
  if (MOCKS_ENABLED) {
    const resolveMockApi = await getMockResolver();
    const [rawPath, embeddedQs = ''] = String(path || '').split('?');
    const sp = new URLSearchParams(embeddedQs);
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        if (v !== undefined && v !== null && v !== '') sp.set(k, String(v));
      }
    }
    const pathname = `/api/v1${rawPath.startsWith('/') ? rawPath : `/${rawPath}`}`;
    const res = resolveMockApi(method, pathname, sp, body ?? {});
    if (res.status >= 400) {
      if (res.status === 401 && typeof window !== 'undefined') window.dispatchEvent(new Event('auth:unauthorized'));
      throw new ApiError(res.status, res.body);
    }
    return res.svg ?? res.body;
  }

  const res = await fetch(`${BASE}api/v1${path}${qs(params)}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  const ct = res.headers.get('content-type') || '';
  const data = ct.includes('json') ? await res.json() : await res.text();
  if (!res.ok) {
    if (res.status === 401) window.dispatchEvent(new Event('auth:unauthorized'));
    throw new ApiError(res.status, data);
  }
  if (ct.includes('text/html')) throw new ApiError(503, { message: 'API chưa sẵn sàng (nhận phản hồi HTML)' });
  return data;
}

export const api = {
  get: (path, params) => request('GET', path, { params }),
  post: (path, body) => request('POST', path, { body }),
  put: (path, body) => request('PUT', path, { body }),
  patch: (path, body) => request('PATCH', path, { body }),
  del: (path) => request('DELETE', path),
};

/** Lấy phần dữ liệu chính khỏi phong bì phản hồi ({ success, data }) */
export const unwrap = (b) => (b && typeof b === 'object' && !Array.isArray(b) && 'data' in b ? b.data : b);
/** Lấy mảng chính trong phản hồi dạng danh sách */
export const listOf = (b) => {
  const d = unwrap(b);
  if (Array.isArray(d)) return d;
  for (const k of ['items', 'results', 'rows', 'records', 'list', 'data']) if (Array.isArray(d?.[k])) return d[k];
  return [];
};
export const totalOf = (b) => b?.total ?? b?.data?.total ?? b?.pagination?.total ?? listOf(b).length;

/** GET có cache theo TanStack Query. key = [path, params, sector] */
export function useApi(path, params, options = {}) {
  const sector = activeSectorKey();
  return useQuery({ queryKey: [path, params ?? {}, sector], queryFn: () => api.get(path, params), enabled: !!path, ...options });
}

/** Ghi dữ liệu rồi làm mới các truy vấn có tiền tố `invalidate` */
export function useApiMutation(method, pathOrFn, { invalidate = [], ...options } = {}) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (vars) => {
      const path = typeof pathOrFn === 'function' ? pathOrFn(vars) : pathOrFn;
      return request(method, path, { body: vars?.body ?? (method === 'DELETE' ? undefined : vars) });
    },
    onSuccess: (...a) => {
      for (const prefix of invalidate) qc.invalidateQueries({ predicate: (q) => String(q.queryKey[0]).startsWith(prefix) });
      options.onSuccess?.(...a);
    },
    ...options,
  });
}
