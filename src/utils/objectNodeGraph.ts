import {
  CanvasElement,
  LayerMeta,
  LayerPegTransform,
  MaterialItem,
  ObjectNodeBounds,
  ObjectNodeGraph,
  ObjectNodeItem,
  ObjectNodeKind,
  ObjectNodeLink,
  ObjectNodePartRole,
  Point,
  Project,
} from '../types/animation';

export interface ObjectRoleMeta {
  role: ObjectNodePartRole;
  label: string;
  shortLabel: string;
  accentHex: string;
  defaultJoint: string;
}

export const OBJECT_ROLE_CATALOG: ObjectRoleMeta[] = [
  { role: 'root', label: 'Raíz / Pelvis', shortLabel: 'Raíz', accentHex: '#38bdf8', defaultJoint: 'Centro' },
  { role: 'torso', label: 'Torso / Cuerpo', shortLabel: 'Torso', accentHex: '#22d3ee', defaultJoint: 'Columna' },
  { role: 'neck', label: 'Cuello', shortLabel: 'Cuello', accentHex: '#67e8f9', defaultJoint: 'Cuello' },
  { role: 'head', label: 'Cabeza', shortLabel: 'Cabeza', accentHex: '#a5f3fc', defaultJoint: 'Cuello' },
  { role: 'arm-l', label: 'Brazo Izquierdo', shortLabel: 'Brazo I', accentHex: '#34d399', defaultJoint: 'Hombro Izq.' },
  { role: 'arm-r', label: 'Brazo Derecho', shortLabel: 'Brazo D', accentHex: '#10b981', defaultJoint: 'Hombro Der.' },
  { role: 'hand-l', label: 'Mano Izquierda', shortLabel: 'Mano I', accentHex: '#6ee7b7', defaultJoint: 'Muñeca Izq.' },
  { role: 'hand-r', label: 'Mano Derecha', shortLabel: 'Mano D', accentHex: '#a7f3d0', defaultJoint: 'Muñeca Der.' },
  { role: 'leg-l', label: 'Pierna Izquierda', shortLabel: 'Pierna I', accentHex: '#fbbf24', defaultJoint: 'Cadera Izq.' },
  { role: 'leg-r', label: 'Pierna Derecha', shortLabel: 'Pierna D', accentHex: '#f59e0b', defaultJoint: 'Cadera Der.' },
  { role: 'foot-l', label: 'Pie Izquierdo', shortLabel: 'Pie I', accentHex: '#fcd34d', defaultJoint: 'Tobillo Izq.' },
  { role: 'foot-r', label: 'Pie Derecho', shortLabel: 'Pie D', accentHex: '#fde68a', defaultJoint: 'Tobillo Der.' },
  { role: 'tail', label: 'Cola / Cabello / Capa', shortLabel: 'Cola', accentHex: '#c084fc', defaultJoint: 'Base' },
  { role: 'prop', label: 'Objeto / Accesorio', shortLabel: 'Objeto', accentHex: '#fb7185', defaultJoint: 'Agarre' },
  { role: 'custom', label: 'Pieza Libre', shortLabel: 'Libre', accentHex: '#e2e8f0', defaultJoint: 'Enlace' },
];

export const OBJECT_ROLE_MAP: Record<ObjectNodePartRole, ObjectRoleMeta> = Object.fromEntries(
  OBJECT_ROLE_CATALOG.map((item) => [item.role, item])
) as Record<ObjectNodePartRole, ObjectRoleMeta>;

function normalizeSearchText(input: string): string {
  return (input || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[_-]+/g, ' ')
    .trim();
}

function detectSide(text: string): 'l' | 'r' | null {
  if (/(^|\s)(izq|izquierda|izquierdo|left|l)(\s|$)/.test(text) || text.endsWith(' i')) {
    return 'l';
  }
  if (/(^|\s)(der|derecha|derecho|right|r)(\s|$)/.test(text) || text.endsWith(' d')) {
    return 'r';
  }
  return null;
}

