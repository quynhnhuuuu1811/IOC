import { useCallback, useRef, useState } from 'react';
import { ReactFlow, Background, MiniMap, useNodesState, useEdgesState, addEdge, useReactFlow, useViewport } from '@xyflow/react';
import { Undo2, Trash2, Maximize, ArrowLeft, SlidersHorizontal } from 'lucide-react';
import StepNode from './StepNode';
import Inspector from './Inspector';
import Palette from './Palette';
import { catalog, defaultPs, toRfNodes, toRfEdges } from './workflowUtils';

const nodeTypes = { step: StepNode };
const EDGE = { type: 'smoothstep', markerEnd: { type: 'arrowclosed', color: '#94a3b8' }, style: { stroke: '#94a3b8', strokeWidth: 1.5 } };

/** Trạng thái sơ đồ + lịch sử hoàn tác, giữ ở trang để các tab khác (Chạy thử, Chuỗi trạng thái) dùng chung. */
export function useFlowState() {
  const [nodes, setNodes, onNodesChange] = useNodesState([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState([]);
  const history = useRef([]);
  const snapshot = useCallback(() => {
    history.current = [...history.current.slice(-39), { nodes, edges }];
  }, [nodes, edges]);
  const undo = useCallback(() => {
    const last = history.current.pop();
    if (last) { setNodes(last.nodes); setEdges(last.edges); }
  }, [setNodes, setEdges]);
  const load = useCallback((n, e) => { history.current = []; setNodes(toRfNodes(n)); setEdges(toRfEdges(e)); }, [setNodes, setEdges]);
  return { nodes, edges, setNodes, setEdges, onNodesChange, onEdgesChange, snapshot, undo, load, canUndo: () => history.current.length > 0 };
}

const TOOL = 'flex h-8 w-8 items-center justify-center rounded-md text-slate-500 hover:bg-slate-100 hover:text-slate-900 disabled:opacity-40 dark:text-slate-400 dark:hover:bg-slate-800';

export default function FlowCanvas({ flow, canEdit, reportTemplates }) {
  const { nodes, edges, setNodes, setEdges, onNodesChange, onEdgesChange, snapshot, undo } = flow;
  const rf = useReactFlow();
  const { zoom } = useViewport();
  const wrap = useRef(null);
  const [panel, setPanel] = useState(true);
  const selected = nodes.find((n) => n.selected);

  const addNode = useCallback((type, position) => {
    snapshot();
    const id = `n_${type}_${Date.now().toString(36)}`;
    const rect = wrap.current?.getBoundingClientRect();
    const pos = position ?? rf.screenToFlowPosition({ x: (rect?.left ?? 0) + (rect?.width ?? 800) / 2 - 90, y: (rect?.top ?? 0) + (rect?.height ?? 600) / 3 });
    setNodes((ns) => [...ns.map((n) => ({ ...n, selected: false })), { id, type: 'step', position: pos, selected: true, data: { id, type, ten: catalog[type].ten, ps: defaultPs(type), datTS: null } }]);
  }, [rf, setNodes, snapshot]);

  const onDrop = (e) => {
    e.preventDefault();
    const type = e.dataTransfer.getData('application/sop-node');
    if (type && catalog[type]) addNode(type, rf.screenToFlowPosition({ x: e.clientX - 90, y: e.clientY - 20 }));
  };
  const onConnect = (c) => {
    snapshot();
    setEdges((es) => addEdge({ ...c, ...EDGE, id: `e_${Date.now().toString(36)}` }, es.filter((x) => !(x.source === c.source && x.sourceHandle === c.sourceHandle))));
  };
  const deleteSelected = () => {
    const ids = new Set(nodes.filter((n) => n.selected && n.data.type !== 'start').map((n) => n.id));
    const eids = new Set(edges.filter((e) => e.selected).map((e) => e.id));
    if (!ids.size && !eids.size) return;
    snapshot();
    setNodes((ns) => ns.filter((n) => !ids.has(n.id)));
    setEdges((es) => es.filter((e) => !eids.has(e.id) && !ids.has(e.source) && !ids.has(e.target)));
  };
  const updateNode = (data) => setNodes((ns) => ns.map((n) => (n.id === data.id ? { ...n, data } : n)));

  return (
    <div ref={wrap} className="absolute inset-3 overflow-hidden rounded-lg border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900" onDragOver={(e) => { e.preventDefault(); e.dataTransfer.dropEffect = 'move'; }} onDrop={canEdit ? onDrop : undefined}>
      <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onNodesChange={onNodesChange} onEdgesChange={onEdgesChange}
        onConnect={canEdit ? onConnect : undefined} onNodeDragStart={canEdit ? snapshot : undefined}
        nodesDraggable={canEdit} nodesConnectable={canEdit} deleteKeyCode={canEdit ? ['Delete', 'Backspace'] : null} onBeforeDelete={async () => { snapshot(); return true; }}
        defaultEdgeOptions={EDGE} fitView fitViewOptions={{ maxZoom: 1, padding: 0.25 }} minZoom={0.2} maxZoom={2} proOptions={{ hideAttribution: true }}>
        <Background gap={16} size={1} color="#cbd5e1" />
        <MiniMap pannable zoomable position="bottom-right" className="!bottom-14 !rounded-lg !border !border-slate-200 dark:!border-slate-700 dark:!bg-slate-900"
          nodeColor={(n) => catalog[n.data?.type]?.mau ?? '#64748b'} maskColor="rgba(148,163,184,0.25)" />
      </ReactFlow>

      <div className="absolute left-4 top-1/2 z-10 flex -translate-y-1/2 flex-col gap-3">
        <div className="flex flex-col rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <button type="button" title="Hoàn tác" aria-label="Hoàn tác" disabled={!canEdit} onClick={undo} className={TOOL}><Undo2 className="h-4 w-4" /></button>
          <button type="button" title="Xóa khối / đường nối đang chọn" aria-label="Xóa mục đang chọn" disabled={!canEdit || (!selected && !edges.some((e) => e.selected))} onClick={deleteSelected} className={TOOL}><Trash2 className="h-4 w-4" /></button>
        </div>
        <div className="flex flex-col rounded-lg border border-slate-200 bg-white p-0.5 shadow-sm dark:border-slate-700 dark:bg-slate-900">
          <button type="button" title="Vừa khung" aria-label="Vừa khung" onClick={() => rf.fitView({ maxZoom: 1, padding: 0.25, duration: 200 })} className={TOOL}><Maximize className="h-4 w-4" /></button>
          <button type="button" title="Về vị trí đầu" aria-label="Về vị trí đầu" onClick={() => rf.setViewport({ x: 0, y: 0, zoom: 1 }, { duration: 200 })} className={TOOL}><ArrowLeft className="h-4 w-4" /></button>
        </div>
      </div>

      {!selected && (
        <button type="button" onClick={() => setPanel(true)} className="absolute right-3 top-3 z-10 inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 text-sm font-medium text-slate-600 shadow-sm hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100">
          <SlidersHorizontal className="h-4 w-4" />Cấu hình
        </button>
      )}

      <div className="absolute bottom-3 right-3 z-10 flex items-center rounded-lg border border-slate-200 bg-white text-sm shadow-sm dark:border-slate-700 dark:bg-slate-900">
        <button type="button" aria-label="Thu nhỏ" onClick={() => rf.zoomOut({ duration: 150 })} className="h-9 w-9 text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800">−</button>
        <span className="w-14 text-center text-xs tabular-nums text-slate-500 dark:text-slate-400">{Math.round(zoom * 100)}%</span>
        <button type="button" aria-label="Phóng to" onClick={() => rf.zoomIn({ duration: 150 })} className="h-9 w-9 text-slate-600 hover:bg-slate-50 dark:text-slate-300 dark:hover:bg-slate-800">+</button>
      </div>

      <Palette canEdit={canEdit} onAdd={(t) => addNode(t)} />

      {panel && selected && (
        <Inspector node={selected} canEdit={canEdit} reportTemplates={reportTemplates} onChange={updateNode}
          onDelete={deleteSelected} onClose={() => setNodes((ns) => ns.map((n) => ({ ...n, selected: false })))} />
      )}
    </div>
  );
}
