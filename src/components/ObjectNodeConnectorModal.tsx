import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Check,
  GitBranch,
  Layers,
  Link2,
  Move,
  Package,
  Plus,
  RefreshCw,
  RotateCw,
  Scissors,
  Sparkles,
  Trash2,
  Unlink,
  User,
  Wand2,
  Waypoints,
  X,
} from 'lucide-react';
import {
  LayerPegTransform,
  MaterialItem,
  ObjectNodeGraph,
  ObjectNodeItem,
  ObjectNodePartRole,
  Point,
  Project,
} from '../types/animation';
import {
  OBJECT_ROLE_CATALOG,
  OBJECT_ROLE_MAP,
  arrangeGraphNodesAsTree,
  autoConnectObjectNodes,
  computeHierarchyWorldTransforms,
  extractTracedObjectClusters,
  inferObjectNodeRole,
  removeObjectNodeLink,
  syncGraphWithLayers,
  upsertObjectNodeLink,
} from '../utils/objectNodeGraph';

interface ObjectNodeConnectorModalProps {
  open: boolean;
  onClose: () => void;
  project: Project;
  currentFrameIndex: number;
  activeLayerId: string;
  materials: MaterialItem[];
  onApplyGraph: (nextGraph: ObjectNodeGraph) => void;
  onUpdateNodePose: (
    layerId: string,
    patch: Partial<LayerPegTransform>,
    commitSnapshot?: boolean
  ) => void;
  onResetAllNodePoses: () => void;
  onAttachMaterialAsNode: (
    material: MaterialItem,
    role: ObjectNodePartRole,
    parentNodeId?: string | null
  ) => string | null;
  onSplitTracedObjectsFromLayer: (layerId: string) => number;
  onCreateStarterBodyKit: () => void;
  onCreateCustomNodeLayer: (
    label: string,
    role: ObjectNodePartRole,
    parentNodeId?: string | null
  ) => string | null;
  onSelectLayer?: (layerId: string) => void;
  showToastMsg: (msg: string) => void;
}

const NODE_CARD_W = 192;
const NODE_CARD_H = 104;