export function inferObjectNodeRole(name: string): ObjectNodePartRole {
  const norm = normalizeSearchText(name);
  if (!norm) return 'custom';
  const side = detectSide(norm);

  if (/\b(raiz|root|pelvis|cadera central|master)\b/.test(norm)) return 'root';
  if (/\b(cuello|neck)\b/.test(norm)) return 'neck';
  if (/\b(cabeza|head|rostro|cara|craneo|face)\b/.test(norm)) return 'head';
  if (/\b(torso|cuerpo|pecho|tronco|body|chest|abdomen)\b/.test(norm)) return 'torso';
  if (/\b(mano|manos|hand|puno|guante|palma)\b/.test(norm)) {
    return side === 'r' ? 'hand-r' : 'hand-l';
  }
  if (/\b(brazo|brazos|arm|antebrazo|hombro|codo|manga)\b/.test(norm)) {
    return side === 'r' ? 'arm-r' : 'arm-l';
  }
  if (/\b(pie|pies|foot|feet|bota|zapato|tenis|calzado|tobillo)\b/.test(norm)) {
    return side === 'r' ? 'foot-r' : 'foot-l';
  }
  if (/\b(pierna|piernas|leg|muslo|rodilla|pantalon)\b/.test(norm)) {
    return side === 'r' ? 'leg-r' : 'leg-l';
  }
  if (/\b(cola|tail|pelo|cabello|hair|capa|cape|ala|wing)\b/.test(norm)) return 'tail';
  if (/\b(espada|arma|prop|objeto|accesorio|varita|escudo|sombrero|mochila)\b/.test(norm)) {
    return 'prop';
  }
  return 'custom';
}

export function getElementBounds(el: CanvasElement): ObjectNodeBounds | null {
  if (el.type === 'erase-mask' || el.isEraser) return null;
  if (el.type === 'path' || el.type === 'fill' || el.type === 'lasso-fill') {
    if (!el.points || el.points.length === 0) {
      if (el.width && el.height) {
        return {
          x: el.x,
          y: el.y,
          width: Math.max(8, Math.abs(el.width)),
          height: Math.max(8, Math.abs(el.height)),
        };
      }
      return null;
    }
    let minX = Infinity;
    let minY = Infinity;
    let maxX = -Infinity;
    let maxY = -Infinity;
    for (const pt of el.points) {
      if (pt.x < minX) minX = pt.x;
      if (pt.y < minY) minY = pt.y;
      if (pt.x > maxX) maxX = pt.x;
      if (pt.y > maxY) maxY = pt.y;
    }
    const pad = Math.max(4, (el.strokeWidth || 4) * 0.6);
    return {
      x: minX - pad,
      y: minY - pad,
      width: Math.max(8, maxX - minX + pad * 2),
      height: Math.max(8, maxY - minY + pad * 2),
    };
  }
  if (
    el.type === 'rect' ||
    el.type === 'circle' ||
    el.type === 'star' ||
    el.type === 'bitmap'
  ) {
    if ((el.type === 'circle' || el.type === 'star') && el.radius && !el.width && !el.height) {
      const r = Math.max(4, Math.abs(el.radius));
      return { x: el.x - r, y: el.y - r, width: r * 2, height: r * 2 };
    }
    const x = el.x ?? 0;
    const y = el.y ?? 0;
    const w = Math.max(8, Math.abs(el.width ?? 40));
    const h = Math.max(8, Math.abs(el.height ?? 40));
    return { x, y, width: w, height: h };
  }
  if (el.type === 'line') {
    const x1 = el.x ?? 0;
    const y1 = el.y ?? 0;
    const x2 = el.endX ?? x1;
    const y2 = el.endY ?? y1;
    const minX = Math.min(x1, x2);
    const minY = Math.min(y1, y2);
    const maxX = Math.max(x1, x2);
    const maxY = Math.max(y1, y2);
    const pad = Math.max(4, (el.strokeWidth || 4) * 0.6);
    return {
      x: minX - pad,
      y: minY - pad,
      width: Math.max(8, maxX - minX + pad * 2),
      height: Math.max(8, maxY - minY + pad * 2),
    };
  }
  return null;
}

export function mergeBounds(a: ObjectNodeBounds, b: ObjectNodeBounds): ObjectNodeBounds {
  const minX = Math.min(a.x, b.x);
  const minY = Math.min(a.y, b.y);
  const maxX = Math.max(a.x + a.width, b.x + b.width);
  const maxY = Math.max(a.y + a.height, b.y + b.height);
  return {
    x: minX,
    y: minY,
    width: Math.max(1, maxX - minX),
    height: Math.max(1, maxY - minY),
  };
}

export function getLayerElementsBounds(
  elements: CanvasElement[],
  layerId: string
): ObjectNodeBounds | undefined {
  let acc: ObjectNodeBounds | null = null;
  for (const el of elements) {
    if (el.layerId !== layerId) continue;
    if (el.type === 'erase-mask' || el.isEraser) continue;
    const b = getElementBounds(el);
    if (!b) continue;
    acc = acc ? mergeBounds(acc, b) : b;
  }
  return acc ?? undefined;
}

export interface TracedObjectCluster {
  clusterId: string;
  suggestedName: string;
  suggestedRole: ObjectNodePartRole;
  elementIds: string[];
  bounds: ObjectNodeBounds;
  center: Point;
}

