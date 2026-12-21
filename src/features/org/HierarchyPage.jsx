import { useMemo, useState } from 'react';
import { ReactFlow, Background, Controls, MiniMap, Handle, Position } from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { Building2, MapPin, LayoutGrid, Square, Camera } from 'lucide-react';
import clsx from 'clsx';
import { useApi, listOf } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { PageHeader } from '@/components/ui/PageHeader';
import { Card } from '@/components/ui/Card';
import { PageLoader } from '@/components/ui/Spinner';
import { EmptyState } from '@/components/ui/EmptyState';

const KIND = {
  org: { icon: Building2, label: 'Tổ chức', cls: 'border-[#0044a4] bg-[#0044a4] text-white' },
  site: { icon: MapPin, label: 'Chi nhánh', cls: 'border-sky-300 bg-sky-50 text-sky-900 dark:bg-sky-950 dark:text-sky-100' },
  area: { icon: LayoutGrid, label: 'Khu vực', cls: 'border-amber-300 bg-amber-50 text-amber-900 dark:bg-amber-950 dark:text-amber-100' },
  zone: { icon: Square, label: 'Vùng', cls: 'border-line-strong bg-bg-card text-ink' },
};

function OrgNode({ data, selected }) {
  const k = KIND[data.kind];
  return (
    <div className={clsx('w-52 rounded-xl border-2 px-3 py-2 shadow-sm', k.cls, selected && 'ring-2 ring-brand ring-offset-2')}>
      <Handle type="target" position={Position.Top} className="!bg-ink-mute" />
      <div className="flex items-center gap-2">
        <k.icon className="h-4 w-4 shrink-0" aria-hidden />
        <div className="min-w-0"><p className="truncate text-sm font-semibold">{data.name}</p><p className="text-[11px] opacity-75">{k.label}{data.cams ? ` · ${data.cams} camera` : ''}</p></div>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-ink-mute" />
    </div>
  );
}
const nodeTypes = { org: OrgNode };

/** Dựng cây → node/edge, xếp theo tầng (rộng của mỗi lá = 240px) */
function layout(roots) {
  const nodes = []; const edges = [];
  let cursor = 0;
  const walk = (n, depth, parent) => {
    const kids = n.children ?? [];
    let x;
    if (!kids.length) { x = cursor; cursor += 240; }
    else { const xs = kids.map((c) => walk(c, depth + 1, n.id)); x = (xs[0] + xs[xs.length - 1]) / 2; }
    nodes.push({ id: n.id, type: 'org', position: { x, y: depth * 130 }, data: n });
    if (parent) edges.push({ id: `${parent}-${n.id}`, source: parent, target: n.id, type: 'smoothstep' });
    return x;
  };
  roots.forEach((r) => walk(r, 0, null));
  return { nodes, edges };
}

export default function HierarchyPage() {
  const { organizationId: org = 112 } = useAuth();
  const tree = useApi('/user-management/hierarchy/tree', { organization_id: org });
  const cams = useApi('/cameras', { limit: 500 });
  const [sel, setSel] = useState(null);

  const { nodes, edges, roots } = useMemo(() => {
    const byArea = {}; for (const c of listOf(cams.data)) if (c.area_id) byArea[c.area_id] = (byArea[c.area_id] ?? 0) + 1;
    const roots = (Array.isArray(tree.data) ? tree.data : listOf(tree.data)).map((o) => ({
      id: `o${o.organization_id}`, kind: 'org', name: o.name, raw: o,
      children: (o.sites ?? []).map((s) => ({
        id: `s${s.site_id}`, kind: 'site', name: s.name, raw: s,
        children: (s.areas ?? []).map((a) => ({
          id: `a${a.area_id}`, kind: 'area', name: a.name, cams: byArea[a.area_id], raw: a,
          children: (a.zones ?? []).map((z, i) => ({ id: `z${a.area_id}-${z.code ?? i}`, kind: 'zone', name: z.name, raw: z })),
        })),
      })),
    }));
    return { ...layout(roots), roots };
  }, [tree.data, cams.data]);

  if (tree.isLoading) return <PageLoader />;
  if (!roots.length) return <EmptyState title="Chưa có cây tổ chức" />;
  const raw = sel?.raw;

  return (
    <>
      <PageHeader title="Cây tổ chức" description="Tổ chức → chi nhánh → khu vực → vùng" />
      <div className="grid gap-4 xl:grid-cols-[1fr_320px]">
        <div className="card h-[calc(100vh-200px)] min-h-[480px] overflow-hidden">
          <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} fitView minZoom={0.2} nodesConnectable={false}
            onNodeClick={(_, n) => setSel(n.data)} onPaneClick={() => setSel(null)} proOptions={{ hideAttribution: true }}>
            <Background gap={20} color="rgb(var(--line-strong))" />
            <Controls showInteractive={false} />
            <MiniMap pannable zoomable className="!bg-bg-card" nodeColor={(n) => ({ org: '#0044a4', site: '#7dd3fc', area: '#fcd34d', zone: '#cbd5e1' })[n.data.kind]} />
          </ReactFlow>
        </div>
        <Card title={sel ? sel.name : 'Chi tiết'}>
          {!sel ? <p className="text-sm text-ink-soft">Chọn một nút trên sơ đồ để xem thông tin.</p> : (
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
              <dt className="text-ink-soft">Loại</dt><dd>{KIND[sel.kind].label}</dd>
              <dt className="text-ink-soft">Mã</dt><dd><code className="text-xs">{raw.code ?? '—'}</code></dd>
              <dt className="text-ink-soft">Trạng thái</dt><dd>{raw.is_active === false ? 'Ngừng hoạt động' : 'Hoạt động'}</dd>
              {raw.latitude && (<><dt className="text-ink-soft">Tọa độ</dt><dd className="tabular-nums">{raw.latitude.toFixed(5)}, {raw.longitude.toFixed(5)}</dd></>)}
              {sel.children && (<><dt className="text-ink-soft">Cấp con</dt><dd>{sel.children.length}</dd></>)}
              {sel.kind === 'area' && (<><dt className="text-ink-soft"><Camera className="inline h-3.5 w-3.5" /> Camera</dt><dd>{sel.cams ?? 0}</dd></>)}
              {raw.meta?.license_limits && (<><dt className="text-ink-soft">Giới hạn</dt><dd>{raw.meta.license_limits.max_cameras} camera · {raw.meta.license_limits.max_sites} chi nhánh · lưu {raw.meta.license_limits.max_retention_days} ngày</dd></>)}
            </dl>
          )}
        </Card>
      </div>
    </>
  );
}
