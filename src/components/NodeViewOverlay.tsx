import React, { useRef, useState } from 'react';
import {
  Check,
  Eye,
  EyeOff,
  Layers,
  Plus,
  Scissors,
  Sparkles,
  Sun,
  Trash2,
  Waypoints,
  X,
} from 'lucide-react';
import {
  CompositorNode,
  CompositorNodeKind,
  LayerMeta,
} from '../types/animation';

interface NodeViewOverlayProps {
  open: boolean;
  onClose: () => void;
  layers: LayerMeta[];
  nodes: CompositorNode[];
  activeLayerId: string;
  onChangeNodes: (next: CompositorNode[]) => void;
  onAddPresetNode?: (kind: CompositorNodeKind) => void;
}

const NODE_KIND_META: Record<
  CompositorNodeKind,
  { label: string; badge: string; desc: string }
> = {
  cutter: {
    label: 'Nodo Cutter',
    badge: 'MASK',
    desc: 'Recorta una capa usando otra capa como mate',
  },
  'auto-patch': {
    label: 'Nodo Auto-Patch',
    badge: 'PATCH',
    desc: 'Limpia uniones de Line Art conservando Color Art',
  },
  glow: {
    label: 'Nodo Glow',
    badge: 'GLOW',
    desc: 'Resplandor luminoso exterior con color y radio',
  },
  bloom: {
    label: 'Nodo Bloom',
    badge: 'BLOOM',
    desc: 'Difusión luminosa tipo cámara sobre altas luces',
  },
  tone: {
    label: 'Nodo Tone',
    badge: 'TONE',
    desc: 'Sombra cel direccional recortada dentro de la capa',
  },
  highlight: {
    label: 'Nodo Highlight',
    badge: 'HILITE',
    desc: 'Brillo especular de borde dentro de la capa',
  },
};