function boundsExpandedOverlap(a: ObjectNodeBounds, b: ObjectNodeBounds, gap: number): boolean {
  return !(
    a.x + a.width + gap < b.x ||
    b.x + b.width + gap < a.x ||
    a.y + a.height + gap < b.y ||
    b.y + b.height + gap < a.y
  );
}

/**
 * Groups separated drawn strokes/bitmaps/shapes on a layer into independent
 * traced object clusters so a single sketch layer can be split into linked parts.
 */
export function extractTracedObjectClusters(
  elements: CanvasElement[],
  layerId: string,
  mergeGap = 18
): TracedObjectCluster[] {
  const items: { el: CanvasElement; bounds: ObjectNodeBounds }[] = [];
  for (const el of elements) {
    if (el.layerId !== layerId) continue;
    if (el.type === 'erase-mask' || el.isEraser) continue;
    const bounds = getElementBounds(el);
    if (bounds) items.push({ el, bounds });
  }
  if (items.length === 0) return [];

  const n = items.length;
  const visited = new Array<boolean>(n).fill(false);
  const clusters: { elementIds: string[]; bounds: ObjectNodeBounds }[] = [];

  for (let i = 0; i < n; i++) {
    if (visited[i]) continue;
    visited[i] = true;
    const queue = [i];
    const elementIds: string[] = [items[i].el.id];
    let accBounds = items[i].bounds;

    while (queue.length > 0) {
      const curr = queue.shift()!;
      for (let j = 0; j < n; j++) {
        if (visited[j]) continue;
        if (boundsExpandedOverlap(items[curr].bounds, items[j].bounds, mergeGap)) {
          visited[j] = true;
          queue.push(j);
          elementIds.push(items[j].el.id);
          accBounds = mergeBounds(accBounds, items[j].bounds);
        }
      }
    }

    clusters.push({ elementIds, bounds: accBounds });
  }

  // Compute global bounds across clusters to guess intuitive anatomical labels by Y/X position
  let globalBounds = clusters[0].bounds;
  for (let k = 1; k < clusters.length; k++) {
    globalBounds = mergeBounds(globalBounds, clusters[k].bounds);
  }

  const cxGlobal = globalBounds.x + globalBounds.width / 2;
  const topGlobal = globalBounds.y;
  const hGlobal = Math.max(1, globalBounds.height);
  const wGlobal = Math.max(1, globalBounds.width);

  return clusters
    .sort((a, b) => a.bounds.y - b.bounds.y || a.bounds.x - b.bounds.x)
    .map((cluster, idx) => {
      const cx = cluster.bounds.x + cluster.bounds.width / 2;
      const cy = cluster.bounds.y + cluster.bounds.height / 2;
      const relY = (cy - topGlobal) / hGlobal;
      const relX = (cx - cxGlobal) / wGlobal;

      let suggestedRole: ObjectNodePartRole = 'custom';
      let suggestedName = `Objeto Trazado ${idx + 1}`;
      if (clusters.length >= 3) {
        if (relY < 0.28 && Math.abs(relX) < 0.28) {
          suggestedRole = 'head';
          suggestedName = 'Cabeza';
        } else if (relY >= 0.25 && relY <= 0.65 && Math.abs(relX) < 0.22) {
          suggestedRole = 'torso';
          suggestedName = 'Torso';
        } else if (relY >= 0.22 && relY <= 0.62 && relX <= -0.22) {
          suggestedRole = 'arm-l';
          suggestedName = 'Brazo Izq.';
        } else if (relY >= 0.22 && relY <= 0.62 && relX >= 0.22) {
          suggestedRole = 'arm-r';
          suggestedName = 'Brazo Der.';
        } else if (relY > 0.62 && relY <= 0.86 && relX < 0) {
          suggestedRole = 'leg-l';
          suggestedName = 'Pierna Izq.';
        } else if (relY > 0.62 && relY <= 0.86 && relX >= 0) {
          suggestedRole = 'leg-r';
          suggestedName = 'Pierna Der.';
        } else if (relY > 0.86 && relX < 0) {
          suggestedRole = 'foot-l';
          suggestedName = 'Pie Izq.';
        } else if (relY > 0.86 && relX >= 0) {
          suggestedRole = 'foot-r';
          suggestedName = 'Pie Der.';
        }
      }

      return {
        clusterId: `cluster-${idx + 1}`,
        suggestedName,
        suggestedRole,
        elementIds: cluster.elementIds,
        bounds: cluster.bounds,
        center: { x: Math.round(cx), y: Math.round(cy) },
      };
    });
}