export const ObjectNodeConnectorModal: React.FC<ObjectNodeConnectorModalProps> = ({
  open,
  onClose,
  project,
  currentFrameIndex,
  activeLayerId,
  materials,
  onApplyGraph,
  onUpdateNodePose,
  onResetAllNodePoses,
  onAttachMaterialAsNode,
  onSplitTracedObjectsFromLayer,
  onCreateStarterBodyKit,
  onCreateCustomNodeLayer,
  onSelectLayer,
  showToastMsg,
}) => {
  const currentFrame = project.frames[currentFrameIndex];
  const frameElements = currentFrame?.elements || [];

  const syncedGraph = useMemo(
    () =>
      syncGraphWithLayers(
        project.objectNodeGraph,
        project.layers,
        frameElements,
        project.width,
        project.height,
        materials
      ),
    [
      project.objectNodeGraph,
      project.layers,
      frameElements,
      project.width,
      project.height,
      materials,
    ]
  );

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [linkingFromNodeId, setLinkingFromNodeId] = useState<string | null>(null);
  const [wirePointerPos, setWirePointerPos] = useState<Point | null>(null);
  const [materialPickerOpen, setMaterialPickerOpen] = useState(false);
  const [newNodeOpen, setNewNodeOpen] = useState(false);
  const [newNodeLabel, setNewNodeLabel] = useState('');
  const [newNodeRole, setNewNodeRole] = useState<ObjectNodePartRole>('custom');

  const canvasBoardRef = useRef<HTMLDivElement | null>(null);
  const draggingNodeRef = useRef<{
    nodeId: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  useEffect(() => {
    if (!open) {
      setLinkingFromNodeId(null);
      setWirePointerPos(null);
      setMaterialPickerOpen(false);
      setNewNodeOpen(false);
      return;
    }
    if (!selectedNodeId || !syncedGraph.nodes.some((n) => n.id === selectedNodeId)) {
      const activeMatch = syncedGraph.nodes.find((n) => n.layerId === activeLayerId);
      setSelectedNodeId(activeMatch?.id || syncedGraph.nodes[0]?.id || null);
    }
  }, [open, activeLayerId, selectedNodeId, syncedGraph.nodes]);

  const activeLayerClusterCount = useMemo(
    () => extractTracedObjectClusters(frameElements, activeLayerId, 16).length,
    [frameElements, activeLayerId]
  );

  const pegLookup = useMemo(() => {
    const out: Record<string, Partial<LayerPegTransform>> = {};
    for (const layer of project.layers) {
      const framePose = currentFrame?.pegPoses?.[layer.id];
      out[layer.id] = {
        parentLayerId: layer.peg?.parentLayerId ?? null,
        pivotX: layer.peg?.pivotX,
        pivotY: layer.peg?.pivotY,
        offsetX: framePose ? framePose.offsetX : (layer.peg?.offsetX ?? 0),
        offsetY: framePose ? framePose.offsetY : (layer.peg?.offsetY ?? 0),
        rotation: framePose ? framePose.rotation : (layer.peg?.rotation ?? 0),
        scaleX: framePose ? framePose.scaleX : (layer.peg?.scaleX ?? 1),
        scaleY: framePose ? framePose.scaleY : (layer.peg?.scaleY ?? 1),
      };
    }
    return out;
  }, [project.layers, currentFrame?.pegPoses]);

  const worldTransforms = useMemo(
    () =>
      computeHierarchyWorldTransforms(
        syncedGraph,
        pegLookup,
        project.width,
        project.height
      ),
    [syncedGraph, pegLookup, project.width, project.height]
  );

  if (!open || typeof document === 'undefined') return null;

  const selectedNode =
    syncedGraph.nodes.find((n) => n.id === selectedNodeId) || null;
  const selectedLayerPeg = selectedNode ? pegLookup[selectedNode.layerId] : undefined;
  const selectedParentLink = selectedNode
    ? syncedGraph.links.find((l) => l.toNodeId === selectedNode.id)
    : undefined;
  const selectedChildrenLinks = selectedNode
    ? syncedGraph.links.filter((l) => l.fromNodeId === selectedNode.id)
    : [];

  const boardSize = syncedGraph.nodes.reduce(
    (acc, n) => ({
      w: Math.max(acc.w, n.x + NODE_CARD_W + 80),
      h: Math.max(acc.h, n.y + NODE_CARD_H + 80),
    }),
    { w: 860, h: 560 }
  );

  const toBoardCoords = (clientX: number, clientY: number): Point => {
    const el = canvasBoardRef.current;
    if (!el) return { x: 0, y: 0 };
    const rect = el.getBoundingClientRect();
    return {
      x: Math.round(clientX - rect.left + el.scrollLeft),
      y: Math.round(clientY - rect.top + el.scrollTop),
    };
  };

  const handleUpdateNode = (nodeId: string, patch: Partial<ObjectNodeItem>) => {
    const nextNodes = syncedGraph.nodes.map((n) =>
      n.id === nodeId ? { ...n, ...patch } : n
    );
    onApplyGraph({
      ...syncedGraph,
      nodes: nextNodes,
      updatedAt: Date.now(),
    });
  };

  const handleConnect = (fromNodeId: string, toNodeId: string) => {
    const res = upsertObjectNodeLink(syncedGraph, fromNodeId, toNodeId);
    if (res.error) {
      showToastMsg(res.error);
      return;
    }
    onApplyGraph(res.graph);
    const parentNode = syncedGraph.nodes.find((n) => n.id === fromNodeId);
    const childNode = syncedGraph.nodes.find((n) => n.id === toNodeId);
    if (parentNode && childNode) {
      showToastMsg(`Conectado: ${parentNode.label} → ${childNode.label}`);
    }
  };

  const handleAutoConnect = () => {
    if (syncedGraph.nodes.length < 2) {
      showToastMsg('Añade al menos 2 objetos o usa "Kit Esqueleto" para enlazar');
      return;
    }
    const { graph: nextGraph, createdCount } = autoConnectObjectNodes(
      syncedGraph,
      project.width,
      project.height
    );
    onApplyGraph(nextGraph);
    showToastMsg(
      createdCount > 0
        ? `Auto-conexión inteligente: ${createdCount} vínculos jerárquicos aplicados`
        : 'Nodos organizados automáticamente'
    );
  };

  const handleTidyLayout = () => {
    const arranged = arrangeGraphNodesAsTree(syncedGraph.nodes, syncedGraph.links);
    onApplyGraph({
      ...syncedGraph,
      nodes: arranged,
      updatedAt: Date.now(),
    });
    showToastMsg('Diagrama de nodos ordenado en árbol');
  };

  const handleDetectTraced = () => {
    const created = onSplitTracedObjectsFromLayer(activeLayerId);
    if (created <= 1) {
      showToastMsg(
        'Dibuja piezas separadas (cabeza, torso, brazos, piernas) o añade un Material para dividirlas automáticamente'
      );
    } else {
      showToastMsg(
        `${created} objetos trazados extraídos en capas independientes y conectados por nodos`
      );
    }
  };

  const handleCreateCustomNode = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = newNodeLabel.trim();
    if (!clean) return;
    const role = newNodeRole === 'custom' ? inferObjectNodeRole(clean) : newNodeRole;
    const newId = onCreateCustomNodeLayer(clean, role, selectedNode?.id ?? null);
    if (newId) setSelectedNodeId(newId);
    setNewNodeLabel('');
    setNewNodeOpen(false);
  };

  return createPortal(
    <div
      data-testid="object-node-connector-modal"
      onWheel={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
      className="fixed inset-0 z-[95] bg-black/75 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 select-none"
    >
      <div className="frosted-matte border border-white/20 rounded-3xl w-full max-w-6xl h-[92dvh] max-h-[860px] flex flex-col shadow-2xl overflow-hidden text-white">
        {/* TOP TOOLBAR */}
        <div className="px-4 py-3 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 shrink-0 bg-neutral-950/75">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center shrink-0">
              <Waypoints className="w-4 h-4 text-sky-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-bold text-white truncate">
                Nodos Inteligentes de Objetos y Materiales
              </h2>
              <p className="text-[11px] text-neutral-300/80 truncate">
                <span>{syncedGraph.nodes.length} objetos</span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span>{syncedGraph.links.length} conexiones</span>
                <span aria-hidden="true" className="mx-1.5">·</span>
                <span>Jerarquía real sobre el lienzo</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              data-testid="auto-connect-nodes-btn"
              onClick={handleAutoConnect}
              className="px-3 py-2 rounded-xl bg-neutral-200 hover:bg-white text-neutral-950 text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 studio-interactive"
              title="Conecta automáticamente Cabeza → Torso → Brazos → Manos → Piernas → Pies y objetos cercanos"
            >
              <Wand2 className="w-3.5 h-3.5" />
              <span>Auto-Conectar</span>
            </button>

            <button
              type="button"
              data-testid="detect-traced-objects-btn"
              onClick={handleDetectTraced}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 studio-interactive"
              title="Separa los trazos independientes de la capa activa en nodos conectables"
            >
              <Scissors className="w-3.5 h-3.5 text-emerald-300" />
              <span>
                Detectar Trazos{activeLayerClusterCount > 1 ? ` (${activeLayerClusterCount})` : ''}
              </span>
            </button>

            <button
              type="button"
              data-testid="create-skeleton-kit-btn"
              onClick={() => {
                onCreateStarterBodyKit();
                showToastMsg('Kit de cuerpo conectado por nodos creado en el lienzo');
              }}
              className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 studio-interactive"
              title="Genera piezas base conectadas (Cabeza, Torso, Brazos, Manos, Piernas, Pies)"
            >
              <User className="w-3.5 h-3.5 text-sky-300" />
              <span>Kit Esqueleto</span>
            </button>

            <button
              type="button"
              data-testid="toggle-material-node-picker-btn"
              onClick={() => {
                setMaterialPickerOpen((v) => !v);
                setNewNodeOpen(false);
              }}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 studio-interactive ${
                materialPickerOpen
                  ? 'bg-sky-500/25 border-sky-400/60 text-white'
                  : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
              }`}
            >
              <Package className="w-3.5 h-3.5 text-amber-300" />
              <span>+ Material ({materials.length})</span>
            </button>

            <button
              type="button"
              data-testid="toggle-new-custom-node-btn"
              onClick={() => {
                setNewNodeOpen((v) => !v);
                setMaterialPickerOpen(false);
              }}
              className={`px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 studio-interactive ${
                newNodeOpen
                  ? 'bg-emerald-500/25 border-emerald-400/60 text-white'
                  : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Pieza</span>
            </button>

            <button
              type="button"
              onClick={handleTidyLayout}
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-neutral-200 studio-interactive"
              aria-label="Ordenar diagrama de nodos"
              title="Ordenar diagrama en árbol"
            >
              <GitBranch className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar panel de nodos"
              className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-neutral-200 studio-interactive"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* INLINE PICKERS FOR MATERIAL OR NEW CUSTOM PART */}
        {materialPickerOpen && (
          <div className="px-4 py-2.5 border-b border-white/10 bg-neutral-950/90 flex items-center gap-2 overflow-x-auto shrink-0">
            <span className="text-xs font-semibold text-neutral-200 whitespace-nowrap shrink-0">
              Insertar Material como Nodo:
            </span>
            {materials.length === 0 ? (
              <span className="text-xs text-neutral-400">
                Aún no hay materiales guardados. Dibuja o guarda piezas desde Materiales para enlazarlas aquí.
              </span>
            ) : (
              materials.map((mat) => (
                <button
                  key={mat.id}
                  type="button"
                  onClick={() => {
                    const role = inferObjectNodeRole(mat.name);
                    const createdId = onAttachMaterialAsNode(
                      mat,
                      role,
                      selectedNode?.id ?? null
                    );
                    if (createdId) setSelectedNodeId(createdId);
                    setMaterialPickerOpen(false);
                    showToastMsg(`Material "${mat.name}" conectado como nodo`);
                  }}
                  className="px-2.5 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-white/15 flex items-center gap-2 shrink-0 studio-interactive"
                >
                  {mat.dataUrl && (
                    <img
                      src={mat.dataUrl}
                      alt={mat.name}
                      className="w-6 h-6 rounded object-contain bg-white/10"
                    />
                  )}
                  <span className="text-xs font-medium text-white whitespace-nowrap">
                    {mat.name}
                  </span>
                </button>
              ))
            )}
          </div>
        )}

        {newNodeOpen && (
          <form
            onSubmit={handleCreateCustomNode}
            className="px-4 py-2.5 border-b border-white/10 bg-neutral-950/90 flex flex-wrap items-center gap-2 shrink-0"
          >
            <input
              type="text"
              value={newNodeLabel}
              onChange={(e) => setNewNodeLabel(e.target.value)}
              placeholder="Nombre (ej. Cabeza, Brazo Izq, Espada, Ala...)"
              className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-neutral-900 border border-white/15 text-xs text-white placeholder:text-neutral-500 outline-none focus:border-sky-400"
            />
            <select
              value={newNodeRole}
              onChange={(e) => setNewNodeRole(e.target.value as ObjectNodePartRole)}
              aria-label="Rol anatómico del nodo"
              className="px-2.5 py-1.5 rounded-xl bg-neutral-900 border border-white/15 text-xs text-white outline-none"
            >
              {OBJECT_ROLE_CATALOG.map((r) => (
                <option key={r.role} value={r.role} className="bg-neutral-900">
                  {r.label}
                </option>
              ))}
            </select>
            <button
              type="submit"
              className="px-3 py-1.5 rounded-xl bg-neutral-200 hover:bg-white text-neutral-950 text-xs font-bold whitespace-nowrap"
            >
              Crear y Enlazar
            </button>
          </form>
        )}

        {/* LINKING BANNER WHEN USER IS WIRE-CONNECTING TWO PORTS */}
        {linkingFromNodeId && (
          <div className="px-4 py-2 bg-sky-500/20 border-b border-sky-400/35 flex items-center justify-between gap-2 text-xs text-sky-100 shrink-0">
            <span className="font-medium">
              Conectando salida de{' '}
              <strong>
                {syncedGraph.nodes.find((n) => n.id === linkingFromNodeId)?.label}
              </strong>{' '}
              — toca el puerto de entrada superior de otro nodo hijo para enlazar.
            </span>
            <button
              type="button"
              onClick={() => {
                setLinkingFromNodeId(null);
                setWirePointerPos(null);
              }}
              className="px-2.5 py-1 rounded-lg bg-black/35 hover:bg-black/55 text-white font-semibold shrink-0"
            >
              Cancelar enlace
            </button>
          </div>
        )}

        {/* MAIN BODY: INTERACTIVE GRAPH CANVAS + INSPECTOR */}
        <div className="flex-1 min-h-0 flex flex-col lg:grid lg:grid-cols-[1fr_330px] overflow-y-auto lg:overflow-hidden">
          {/* NODE GRAPH CANVAS */}
          <div
            ref={canvasBoardRef}
            onPointerMove={(e) => {
              if (draggingNodeRef.current) {
                const { nodeId, startX, startY, origX, origY } = draggingNodeRef.current;
                const dx = e.clientX - startX;
                const dy = e.clientY - startY;
                handleUpdateNode(nodeId, {
                  x: Math.max(16, Math.round(origX + dx)),
                  y: Math.max(16, Math.round(origY + dy)),
                });
              } else if (linkingFromNodeId) {
                setWirePointerPos(toBoardCoords(e.clientX, e.clientY));
              }
            }}
            onPointerUp={() => {
              draggingNodeRef.current = null;
            }}
            onPointerLeave={() => {
              draggingNodeRef.current = null;
            }}
            className="relative min-h-[300px] lg:min-h-0 shrink-0 lg:shrink overflow-auto bg-neutral-950/85 border-b lg:border-b-0 lg:border-r border-white/10"
            style={{
              backgroundImage:
                'radial-gradient(rgba(255,255,255,0.12) 1px, transparent 1px)',
              backgroundSize: '22px 22px',
            }}
          >
            <div
              className="relative"
              style={{
                width: `${boardSize.w}px`,
                height: `${boardSize.h}px`,
                minWidth: '100%',
                minHeight: '100%',
              }}
            >
              {/* SVG BEZIER CONNECTORS */}
              <svg
                width={boardSize.w}
                height={boardSize.h}
                className="absolute inset-0 pointer-events-none"
              >
                <defs>
                  <marker
                    id="node-arrow-head"
                    markerWidth="8"
                    markerHeight="8"
                    refX="6"
                    refY="4"
                    orient="auto"
                  >
                    <path d="M0,0 L8,4 L0,8 Z" fill="rgba(125,211,252,0.9)" />
                  </marker>
                </defs>

                {syncedGraph.links.map((link) => {
                  const from = syncedGraph.nodes.find((n) => n.id === link.fromNodeId);
                  const to = syncedGraph.nodes.find((n) => n.id === link.toNodeId);
                  if (!from || !to) return null;

                  const x1 = from.x + NODE_CARD_W / 2;
                  const y1 = from.y + NODE_CARD_H;
                  const x2 = to.x + NODE_CARD_W / 2;
                  const y2 = to.y;
                  const dy = Math.max(46, Math.abs(y2 - y1) * 0.55);
                  const d = `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`;
                  const activeEdge =
                    selectedNodeId === from.id || selectedNodeId === to.id;
                  const mx = (x1 + x2) / 2;
                  const my = (y1 + y2) / 2;

                  return (
                    <g key={link.id}>
                      <path
                        d={d}
                        fill="none"
                        stroke={activeEdge ? 'rgba(56,189,248,0.95)' : 'rgba(148,163,184,0.58)'}
                        strokeWidth={activeEdge ? 3 : 2}
                        markerEnd="url(#node-arrow-head)"
                      />
                      {link.jointLabel && (
                        <g transform={`translate(${mx}, ${my})`}>
                          <rect
                            x={-44}
                            y={-10}
                            width={88}
                            height={20}
                            rx={6}
                            fill="rgba(12,18,28,0.92)"
                            stroke={activeEdge ? 'rgba(56,189,248,0.7)' : 'rgba(255,255,255,0.16)'}
                          />
                          <text
                            textAnchor="middle"
                            dominantBaseline="central"
                            fontSize={10}
                            fontWeight={600}
                            fill="#e2e8f0"
                          >
                            {link.jointLabel}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* Active Dragging Wire */}
                {linkingFromNodeId && wirePointerPos && (() => {
                  const from = syncedGraph.nodes.find((n) => n.id === linkingFromNodeId);
                  if (!from) return null;
                  const x1 = from.x + NODE_CARD_W / 2;
                  const y1 = from.y + NODE_CARD_H;
                  const x2 = wirePointerPos.x;
                  const y2 = wirePointerPos.y;
                  const dy = Math.max(40, Math.abs(y2 - y1) * 0.5);
                  return (
                    <path
                      d={`M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`}
                      fill="none"
                      stroke="#38bdf8"
                      strokeWidth={2.5}
                      strokeDasharray="6 4"
                    />
                  );
                })()}
              </svg>

              {/* NODE CARDS */}
              {syncedGraph.nodes.map((node) => {
                const roleMeta = OBJECT_ROLE_MAP[node.role] || OBJECT_ROLE_MAP.custom;
                const isSelected = selectedNode?.id === node.id;
                const world = worldTransforms[node.id];
                const localRot = pegLookup[node.layerId]?.rotation ?? 0;
                const parentLink = syncedGraph.links.find((l) => l.toNodeId === node.id);

                return (
                  <div
                    key={node.id}
                    data-testid={`node-card-${node.id}`}
                    style={{
                      left: `${node.x}px`,
                      top: `${node.y}px`,
                      width: `${NODE_CARD_W}px`,
                      height: `${NODE_CARD_H}px`,
                    }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedNodeId(node.id);
                      onSelectLayer?.(node.layerId);
                      draggingNodeRef.current = {
                        nodeId: node.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: node.x,
                        origY: node.y,
                      };
                    }}
                    className={`absolute rounded-2xl border p-2.5 flex flex-col justify-between transition-shadow cursor-grab active:cursor-grabbing ${
                      isSelected
                        ? 'bg-neutral-900/95 border-sky-400 shadow-[0_0_24px_rgba(56,189,248,0.28)]'
                        : 'bg-neutral-900/85 border-white/15 hover:border-white/35 shadow-lg'
                    }`}
                  >
                    {/* INPUT PORT (TOP) */}
                    <button
                      type="button"
                      data-testid={`node-in-${node.id}`}
                      aria-label={`Conectar entrada de ${node.label}`}
                      title={
                        linkingFromNodeId
                          ? `Conectar aquí como hijo (${node.label})`
                          : parentLink
                          ? 'Puerto de entrada conectado'
                          : 'Puerto de entrada (Hijo)'
                      }
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (linkingFromNodeId) {
                          if (linkingFromNodeId !== node.id) {
                            handleConnect(linkingFromNodeId, node.id);
                          }
                          setLinkingFromNodeId(null);
                          setWirePointerPos(null);
                        } else if (parentLink) {
                          onApplyGraph(removeObjectNodeLink(syncedGraph, parentLink.id));
                          showToastMsg(`Vínculo de ${node.label} eliminado`);
                        }
                      }}
                      className={`absolute -top-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-transform hover:scale-110 ${
                        linkingFromNodeId && linkingFromNodeId !== node.id
                          ? 'bg-sky-400 border-white animate-pulse'
                          : parentLink
                          ? 'bg-sky-500 border-neutral-950'
                          : 'bg-neutral-800 border-white/40'
                      }`}
                    />

                    {/* NODE HEADER */}
                    <div className="flex items-center gap-2 min-w-0">
                      {node.thumbnailUrl ? (
                        <img
                          src={node.thumbnailUrl}
                          alt={node.label}
                          className="w-8 h-8 rounded-lg object-contain bg-white/10 border border-white/10 shrink-0"
                        />
                      ) : (
                        <div
                          className="w-8 h-8 rounded-lg border border-white/15 flex items-center justify-center shrink-0"
                          style={{ backgroundColor: `${roleMeta.accentHex}24`, color: roleMeta.accentHex }}
                        >
                          <Layers className="w-4 h-4" />
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-bold text-white truncate">
                          {node.label}
                        </div>
                        <div className="text-[10px] text-neutral-400 truncate">
                          <span>{roleMeta.shortLabel}</span>
                          <span aria-hidden="true" className="mx-1">·</span>
                          <span className="font-mono tabular-nums">
                            {Math.round(localRot)}°
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* NODE FOOTER STATUS */}
                    <div className="flex items-center justify-between text-[10px] text-neutral-300/85 pt-1 border-t border-white/10">
                      <span className="truncate">
                        {node.kind === 'material'
                          ? 'Material'
                          : node.kind === 'traced-object'
                          ? 'Trazado'
                          : 'Capa'}
                      </span>
                      <span className="font-mono tabular-nums text-neutral-400">
                        Global {Math.round(world?.effectiveRotation ?? 0)}°
                      </span>
                    </div>

                    {/* OUTPUT PORT (BOTTOM) */}
                    <button
                      type="button"
                      data-testid={`node-out-${node.id}`}
                      aria-label={`Conectar salida de ${node.label}`}
                      title={`Conectar salida de ${node.label} hacia un nodo hijo`}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setLinkingFromNodeId(node.id);
                        setWirePointerPos(toBoardCoords(e.clientX, e.clientY));
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setLinkingFromNodeId((prev) => (prev === node.id ? null : node.id));
                      }}
                      className={`absolute -bottom-2.5 left-1/2 -translate-x-1/2 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-transform hover:scale-110 ${
                        linkingFromNodeId === node.id
                          ? 'bg-amber-400 border-white scale-110'
                          : 'bg-emerald-400 border-neutral-950'
                      }`}
                    />
                  </div>
                );
              })}
            </div>
          </div>

          {/* RIGHT INSPECTOR + LIVE FK HIERARCHY PREVIEW */}
          <div className="p-4 shrink-0 lg:shrink lg:overflow-y-auto bg-neutral-950/75 space-y-4">
            {/* MINI LIVE SKELETON / PIVOT PREVIEW */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-semibold text-neutral-200">
                <span>Mapa Espacial y Pivotes</span>
                <button
                  type="button"
                  onClick={() => {
                    onResetAllNodePoses();
                    showToastMsg('Poses de nodos restablecidas');
                  }}
                  className="text-[11px] text-neutral-300 hover:text-white flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  Restablecer
                </button>
              </div>
              <svg
                viewBox={`0 0 ${project.width} ${project.height}`}
                className="w-full h-36 rounded-xl bg-neutral-900 border border-white/15"
              >
                {syncedGraph.links.map((link) => {
                  const pW = worldTransforms[link.fromNodeId];
                  const cW = worldTransforms[link.toNodeId];
                  if (!pW || !cW) return null;
                  return (
                    <line
                      key={link.id}
                      x1={pW.worldPivot.x}
                      y1={pW.worldPivot.y}
                      x2={cW.worldPivot.x}
                      y2={cW.worldPivot.y}
                      stroke="#38bdf8"
                      strokeWidth={Math.max(4, project.width * 0.006)}
                      strokeLinecap="round"
                    />
                  );
                })}
                {syncedGraph.nodes.map((node) => {
                  const w = worldTransforms[node.id];
                  if (!w) return null;
                  const roleMeta = OBJECT_ROLE_MAP[node.role] || OBJECT_ROLE_MAP.custom;
                  const isSel = node.id === selectedNode?.id;
                  return (
                    <g key={node.id}>
                      <circle
                        cx={w.worldPivot.x}
                        cy={w.worldPivot.y}
                        r={isSel ? project.width * 0.022 : project.width * 0.015}
                        fill={isSel ? '#ffffff' : roleMeta.accentHex}
                        stroke="#09090b"
                        strokeWidth={project.width * 0.005}
                      />
                    </g>
                  );
                })}
              </svg>
            </div>

            {selectedNode ? (
              <div className="space-y-4">
                <div className="space-y-2 border-t border-white/10 pt-3">
                  <div className="text-xs font-bold text-white flex items-center justify-between">
                    <span>Propiedades del Nodo</span>
                    <span className="text-[11px] font-mono text-neutral-400">
                      {selectedChildrenLinks.length} hijos
                    </span>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-[11px] text-neutral-400">
                      Nombre del objeto / pieza
                    </label>
                    <input
                      type="text"
                      value={selectedNode.label}
                      onChange={(e) =>
                        handleUpdateNode(selectedNode.id, { label: e.target.value })
                      }
                      className="w-full px-3 py-1.5 rounded-xl bg-neutral-900 border border-white/15 text-xs text-white outline-none focus:border-sky-400"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-[11px] text-neutral-400 mb-1">
                        Rol anatómico
                      </label>
                      <select
                        value={selectedNode.role}
                        onChange={(e) =>
                          handleUpdateNode(selectedNode.id, {
                            role: e.target.value as ObjectNodePartRole,
                          })
                        }
                        className="w-full px-2 py-1.5 rounded-xl bg-neutral-900 border border-white/15 text-xs text-white outline-none"
                      >
                        {OBJECT_ROLE_CATALOG.map((r) => (
                          <option key={r.role} value={r.role} className="bg-neutral-900">
                            {r.shortLabel}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] text-neutral-400 mb-1">
                        Conectar a Padre
                      </label>
                      <select
                        aria-label="Padre jerárquico del nodo"
                        value={selectedParentLink?.fromNodeId || ''}
                        onChange={(e) => {
                          const parentId = e.target.value;
                          if (!parentId) {
                            if (selectedParentLink) {
                              onApplyGraph(
                                removeObjectNodeLink(syncedGraph, selectedParentLink.id)
                              );
                            }
                          } else {
                            handleConnect(parentId, selectedNode.id);
                          }
                        }}
                        className="w-full px-2 py-1.5 rounded-xl bg-neutral-900 border border-white/15 text-xs text-white outline-none"
                      >
                        <option value="" className="bg-neutral-900">
                          Ninguno (Raíz)
                        </option>
                        {syncedGraph.nodes
                          .filter((n) => n.id !== selectedNode.id)
                          .map((n) => (
                            <option key={n.id} value={n.id} className="bg-neutral-900">
                              {n.label}
                            </option>
                          ))}
                      </select>
                    </div>
                  </div>
                </div>

                {/* LIVE FK POSE MANIPULATION (UPDATES REAL CANVAS) */}
                <div className="space-y-2.5 border-t border-white/10 pt-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-white flex items-center gap-1.5">
                      <RotateCw className="w-3.5 h-3.5 text-sky-300" />
                      Probar Movimiento Jerárquico
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateNodePose(
                          selectedNode.layerId,
                          { offsetX: 0, offsetY: 0, rotation: 0, scaleX: 1, scaleY: 1 },
                          true
                        )
                      }
                      className="text-[11px] text-neutral-400 hover:text-white"
                    >
                      Cero
                    </button>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] text-neutral-300 mb-1">
                      <span>Rotación</span>
                      <span className="font-mono tabular-nums">
                        {Math.round(selectedLayerPeg?.rotation ?? 0)}°
                      </span>
                    </div>
                    <input
                      type="range"
                      data-testid="node-pose-rotation-slider"
                      aria-label="Rotación del nodo seleccionado"
                      min={-180}
                      max={180}
                      step={1}
                      value={Math.round(selectedLayerPeg?.rotation ?? 0)}
                      onChange={(e) =>
                        onUpdateNodePose(selectedNode.layerId, {
                          rotation: Number(e.target.value),
                        })
                      }
                      className="w-full studio-slider"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="flex justify-between text-[11px] text-neutral-300 mb-1">
                        <span>Desplaz. X</span>
                        <span className="font-mono tabular-nums">
                          {Math.round(selectedLayerPeg?.offsetX ?? 0)}
                        </span>
                      </div>
                      <input
                        type="range"
                        aria-label="Desplazamiento horizontal del nodo"
                        min={-Math.round(project.width * 0.45)}
                        max={Math.round(project.width * 0.45)}
                        step={2}
                        value={Math.round(selectedLayerPeg?.offsetX ?? 0)}
                        onChange={(e) =>
                          onUpdateNodePose(selectedNode.layerId, {
                            offsetX: Number(e.target.value),
                          })
                        }
                        className="w-full studio-slider"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-neutral-300 mb-1">
                        <span>Desplaz. Y</span>
                        <span className="font-mono tabular-nums">
                          {Math.round(selectedLayerPeg?.offsetY ?? 0)}
                        </span>
                      </div>
                      <input
                        type="range"
                        aria-label="Desplazamiento vertical del nodo"
                        min={-Math.round(project.height * 0.45)}
                        max={Math.round(project.height * 0.45)}
                        step={2}
                        value={Math.round(selectedLayerPeg?.offsetY ?? 0)}
                        onChange={(e) =>
                          onUpdateNodePose(selectedNode.layerId, {
                            offsetY: Number(e.target.value),
                          })
                        }
                        className="w-full studio-slider"
                      />
                    </div>
                  </div>
                </div>

                {/* JOINT PIVOT & INHERITANCE */}
                <div className="space-y-2.5 border-t border-white/10 pt-3">
                  <span className="text-xs font-bold text-white flex items-center gap-1.5">
                    <Move className="w-3.5 h-3.5 text-emerald-300" />
                    Pivote de Articulación
                  </span>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="flex justify-between text-[11px] text-neutral-300 mb-1">
                        <span>Pivote X</span>
                        <span className="font-mono tabular-nums">
                          {Math.round(selectedNode.pivotX)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={project.width}
                        step={2}
                        value={Math.round(selectedNode.pivotX)}
                        onChange={(e) =>
                          handleUpdateNode(selectedNode.id, {
                            pivotX: Number(e.target.value),
                          })
                        }
                        className="w-full studio-slider"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[11px] text-neutral-300 mb-1">
                        <span>Pivote Y</span>
                        <span className="font-mono tabular-nums">
                          {Math.round(selectedNode.pivotY)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={project.height}
                        step={2}
                        value={Math.round(selectedNode.pivotY)}
                        onChange={(e) =>
                          handleUpdateNode(selectedNode.id, {
                            pivotY: Number(e.target.value),
                          })
                        }
                        className="w-full studio-slider"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <label className="flex items-center gap-2 text-neutral-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedNode.followRotation}
                        onChange={(e) =>
                          handleUpdateNode(selectedNode.id, {
                            followRotation: e.target.checked,
                          })
                        }
                        className="accent-sky-400"
                      />
                      <span>Heredar giro</span>
                    </label>
                    <label className="flex items-center gap-2 text-neutral-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedNode.followScale}
                        onChange={(e) =>
                          handleUpdateNode(selectedNode.id, {
                            followScale: e.target.checked,
                          })
                        }
                        className="accent-sky-400"
                      />
                      <span>Heredar escala</span>
                    </label>
                  </div>

                  {selectedParentLink && (
                    <button
                      type="button"
                      onClick={() => {
                        onApplyGraph(
                          removeObjectNodeLink(syncedGraph, selectedParentLink.id)
                        );
                        showToastMsg(`Desvinculado "${selectedNode.label}"`);
                      }}
                      className="w-full py-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 text-xs font-semibold text-neutral-200 flex items-center justify-center gap-1.5"
                    >
                      <Unlink className="w-3.5 h-3.5" />
                      <span>Desconectar del Padre</span>
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="text-xs text-neutral-400 py-8 text-center">
                Selecciona o crea un nodo para configurar sus conexiones y pivote.
              </div>
            )}
          </div>
        </div>

        {/* FOOTER */}
        <div className="px-4 py-3 border-t border-white/10 bg-neutral-950/75 flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] text-neutral-300/80 hidden sm:inline">
            Arrastra desde un puerto verde inferior hacia el puerto superior de otro objeto o usa Auto-Conectar.
          </span>
          <button
            type="button"
            onClick={onClose}
            className="ml-auto px-5 py-2 rounded-xl bg-neutral-200 hover:bg-white text-neutral-950 text-xs font-bold flex items-center gap-1.5 studio-interactive"
          >
            <Check className="w-4 h-4" />
            <span>Aplicar al Lienzo</span>
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
