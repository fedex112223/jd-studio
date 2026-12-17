import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyObjectGraphToProject,
  autoConnectObjectNodes,
  computeHierarchyWorldTransforms,
  extractTracedObjectClusters,
  inferObjectNodeRole,
  removeObjectNodeLink,
  syncGraphWithLayers,
  upsertObjectNodeLink,
  wouldObjectLinkCreateCycle,
} from './objectNodeGraph';
import { CanvasElement, LayerMeta, Project } from '../types/animation';

function makeLayer(id: string, name: string): LayerMeta {
  return {
    id,
    name,
    visible: true,
    opacity: 1,
  };
}

function makeRectEl(id: string, layerId: string, x: number, y: number, w = 80, h = 80): CanvasElement {
  return {
    id,
    layerId,
    type: 'rect',
    x,
    y,
    width: w,
    height: h,
    fill: '#ffffff',
    stroke: '#111111',
    strokeWidth: 2,
    opacity: 1,
  };
}

test('inferObjectNodeRole recognizes Spanish and English anatomy & custom parts', () => {
  assert.equal(inferObjectNodeRole('Cabeza'), 'head');
  assert.equal(inferObjectNodeRole('Torso Principal'), 'torso');
  assert.equal(inferObjectNodeRole('Brazo Izq'), 'arm-l');
  assert.equal(inferObjectNodeRole('Brazo Derecho'), 'arm-r');
  assert.equal(inferObjectNodeRole('Mano Izquierda'), 'hand-l');
  assert.equal(inferObjectNodeRole('Mano D'), 'hand-r');
  assert.equal(inferObjectNodeRole('Pierna Izquierda'), 'leg-l');
  assert.equal(inferObjectNodeRole('Pie Derecho'), 'foot-r');
  assert.equal(inferObjectNodeRole('Espada Láser'), 'prop');
  assert.equal(inferObjectNodeRole('Ala Mágica'), 'tail');
  assert.equal(inferObjectNodeRole('Pieza Libre 01'), 'custom');
});

test('autoConnectObjectNodes builds complete body hierarchy Torso -> Cabeza, Brazos -> Manos, Piernas -> Pies and attaches custom props', () => {
  const layers = [
    makeLayer('l-head', 'Cabeza'),
    makeLayer('l-torso', 'Torso'),
    makeLayer('l-arm-l', 'Brazo Izq'),
    makeLayer('l-hand-l', 'Mano Izq'),
    makeLayer('l-arm-r', 'Brazo Der'),
    makeLayer('l-hand-r', 'Mano Der'),
    makeLayer('l-leg-l', 'Pierna Izq'),
    makeLayer('l-foot-l', 'Pie Izq'),
    makeLayer('l-prop', 'Espada Prop'),
  ];
  const elements: CanvasElement[] = [
    makeRectEl('e1', 'l-head', 490, 120, 100, 100),
    makeRectEl('e2', 'l-torso', 475, 240, 130, 190),
    makeRectEl('e3', 'l-arm-l', 360, 250, 95, 130),
    makeRectEl('e4', 'l-hand-l', 330, 390, 50, 50),
    makeRectEl('e5', 'l-arm-r', 625, 250, 95, 130),
    makeRectEl('e6', 'l-hand-r', 690, 390, 50, 50),
    makeRectEl('e7', 'l-leg-l', 470, 445, 55, 165),
    makeRectEl('e8', 'l-foot-l', 460, 620, 70, 40),
    makeRectEl('e9', 'l-prop', 715, 360, 40, 140),
  ];

  const synced = syncGraphWithLayers(undefined, layers, elements, 1080, 1080);
  const { graph, createdCount } = autoConnectObjectNodes(synced, 1080, 1080);

  assert.equal(createdCount, 8);
  const findLinkTo = (layerId: string) =>
    graph.links.find((l) => l.toNodeId === `node-${layerId}`)?.fromNodeId;

  assert.equal(findLinkTo('l-head'), 'node-l-torso');
  assert.equal(findLinkTo('l-arm-l'), 'node-l-torso');
  assert.equal(findLinkTo('l-hand-l'), 'node-l-arm-l');
  assert.equal(findLinkTo('l-arm-r'), 'node-l-torso');
  assert.equal(findLinkTo('l-hand-r'), 'node-l-arm-r');
  assert.equal(findLinkTo('l-leg-l'), 'node-l-torso');
  assert.equal(findLinkTo('l-foot-l'), 'node-l-leg-l');
  assert.equal(findLinkTo('l-prop'), 'node-l-hand-r');
});