const ROLE_CARD_LAYOUT: Record<ObjectNodePartRole, { col: number; row: number }> = {
  root: { col: 1, row: 0 },
  torso: { col: 1, row: 1 },
  neck: { col: 1, row: 0.45 },
  head: { col: 1, row: 0 },
  'arm-l': { col: 0, row: 1.2 },
  'arm-r': { col: 2, row: 1.2 },
  'hand-l': { col: 0, row: 2.2 },
  'hand-r': { col: 2, row: 2.2 },
  'leg-l': { col: 0.55, row: 2.25 },
  'leg-r': { col: 1.45, row: 2.25 },
  'foot-l': { col: 0.55, row: 3.25 },
  'foot-r': { col: 1.45, row: 3.25 },
  tail: { col: 2.55, row: 1.8 },
  prop: { col: 2.55, row: 2.75 },
  custom: { col: 2.55, row: 0.6 },
};

export function getSuggestedNodeCardPosition(
  role: ObjectNodePartRole,
  fallbackIndex: number
): Point {
  const slot = ROLE_CARD_LAYOUT[role];
  if (role !== 'custom' && slot) {
    return {
      x: Math.round(60 + slot.col * 250),
      y: Math.round(48 + slot.row * 140),
    };
  }
  const col = fallbackIndex % 3;
  const row = Math.floor(fallbackIndex / 3);
  return {
    x: 60 + col * 250,
    y: 48 + row * 145,
  };
}

export function createEmptyObjectNodeGraph(): ObjectNodeGraph {
  return {
    version: 1,
    nodes: [],
    links: [],
    updatedAt: Date.now(),
  };
}

export function wouldObjectLinkCreateCycle(
  links: ObjectNodeLink[],
  parentNodeId: string,
  childNodeId: string
): boolean {
  if (!parentNodeId || !childNodeId) return false;
  if (parentNodeId === childNodeId) return true;
  const parentOf = new Map<string, string>();
  for (const link of links) {
    parentOf.set(link.toNodeId, link.fromNodeId);
  }
  let curr: string | undefined = parentNodeId;
  const visited = new Set<string>();
  while (curr && !visited.has(curr)) {
    if (curr === childNodeId) return true;
    visited.add(curr);
    curr = parentOf.get(curr);
  }
  return false;
}

export function upsertObjectNodeLink(
  graph: ObjectNodeGraph,
  fromNodeId: string,
  toNodeId: string,
  jointLabel?: string
): { graph: ObjectNodeGraph; error?: string } {
  if (fromNodeId === toNodeId) {
    return { graph, error: 'Un nodo no puede conectarse consigo mismo' };
  }
  const fromNode = graph.nodes.find((n) => n.id === fromNodeId);
  const toNode = graph.nodes.find((n) => n.id === toNodeId);
  if (!fromNode || !toNode) {
    return { graph, error: 'Nodo origen o destino no encontrado' };
  }
  const withoutOldParent = graph.links.filter((l) => l.toNodeId !== toNodeId);
  if (wouldObjectLinkCreateCycle(withoutOldParent, fromNodeId, toNodeId)) {
    return { graph, error: 'Esa conexión crearía un ciclo jerárquico inválido' };
  }
  const roleMeta = OBJECT_ROLE_MAP[toNode.role];
  const resolvedLabel =
    jointLabel ||
    roleMeta?.defaultJoint ||
    `${fromNode.label} → ${toNode.label}`;
  const newLink: ObjectNodeLink = {
    id: `link-${fromNodeId}-${toNodeId}`,
    fromNodeId,
    toNodeId,
    jointLabel: resolvedLabel,
    strength: 1,
  };
  return {
    graph: {
      ...graph,
      links: [...withoutOldParent, newLink],
      updatedAt: Date.now(),
    },
  };
}

export function removeObjectNodeLink(
  graph: ObjectNodeGraph,
  linkId: string
): ObjectNodeGraph {
  return {
    ...graph,
    links: graph.links.filter((l) => l.id !== linkId),
    updatedAt: Date.now(),
  };
}

/**
 * Computes an anatomical joint anchor between a parent node and child node
 * based on their canvas bounding boxes and anatomical roles.
 */
export function computeJointAnchor(
  parentNode: ObjectNodeItem,
  childNode: ObjectNodeItem,
  canvasW: number,
  canvasH: number
): Point {
  const cb = childNode.bounds;
  const pb = parentNode.bounds;

  if (cb) {
    const cx = cb.x + cb.width / 2;
    const cy = cb.y + cb.height / 2;
    switch (childNode.role) {
      case 'head':
      case 'neck':
        return { x: Math.round(cx), y: Math.round(cb.y + cb.height * 0.92) };
      case 'leg-l':
      case 'leg-r':
      case 'foot-l':
      case 'foot-r':
        return { x: Math.round(cx), y: Math.round(cb.y + cb.height * 0.1) };
      case 'arm-l':
      case 'hand-l':
        return {
          x: Math.round(cb.x + cb.width * 0.85),
          y: Math.round(cb.y + cb.height * 0.2),
        };
      case 'arm-r':
      case 'hand-r':
        return {
          x: Math.round(cb.x + cb.width * 0.15),
          y: Math.round(cb.y + cb.height * 0.2),
        };
      default: {
        if (pb) {
          const px = pb.x + pb.width / 2;
          const py = pb.y + pb.height / 2;
          return {
            x: Math.round((cx * 0.72 + px * 0.28)),
            y: Math.round((cy * 0.72 + py * 0.28)),
          };
        }
        return { x: Math.round(cx), y: Math.round(cy) };
      }
    }
  }

  return {
    x: Math.round(childNode.pivotX || canvasW / 2),
    y: Math.round(childNode.pivotY || canvasH / 2),
  };
}