export const NodeViewOverlay: React.FC<NodeViewOverlayProps> = ({
  open,
  onClose,
  layers,
  nodes,
  activeLayerId,
  onChangeNodes,
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(
    nodes[0]?.id || null
  );
  const draggingRef = useRef<{
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
  } | null>(null);

  if (!open) return null;

  const createNode = (kind: CompositorNodeKind) => {
    const fallbackMatte =
      layers.find((l) => l.id !== activeLayerId)?.id || layers[0]?.id || activeLayerId;
    const count = nodes.length;
    const newNode: CompositorNode = {
      id: `node-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      kind,
      name: NODE_KIND_META[kind].label,
      targetLayerId: activeLayerId,
      matteLayerId: kind === 'cutter' ? fallbackMatte : undefined,
      enabled: true,
      x: 245 + (count % 3) * 18,
      y: 36 + (count % 5) * 68,
      invertMatte: false,
      color:
        kind === 'tone'
          ? '#1e1b4b'
          : kind === 'highlight'
          ? '#fffbeb'
          : '#e4e4e7',
      radius: kind === 'bloom' ? 18 : kind === 'glow' ? 14 : 4,
      intensity: kind === 'tone' || kind === 'highlight' ? 0.5 : 0.85,
      offsetX: kind === 'highlight' ? -8 : 10,
      offsetY: kind === 'highlight' ? -10 : 12,
    };
    onChangeNodes([...nodes, newNode]);
    setSelectedNodeId(newNode.id);
  };

  const selectedNode = nodes.find((n) => n.id === selectedNodeId) || null;

  const updateNode = (id: string, patch: Partial<CompositorNode>) => {
    onChangeNodes(nodes.map((n) => (n.id === id ? { ...n, ...patch } : n)));
  };

  const deleteNode = (id: string) => {
    onChangeNodes(nodes.filter((n) => n.id !== id));
    if (selectedNodeId === id) setSelectedNodeId(null);
  };

  // Fixed anchor positions for layer inputs (left) & Composite output (right)
  const layerPositions = layers.map((l, idx) => ({
    layer: l,
    x: 22,
    y: 28 + idx * 66,
  }));
  const compX = 505;
  const compY = Math.max(90, 28 + ((layers.length - 1) * 66) / 2);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 backdrop-blur-sm flex items-center justify-center p-2 md:p-5"
      onPointerDown={onClose}
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        onPointerDown={(e) => e.stopPropagation()}
        className="w-full max-w-4xl max-h-[90dvh] frosted-matte border border-white/15 rounded-2xl shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-2 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-neutral-800 border border-neutral-700 flex items-center justify-center text-neutral-200 shrink-0">
              <Waypoints className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h3 className="text-sm font-bold text-white truncate">
                Vista de Nodos (Node View Compositor)
              </h3>
              <p className="text-[11px] text-neutral-400 truncate">
                Cutter, Auto-Patch, Glow, Bloom, Tone y Highlight conectados en tiempo real
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 flex items-center justify-center shrink-0"
            title="Cerrar Vista de Nodos"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Add Node Quick Strip */}
        <div className="px-4 py-2 bg-neutral-950 border-b border-neutral-800 flex items-center gap-1.5 overflow-x-auto shrink-0">
          <span className="text-[11px] font-semibold text-neutral-400 whitespace-nowrap mr-1">
            + Añadir Nodo:
          </span>
          {(
            [
              { kind: 'cutter', label: 'Cutter', icon: Scissors },
              { kind: 'auto-patch', label: 'Auto-Patch', icon: Layers },
              { kind: 'glow', label: 'Glow', icon: Sparkles },
              { kind: 'bloom', label: 'Bloom', icon: Sun },
              { kind: 'tone', label: 'Tone', icon: Sun },
              { kind: 'highlight', label: 'Highlight', icon: Sparkles },
            ] as { kind: CompositorNodeKind; label: string; icon: React.ComponentType<{ className?: string }> }[]
          ).map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.kind}
                type="button"
                onClick={() => createNode(item.kind)}
                className="px-2.5 py-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 text-neutral-200 text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
              >
                <Plus className="w-3 h-3 text-neutral-400" />
                <Icon className="w-3.5 h-3.5 text-neutral-300" />
                {item.label}
              </button>
            );
          })}
        </div>

        {/* Interactive Node Graph + Inspector */}
        <div className="flex-1 grid grid-cols-1 lg:grid-cols-3 min-h-[340px] overflow-hidden">
          {/* Graph Canvas */}
          <div
            className="lg:col-span-2 relative bg-neutral-950 overflow-auto min-h-[300px] border-b lg:border-b-0 lg:border-r border-neutral-800 select-none"
            style={{
              backgroundImage:
                'radial-gradient(circle, rgba(113,113,122,0.28) 1px, transparent 1px)',
              backgroundSize: '20px 20px',
            }}
            onPointerMove={(e) => {
              if (!draggingRef.current) return;
              const d = draggingRef.current;
              const nx = Math.max(150, Math.min(440, d.origX + (e.clientX - d.startX)));
              const ny = Math.max(12, Math.min(340, d.origY + (e.clientY - d.startY)));
              updateNode(d.id, { x: nx, y: ny });
            }}
            onPointerUp={() => {
              draggingRef.current = null;
            }}
          >
            <div className="relative min-w-[650px] min-h-[360px] h-full">
              {/* SVG Wires */}
              <svg className="absolute inset-0 w-full h-full pointer-events-none">
                {layerPositions.map(({ layer, x, y }) => {
                  const layerNodes = nodes.filter((n) => n.targetLayerId === layer.id);
                  if (layerNodes.length === 0) {
                    const x1 = x + 132;
                    const y1 = y + 22;
                    const x2 = compX;
                    const y2 = compY + 24;
                    const mx = (x1 + x2) / 2;
                    return (
                      <path
                        key={`wire-direct-${layer.id}`}
                        d={`M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`}
                        fill="none"
                        stroke="rgba(161,161,170,0.4)"
                        strokeWidth={2}
                      />
                    );
                  }
                  return layerNodes.map((n) => {
                    const lx1 = x + 132;
                    const ly1 = y + 22;
                    const nx1 = n.x;
                    const ny1 = n.y + 24;
                    const mx1 = (lx1 + nx1) / 2;

                    const nx2 = n.x + 156;
                    const ny2 = n.y + 24;
                    const cx2 = compX;
                    const cy2 = compY + 24;
                    const mx2 = (nx2 + cx2) / 2;

                    const mattePos =
                      n.kind === 'cutter' && n.matteLayerId
                        ? layerPositions.find((lp) => lp.layer.id === n.matteLayerId)
                        : null;

                    return (
                      <g key={`wires-${n.id}`}>
                        <path
                          d={`M ${lx1} ${ly1} C ${mx1} ${ly1}, ${mx1} ${ny1}, ${nx1} ${ny1}`}
                          fill="none"
                          stroke={n.enabled ? '#d4d4d8' : '#52525b'}
                          strokeWidth={2.2}
                        />
                        {mattePos && (
                          <path
                            d={`M ${mattePos.x + 132} ${mattePos.y + 28} C ${
                              (mattePos.x + 132 + nx1) / 2
                            } ${mattePos.y + 28}, ${(mattePos.x + 132 + nx1) / 2} ${ny1 + 12}, ${nx1} ${
                              ny1 + 12
                            }`}
                            fill="none"
                            stroke="#a1a1aa"
                            strokeDasharray="4 3"
                            strokeWidth={1.8}
                          />
                        )}
                        <path
                          d={`M ${nx2} ${ny2} C ${mx2} ${ny2}, ${mx2} ${cy2}, ${cx2} ${cy2}`}
                          fill="none"
                          stroke={n.enabled ? '#e4e4e7' : '#52525b'}
                          strokeWidth={2.2}
                        />
                      </g>
                    );
                  });
                })}
              </svg>

              {/* Layer Source Nodes */}
              {layerPositions.map(({ layer, x, y }) => (
                <div
                  key={layer.id}
                  style={{ left: x, top: y }}
                  className={`absolute w-[132px] px-2.5 py-2 rounded-xl border text-left ${
                    layer.id === activeLayerId
                      ? 'bg-neutral-800 border-neutral-400 text-white'
                      : 'bg-neutral-900 border-neutral-700 text-neutral-300'
                  }`}
                >
                  <div className="text-[9px] font-mono uppercase text-neutral-400">Capa</div>
                  <div className="text-xs font-semibold truncate">{layer.name}</div>
                </div>
              ))}

              {/* Draggable Effect / Utility Nodes */}
              {nodes.map((node) => {
                const isSel = selectedNodeId === node.id;
                return (
                  <div
                    key={node.id}
                    style={{ left: node.x, top: node.y }}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setSelectedNodeId(node.id);
                      draggingRef.current = {
                        id: node.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: node.x,
                        origY: node.y,
                      };
                    }}
                    className={`absolute w-[156px] px-2.5 py-2 rounded-xl border cursor-grab active:cursor-grabbing shadow-lg ${
                      isSel
                        ? 'bg-neutral-800 border-neutral-300 text-white'
                        : 'bg-neutral-900 border-neutral-700 text-neutral-200'
                    } ${!node.enabled ? 'opacity-55' : ''}`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-neutral-700 text-neutral-100">
                        {NODE_KIND_META[node.kind].badge}
                      </span>
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={() => updateNode(node.id, { enabled: !node.enabled })}
                        className="text-neutral-300 hover:text-white"
                        title={node.enabled ? 'Desactivar nodo' : 'Activar nodo'}
                      >
                        {node.enabled ? (
                          <Eye className="w-3.5 h-3.5" />
                        ) : (
                          <EyeOff className="w-3.5 h-3.5 text-neutral-500" />
                        )}
                      </button>
                    </div>
                    <div className="text-xs font-semibold truncate mt-1">{node.name}</div>
                  </div>
                );
              })}

              {/* Composite Output Node */}
              <div
                style={{ left: compX, top: compY }}
                className="absolute w-[124px] px-3 py-2.5 rounded-xl bg-neutral-800 border border-neutral-500 text-white shadow-lg"
              >
                <div className="text-[9px] font-mono uppercase text-neutral-400">Salida</div>
                <div className="text-xs font-bold">Composite</div>
              </div>
            </div>
          </div>

          {/* Selected Node Inspector */}
          <div className="p-4 bg-neutral-900 overflow-y-auto space-y-3">
            {!selectedNode ? (
              <div className="text-xs text-neutral-400 space-y-2 py-4">
                <p className="font-semibold text-neutral-200">
                  Inspector de Nodos
                </p>
                <p>
                  Añade un nodo arriba (Cutter, Auto-Patch, Glow, Bloom, Tone o Highlight) o selecciona uno en el grafo para ajustar su conexión y parámetros.
                </p>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">
                      {NODE_KIND_META[selectedNode.kind].label}
                    </div>
                    <div className="text-[10px] text-neutral-400">
                      {NODE_KIND_META[selectedNode.kind].desc}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteNode(selectedNode.id)}
                    className="p-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300"
                    title="Eliminar nodo"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                    Capa destino (Entrada Arte)
                  </label>
                  <select
                    value={selectedNode.targetLayerId}
                    onChange={(e) =>
                      updateNode(selectedNode.id, { targetLayerId: e.target.value })
                    }
                    className="w-full px-2.5 py-2 rounded-xl bg-neutral-950 border border-neutral-700 text-xs text-white"
                  >
                    {layers.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.name}
                      </option>
                    ))}
                  </select>
                </div>

                {selectedNode.kind === 'cutter' && (
                  <>
                    <div>
                      <label className="block text-[11px] font-semibold text-neutral-300 mb-1">
                        Capa Mate / Máscara
                      </label>
                      <select
                        value={selectedNode.matteLayerId || layers[0]?.id || ''}
                        onChange={(e) =>
                          updateNode(selectedNode.id, { matteLayerId: e.target.value })
                        }
                        className="w-full px-2.5 py-2 rounded-xl bg-neutral-950 border border-neutral-700 text-xs text-white"
                      >
                        {layers.map((l) => (
                          <option key={l.id} value={l.id}>
                            {l.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        updateNode(selectedNode.id, {
                          invertMatte: !selectedNode.invertMatte,
                        })
                      }
                      className={`w-full py-2 px-3 rounded-xl text-xs font-semibold border flex items-center justify-between ${
                        selectedNode.invertMatte
                          ? 'bg-neutral-700 border-neutral-400 text-white'
                          : 'bg-neutral-950 border-neutral-800 text-neutral-300'
                      }`}
                    >
                      <span>Invertir Máscara (Recorte Negativo)</span>
                      <span>{selectedNode.invertMatte ? 'ON' : 'OFF'}</span>
                    </button>
                  </>
                )}

                {(selectedNode.kind === 'glow' ||
                  selectedNode.kind === 'tone' ||
                  selectedNode.kind === 'highlight') && (
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold text-neutral-300">
                      Color del nodo
                    </span>
                    <input
                      type="color"
                      value={selectedNode.color || '#ffffff'}
                      onChange={(e) =>
                        updateNode(selectedNode.id, { color: e.target.value })
                      }
                      className="w-10 h-8 rounded bg-neutral-950 border border-neutral-700 cursor-pointer"
                    />
                  </div>
                )}

                {selectedNode.kind !== 'cutter' && selectedNode.kind !== 'auto-patch' && (
                  <>
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-neutral-300">Radio / Suavizado</span>
                        <span className="font-mono text-neutral-100">
                          {selectedNode.radius ?? 10}px
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={40}
                        step={1}
                        value={selectedNode.radius ?? 10}
                        onChange={(e) =>
                          updateNode(selectedNode.id, { radius: Number(e.target.value) })
                        }
                        className="w-full studio-slider"
                      />
                    </div>
                    <div>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-neutral-300">Intensidad</span>
                        <span className="font-mono text-neutral-100">
                          {Math.round((selectedNode.intensity ?? 0.7) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.05}
                        max={1.5}
                        step={0.05}
                        value={selectedNode.intensity ?? 0.7}
                        onChange={(e) =>
                          updateNode(selectedNode.id, {
                            intensity: Number(e.target.value),
                          })
                        }
                        className="w-full studio-slider"
                      />
                    </div>
                  </>
                )}

                {(selectedNode.kind === 'tone' || selectedNode.kind === 'highlight') && (
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <div className="flex justify-between text-[10px] text-neutral-300 mb-1">
                        <span>Desf. X</span>
                        <span>{selectedNode.offsetX ?? 8}</span>
                      </div>
                      <input
                        type="range"
                        min={-30}
                        max={30}
                        value={selectedNode.offsetX ?? 8}
                        onChange={(e) =>
                          updateNode(selectedNode.id, { offsetX: Number(e.target.value) })
                        }
                        className="w-full studio-slider"
                      />
                    </div>
                    <div>
                      <div className="flex justify-between text-[10px] text-neutral-300 mb-1">
                        <span>Desf. Y</span>
                        <span>{selectedNode.offsetY ?? 10}</span>
                      </div>
                      <input
                        type="range"
                        min={-30}
                        max={30}
                        value={selectedNode.offsetY ?? 10}
                        onChange={(e) =>
                          updateNode(selectedNode.id, { offsetY: Number(e.target.value) })
                        }
                        className="w-full studio-slider"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={onClose}
                  className="w-full py-2 rounded-xl bg-neutral-700 hover:bg-neutral-600 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                >
                  <Check className="w-3.5 h-3.5" /> Aplicar y Ver Lienzo
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