test('upsertObjectNodeLink rejects cycles and replaces previous parent cleanly', () => {
  const layers = [makeLayer('a', 'Torso'), makeLayer('b', 'Brazo Izq'), makeLayer('c', 'Mano Izq')];
  let graph = syncGraphWithLayers(undefined, layers, [], 1080, 1080);

  const r1 = upsertObjectNodeLink(graph, 'node-a', 'node-b');
  assert.equal(r1.error, undefined);
  graph = r1.graph;

  const r2 = upsertObjectNodeLink(graph, 'node-b', 'node-c');
  assert.equal(r2.error, undefined);
  graph = r2.graph;

  assert.equal(wouldObjectLinkCreateCycle(graph.links, 'node-c', 'node-a'), true);

  const cycleAttempt = upsertObjectNodeLink(graph, 'node-c', 'node-a');
  assert.ok(cycleAttempt.error);
  assert.equal(cycleAttempt.graph.links.length, 2);

  // Removing a link clears it cleanly
  graph = removeObjectNodeLink(graph, graph.links[0].id);
  assert.equal(graph.links.length, 1);
});

test('computeHierarchyWorldTransforms propagates parent rotation and offset to linked child pivots', () => {
  const layers = [makeLayer('torso', 'Torso'), makeLayer('head', 'Cabeza')];
  const elements = [
    makeRectEl('e1', 'torso', 490, 300, 100, 160),
    makeRectEl('e2', 'head', 500, 180, 80, 90),
  ];
  let graph = syncGraphWithLayers(undefined, layers, elements, 1080, 1080);
  graph = autoConnectObjectNodes(graph, 1080, 1080).graph;

  const neutral = computeHierarchyWorldTransforms(graph, {}, 1080, 1080);
  const rotated = computeHierarchyWorldTransforms(
    graph,
    {
      torso: { rotation: 90, offsetX: 25, offsetY: 0 },
    },
    1080,
    1080
  );

  assert.equal(rotated['node-head'].effectiveRotation, 90);
  assert.notEqual(
    Math.round(rotated['node-head'].worldPivot.x),
    Math.round(neutral['node-head'].worldPivot.x)
  );
  assert.notEqual(
    Math.round(rotated['node-head'].worldPivot.y),
    Math.round(neutral['node-head'].worldPivot.y)
  );
});

test('extractTracedObjectClusters detects separate drawn objects on one layer and applyObjectGraphToProject syncs LayerMeta.peg', () => {
  const els: CanvasElement[] = [
    makeRectEl('head1', 'sketch', 490, 100, 90, 90),
    makeRectEl('torso1', 'sketch', 475, 250, 120, 160),
    makeRectEl('armL', 'sketch', 340, 260, 80, 120),
    makeRectEl('armR', 'sketch', 660, 260, 80, 120),
  ];
  const clusters = extractTracedObjectClusters(els, 'sketch', 12);
  assert.equal(clusters.length, 4);
  assert.equal(clusters[0].suggestedRole, 'head');

  const proj: Project = {
    id: 'p1',
    name: 'Test',
    mode: 'animation',
    width: 1080,
    height: 1080,
    dpi: 72,
    fps: 12,
    paperColor: '#ffffff',
    updatedAt: 1,
    layers: [makeLayer('torso', 'Torso'), makeLayer('head', 'Cabeza')],
    frames: [{ id: 'f1', elements: [] }],
  };
  const graph = autoConnectObjectNodes(
    syncGraphWithLayers(undefined, proj.layers, [], 1080, 1080),
    1080,
    1080
  ).graph;
  const nextProj = applyObjectGraphToProject(proj, graph);
  assert.equal(nextProj.layers[1].peg?.parentLayerId, 'torso');
  assert.ok(nextProj.objectNodeGraph);
});