export function syncGraphWithLayers(
  existing: ObjectNodeGraph | undefined,
  layers: LayerMeta[],
  elements: CanvasElement[],
  canvasW: number,
  canvasH: number,
  materials: MaterialItem[] = []
): ObjectNodeGraph {
  const prevNodes = existing?.nodes || [];
  const prevByLayer = new Map<string, ObjectNodeItem>();
  for (const n of prevNodes) {
    prevByLayer.set(n.layerId, n);
  }
  const matById = new Map<string, MaterialItem>();
  for (const m of materials) matById.set(m.id, m);

  const nodes: ObjectNodeItem[] = layers.map((layer, idx) => {
    const prev = prevByLayer.get(layer.id);
    const bounds = getLayerElementsBounds(elements, layer.id);
    const role = prev?.role || inferObjectNodeRole(layer.name);
    const defaultPos = getSuggestedNodeCardPosition(role, idx);
    const firstBitmap = elements.find(
      (el) => el.layerId === layer.id && el.type === 'bitmap' && el.dataUrl
    );
    const matchedMat = prev?.materialId ? matById.get(prev.materialId) : undefined;
    const pivotX =
      layer.peg?.pivotX ??
      prev?.pivotX ??
      (bounds ? Math.round(bounds.x + bounds.width / 2) : Math.round(canvasW / 2));
    const pivotY =
      layer.peg?.pivotY ??
      prev?.pivotY ??
      (bounds ? Math.round(bounds.y + bounds.height / 2) : Math.round(canvasH / 2));

    const inferredKind: ObjectNodeKind =
      prev?.kind || (matchedMat || firstBitmap ? 'material' : 'layer');

    return {
      id: prev?.id || `node-${layer.id}`,
      label: prev?.label || layer.name,
      kind: inferredKind,
      role,
      layerId: layer.id,
      materialId: prev?.materialId,
      thumbnailUrl: prev?.thumbnailUrl || matchedMat?.dataUrl || firstBitmap?.dataUrl,
      x: prev?.x ?? defaultPos.x,
      y: prev?.y ?? defaultPos.y,
      pivotX,
      pivotY,
      bounds,
      followRotation: prev?.followRotation ?? true,
      followScale: prev?.followScale ?? true,
      angleMin: prev?.angleMin ?? -180,
      angleMax: prev?.angleMax ?? 180,
      springWeight: prev?.springWeight ?? 0.2,
      customTypeLabel: prev?.customTypeLabel,
    };
  });

  const nodeById = new Map<string, ObjectNodeItem>();
  const nodeByLayerId = new Map<string, ObjectNodeItem>();
  for (const n of nodes) {
    nodeById.set(n.id, n);
    nodeByLayerId.set(n.layerId, n);
  }

  // Merge existing graph links + layer.peg.parentLayerId links without duplicates or cycles
  const linkByChild = new Map<string, ObjectNodeLink>();
  for (const link of existing?.links || []) {
    if (nodeById.has(link.fromNodeId) && nodeById.has(link.toNodeId)) {
      linkByChild.set(link.toNodeId, link);
    }
  }
  for (const layer of layers) {
    const pLayerId = layer.peg?.parentLayerId;
    if (!pLayerId) continue;
    const childNode = nodeByLayerId.get(layer.id);
    const parentNode = nodeByLayerId.get(pLayerId);
    if (childNode && parentNode && !linkByChild.has(childNode.id)) {
      const candidateLinks = Array.from(linkByChild.values());
      if (!wouldObjectLinkCreateCycle(candidateLinks, parentNode.id, childNode.id)) {
        linkByChild.set(childNode.id, {
          id: `link-${parentNode.id}-${childNode.id}`,
          fromNodeId: parentNode.id,
          toNodeId: childNode.id,
          jointLabel: OBJECT_ROLE_MAP[childNode.role]?.defaultJoint || 'Enlace',
          strength: 1,
        });
      }
    }
  }

  return {
    version: 1,
    nodes,
    links: Array.from(linkByChild.values()),
    updatedAt: existing?.updatedAt || Date.now(),
  };
}

/**
 * Automatically wires nodes cleanly using anatomical role grammar
 * (`Raíz -> Torso -> Cuello/Cabeza, Brazos -> Manos, Piernas -> Pies`)
 * and falls back to nearest spatial parent for custom / prop nodes.
 */
export function autoConnectObjectNodes(
  graph: ObjectNodeGraph,
  canvasW = 1080,
  canvasH = 1080
): { graph: ObjectNodeGraph; createdCount: number; summary: string[] } {
  const nodes = graph.nodes.map((n) => ({ ...n }));
  const findByRole = (role: ObjectNodePartRole): ObjectNodeItem | undefined =>
    nodes.find((n) => n.role === role);

  const rootNode = findByRole('root');
  const torsoNode = findByRole('torso');
  const neckNode = findByRole('neck');
  const headNode = findByRole('head');
  const armL = findByRole('arm-l');
  const armR = findByRole('arm-r');
  const handL = findByRole('hand-l');
  const handR = findByRole('hand-r');
  const legL = findByRole('leg-l');
  const legR = findByRole('leg-r');
  const footL = findByRole('foot-l');
  const footR = findByRole('foot-r');
  const tailNode = findByRole('tail');

  const anchorParent = torsoNode || rootNode || headNode || nodes[0];
  let links: ObjectNodeLink[] = [];
  const summary: string[] = [];

  const tryWire = (parent: ObjectNodeItem | undefined, child: ObjectNodeItem | undefined, label?: string) => {
    if (!parent || !child || parent.id === child.id) return;
    if (wouldObjectLinkCreateCycle(links, parent.id, child.id)) return;
    if (links.some((l) => l.toNodeId === child.id)) return;
    links = [
      ...links,
      {
        id: `link-${parent.id}-${child.id}`,
        fromNodeId: parent.id,
        toNodeId: child.id,
        jointLabel: label || OBJECT_ROLE_MAP[child.role]?.defaultJoint || 'Enlace',
        strength: 1,
      },
    ];
    const anchor = computeJointAnchor(parent, child, canvasW, canvasH);
    child.pivotX = anchor.x;
    child.pivotY = anchor.y;
    summary.push(`${parent.label} → ${child.label}`);
  };

  if (rootNode && torsoNode) tryWire(rootNode, torsoNode, 'Cadera');
  if (torsoNode && neckNode) {
    tryWire(torsoNode, neckNode, 'Base Cuello');
    if (headNode) tryWire(neckNode, headNode, 'Cabeza');
  } else if (headNode && (torsoNode || rootNode)) {
    tryWire(torsoNode || rootNode, headNode, 'Cuello');
  }

  tryWire(torsoNode || rootNode, armL, 'Hombro Izq.');
  tryWire(armL || torsoNode || rootNode, handL, 'Muñeca Izq.');
  tryWire(torsoNode || rootNode, armR, 'Hombro Der.');
  tryWire(armR || torsoNode || rootNode, handR, 'Muñeca Der.');
  tryWire(torsoNode || rootNode, legL, 'Cadera Izq.');
  tryWire(legL || torsoNode || rootNode, footL, 'Tobillo Izq.');
  tryWire(torsoNode || rootNode, legR, 'Cadera Der.');
  tryWire(legR || torsoNode || rootNode, footR, 'Tobillo Der.');
  tryWire(torsoNode || rootNode || headNode, tailNode, 'Anclaje');

  // Attach props / custom nodes to nearest valid parent (preferring hand for props or spatial nearest)
  const centerOf = (n: ObjectNodeItem): Point =>
    n.bounds
      ? { x: n.bounds.x + n.bounds.width / 2, y: n.bounds.y + n.bounds.height / 2 }
      : { x: n.pivotX, y: n.pivotY };

  const connectedSet = new Set<string>(links.map((l) => l.toNodeId));
  if (anchorParent) connectedSet.add(anchorParent.id);

  for (const node of nodes) {
    if (node.id === anchorParent?.id || connectedSet.has(node.id)) continue;

    if (node.role === 'prop') {
      const holder = handR || handL || armR || armL || anchorParent;
      if (holder) {
        tryWire(holder, node, 'Agarre');
        connectedSet.add(node.id);
        continue;
      }
    }

    // Spatial nearest already-connected node (or anchorParent)
    const cNode = centerOf(node);
    let bestParent = anchorParent;
    let bestDist = Infinity;
    for (const candidate of nodes) {
      if (candidate.id === node.id) continue;
      if (wouldObjectLinkCreateCycle(links, candidate.id, node.id)) continue;
      const cCand = centerOf(candidate);
      const dist = Math.hypot(cNode.x - cCand.x, cNode.y - cCand.y);
      const roleBoost =
        candidate.id === anchorParent?.id ? 0.85 : candidate.role === 'custom' ? 1.15 : 1.0;
      if (dist * roleBoost < bestDist) {
        bestDist = dist * roleBoost;
        bestParent = candidate;
      }
    }
    if (bestParent) {
      tryWire(bestParent, node, 'Enlace Auto');
      connectedSet.add(node.id);
    }
  }

  // Reposition cards tidily in tree order so the user sees a crisp diagram
  const arrangedNodes = arrangeGraphNodesAsTree(nodes, links);

  return {
    graph: {
      version: 1,
      nodes: arrangedNodes,
      links,
      updatedAt: Date.now(),
    },
    createdCount: links.length,
    summary,
  };
}

export function arrangeGraphNodesAsTree(
  nodes: ObjectNodeItem[],
  links: ObjectNodeLink[]
): ObjectNodeItem[] {
  const childrenMap = new Map<string, string[]>();
  const parentMap = new Map<string, string>();
  for (const link of links) {
    parentMap.set(link.toNodeId, link.fromNodeId);
    const list = childrenMap.get(link.fromNodeId) || [];
    list.push(link.toNodeId);
    childrenMap.set(link.fromNodeId, list);
  }

  const roots = nodes.filter((n) => !parentMap.has(n.id));
  if (roots.length === 0) return nodes;

  const nodeMap = new Map(nodes.map((n) => [n.id, { ...n }]));
  const depthMap = new Map<string, number>();
  const levels = new Map<number, string[]>();

  const queue: { id: string; depth: number }[] = roots.map((r) => ({ id: r.id, depth: 0 }));
  const visited = new Set<string>();

  while (queue.length > 0) {
    const { id, depth } = queue.shift()!;
    if (visited.has(id)) continue;
    visited.add(id);
    depthMap.set(id, depth);
    const row = levels.get(depth) || [];
    row.push(id);
    levels.set(depth, row);
    for (const childId of childrenMap.get(id) || []) {
      queue.push({ id: childId, depth: depth + 1 });
    }
  }

  // Ensure any isolated nodes still sit cleanly
  for (const n of nodes) {
    if (!visited.has(n.id)) {
      const row = levels.get(0) || [];
      row.push(n.id);
      levels.set(0, row);
    }
  }

  const maxPerRow = Math.max(...Array.from(levels.values()).map((r) => r.length), 1);
  const spacing = 196;
  const canvasCenterX = Math.max(390, ((maxPerRow - 1) * spacing) / 2 + 120);

  for (const [depth, rowIds] of levels.entries()) {
    const totalW = (rowIds.length - 1) * spacing;
    rowIds.forEach((id, idx) => {
      const node = nodeMap.get(id);
      if (!node) return;
      node.x = Math.max(24, Math.round(canvasCenterX - totalW / 2 + idx * spacing - 92));
      node.y = Math.round(36 + depth * 144);
    });
  }

  return nodes.map((n) => nodeMap.get(n.id) || n);
}

export type AffineMatrix2D = [number, number, number, number, number, number];

function mulMatrix(m1: AffineMatrix2D, m2: AffineMatrix2D): AffineMatrix2D {
  return [
    m1[0] * m2[0] + m1[2] * m2[1],
    m1[1] * m2[0] + m1[3] * m2[1],
    m1[0] * m2[2] + m1[2] * m2[3],
    m1[1] * m2[2] + m1[3] * m2[3],
    m1[0] * m2[4] + m1[2] * m2[5] + m1[4],
    m1[1] * m2[4] + m1[3] * m2[5] + m1[5],
  ];
}

function applyPoint(m: AffineMatrix2D, x: number, y: number): Point {
  return {
    x: m[0] * x + m[2] * y + m[4],
    y: m[1] * x + m[3] * y + m[5],
  };
}

export interface NodeWorldTransformResult {
  nodeId: string;
  layerId: string;
  matrix: AffineMatrix2D;
  worldPivot: Point;
  effectiveRotation: number;
}

/**
 * Pure FK transform evaluator for unit verification & live preview inside the Node Connector modal.
 */
export function computeHierarchyWorldTransforms(
  graph: ObjectNodeGraph,
  pegLookup: Record<string, Partial<LayerPegTransform> | undefined>,
  canvasW = 1080,
  canvasH = 1080
): Record<string, NodeWorldTransformResult> {
  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
  const parentLinkByChild = new Map<string, ObjectNodeLink>();
  for (const link of graph.links) {
    parentLinkByChild.set(link.toNodeId, link);
  }

  const results: Record<string, NodeWorldTransformResult> = {};

  const resolve = (nodeId: string, stack = new Set<string>()): NodeWorldTransformResult | null => {
    if (results[nodeId]) return results[nodeId];
    if (stack.has(nodeId)) return null;
    const node = nodeMap.get(nodeId);
    if (!node) return null;
    stack.add(nodeId);

    const pLink = parentLinkByChild.get(nodeId);
    const parentRes = pLink ? resolve(pLink.fromNodeId, stack) : null;
    const parentMat: AffineMatrix2D = parentRes
      ? [
          node.followScale ? parentRes.matrix[0] : parentRes.matrix[0] / (Math.hypot(parentRes.matrix[0], parentRes.matrix[1]) || 1),
          node.followScale ? parentRes.matrix[1] : parentRes.matrix[1] / (Math.hypot(parentRes.matrix[0], parentRes.matrix[1]) || 1),
          node.followScale ? parentRes.matrix[2] : parentRes.matrix[2] / (Math.hypot(parentRes.matrix[2], parentRes.matrix[3]) || 1),
          node.followScale ? parentRes.matrix[3] : parentRes.matrix[3] / (Math.hypot(parentRes.matrix[2], parentRes.matrix[3]) || 1),
          parentRes.matrix[4],
          parentRes.matrix[5],
        ]
      : [1, 0, 0, 1, 0, 0];

    const peg = pegLookup[node.layerId];
    const rawRot = peg?.rotation ?? 0;
    const rot = Math.max(node.angleMin, Math.min(node.angleMax, rawRot));
    const sx = peg?.scaleX ?? 1;
    const sy = peg?.scaleY ?? 1;
    const ox = peg?.offsetX ?? 0;
    const oy = peg?.offsetY ?? 0;
    const pivX = peg?.pivotX ?? node.pivotX ?? canvasW / 2;
    const pivY = peg?.pivotY ?? node.pivotY ?? canvasH / 2;

    const rad = (rot * Math.PI) / 180;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    const a = cos * sx;
    const b = sin * sx;
    const c = -sin * sy;
    const d = cos * sy;
    const localMat: AffineMatrix2D = [
      a,
      b,
      c,
      d,
      pivX + ox - (a * pivX + c * pivY),
      pivY + oy - (b * pivX + d * pivY),
    ];

    const combinedBase: AffineMatrix2D = node.followRotation
      ? parentMat
      : [1, 0, 0, 1, parentMat[4], parentMat[5]];
    const worldMat = mulMatrix(combinedBase, localMat);
    const worldPivot = applyPoint(worldMat, pivX, pivY);

    const out: NodeWorldTransformResult = {
      nodeId,
      layerId: node.layerId,
      matrix: worldMat,
      worldPivot,
      effectiveRotation: rot + (node.followRotation && parentRes ? parentRes.effectiveRotation : 0),
    };
    results[nodeId] = out;
    return out;
  };

  for (const n of graph.nodes) {
    resolve(n.id);
  }
  return results;
}

/**
 * Syncs ObjectNodeGraph links and joint pivots back into real Studio LayerMeta.peg
 * hierarchy so the canvas renderer and frame animation obey all node connections.
 */
export function applyObjectGraphToProject(
  project: Project,
  graph: ObjectNodeGraph
): Project {
  const nodeByLayerId = new Map<string, ObjectNodeItem>();
  const nodeById = new Map<string, ObjectNodeItem>();
  for (const node of graph.nodes) {
    nodeById.set(node.id, node);
    nodeByLayerId.set(node.layerId, node);
  }

  const parentLayerOfChildLayer = new Map<string, string>();
  for (const link of graph.links) {
    const parentNode = nodeById.get(link.fromNodeId);
    const childNode = nodeById.get(link.toNodeId);
    if (parentNode && childNode && parentNode.layerId !== childNode.layerId) {
      parentLayerOfChildLayer.set(childNode.layerId, parentNode.layerId);
    }
  }

  const nextLayers: LayerMeta[] = project.layers.map((layer) => {
    const node = nodeByLayerId.get(layer.id);
    const parentLayerId = parentLayerOfChildLayer.get(layer.id) ?? null;
    const prevPeg: LayerPegTransform = layer.peg || {
      parentLayerId: null,
      offsetX: 0,
      offsetY: 0,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
    };
    return {
      ...layer,
      name: node?.label?.trim() ? node.label : layer.name,
      peg: {
        ...prevPeg,
        parentLayerId,
        pivotX: node?.pivotX ?? prevPeg.pivotX,
        pivotY: node?.pivotY ?? prevPeg.pivotY,
      },
    };
  });

  return {
    ...project,
    layers: nextLayers,
    objectNodeGraph: {
      ...graph,
      updatedAt: Date.now(),
    },
    updatedAt: Date.now(),
  };
}
