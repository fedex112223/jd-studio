import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeElementsBounds,
  computeProportionalFitSize,
  replaceLayerMaterial,
} from './materialManager';
import { MaterialItem, Project } from '../types/animation';

function makeProject(elements: Project['frames'][number]['elements'], extraFrames = 0): Project {
  const frames: Project['frames'] = [
    { id: 'f1', elements },
    ...Array.from({ length: extraFrames }, (_, i) => ({
      id: `f${i + 2}`,
      elements: [],
    })),
  ];
  return {
    id: 'p1',
    name: 'Test',
    mode: 'animation',
    width: 1200,
    height: 900,
    dpi: 150,
    fps: 12,
    paperColor: '#ffffff',
    layers: [{ id: 'layer1', name: 'Ojos', visible: true, locked: false, opacity: 1, blendMode: 'source-over' }],
    frames,
    updatedAt: 1,
  };
}

function makeMaterial(id: string, width: number, height: number, dataUrl = 'data:image/png;base64,FULLRES'): MaterialItem {
  return {
    id,
    name: `Material ${id}`,
    category: 'Ojos',
    dataUrl,
    width,
    height,
    createdAt: 1,
  };
}

test('computeProportionalFitSize fits huge replacement materials strictly inside current bounds without 1:1 fallback', () => {
  const fitted = computeProportionalFitSize(4000, 4000, 80, 60);
  assert.deepEqual(fitted, { width: 60, height: 60 });

  const fittedWide = computeProportionalFitSize(2400, 600, 100, 100);
  assert.deepEqual(fittedWide, { width: 100, height: 25 });
});

test('computeProportionalFitSize scales up tiny replacement materials proportionally without 1:1 fallback', () => {
  const fitted = computeProportionalFitSize(16, 8, 640, 480);
  assert.deepEqual(fitted, { width: 640, height: 320 });
});

test('replaceLayerMaterial keeps huge material proportional, centered, full-res, and never giant', () => {
  const project = makeProject([
    {
      id: 'old-eye',
      layerId: 'layer1',
      type: 'bitmap',
      x: 200,
      y: 150,
      width: 120,
      height: 80,
      dataUrl: 'data:image/png;base64,OLD',
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 0.85,
    },
  ]);

  const hugeMat = makeMaterial('huge', 3600, 1800, 'data:image/png;base64,HUGE_FULLRES');
  const { nextProject } = replaceLayerMaterial({
    project,
    targetFrameIndices: [0],
    layerId: 'layer1',
    newMaterial: hugeMat,
    preserveBoundsScale: true,
    referenceFrameIndex: 0,
  });

  const el = nextProject.frames[0].elements[0];
  assert.equal(el.width, 120);
  assert.equal(el.height, 60);
  assert.equal(el.x + el.width! / 2, 260);
  assert.equal(el.y + el.height! / 2, 190);
  assert.equal(el.dataUrl, 'data:image/png;base64,HUGE_FULLRES');
  assert.equal(el.opacity, 0.85);
});

test('replaceLayerMaterial honors actualSourceSize over stale metadata dimensions', () => {
  const project = makeProject([
    {
      id: 'old-mouth',
      layerId: 'layer1',
      type: 'bitmap',
      x: 300,
      y: 300,
      width: 150,
      height: 150,
      dataUrl: 'data:image/png;base64,OLD',
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
    },
  ]);

  const staleMat = makeMaterial('stale', 512, 512);
  const { nextProject } = replaceLayerMaterial({
    project,
    targetFrameIndices: [0],
    layerId: 'layer1',
    newMaterial: staleMat,
    preserveBoundsScale: true,
    actualSourceSize: { width: 1200, height: 400 },
  });

  const el = nextProject.frames[0].elements[0];
  assert.equal(el.width, 150);
  assert.equal(el.height, 50);
});

test('computeElementsBounds handles fill elements and strokeWidth padding accurately', () => {
  const fillBounds = computeElementsBounds([
    {
      id: 'fill1',
      layerId: 'layer1',
      type: 'fill',
      x: 50,
      y: 60,
      width: 100,
      height: 40,
      fill: '#ff0000',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
    },
  ]);
  assert.deepEqual(fillBounds, {
    minX: 50,
    minY: 60,
    maxX: 150,
    maxY: 100,
    width: 100,
    height: 40,
    cx: 100,
    cy: 80,
  });

  const strokeBounds = computeElementsBounds([
    {
      id: 's1',
      layerId: 'layer1',
      type: 'path',
      x: 0,
      y: 0,
      points: [
        { x: 100, y: 100 },
        { x: 180, y: 120 },
      ],
      fill: 'transparent',
      stroke: '#000',
      strokeWidth: 20,
      opacity: 1,
    },
  ]);
  assert.deepEqual(strokeBounds, {
    minX: 90,
    minY: 90,
    maxX: 190,
    maxY: 130,
    width: 100,
    height: 40,
    cx: 140,
    cy: 110,
  });
});

test('replaceLayerMaterial uses reference frame bounds for empty secondary frames and caps empty layers', () => {
  const project = makeProject(
    [
      {
        id: 'old-obj',
        layerId: 'layer1',
        type: 'bitmap',
        x: 100,
        y: 200,
        width: 90,
        height: 90,
        fill: 'transparent',
        stroke: 'transparent',
        strokeWidth: 0,
        opacity: 1,
      },
    ],
    1
  );

  const hugeMat = makeMaterial('huge2', 3000, 1500);
  const { nextProject } = replaceLayerMaterial({
    project,
    targetFrameIndices: [0, 1],
    layerId: 'layer1',
    newMaterial: hugeMat,
    referenceFrameIndex: 0,
  });

  assert.equal(nextProject.frames[1].elements[0].width, 90);
  assert.equal(nextProject.frames[1].elements[0].height, 45);
  assert.equal(nextProject.frames[1].elements[0].x + 45, 145);

  const emptyProject = makeProject([]);
  const { nextProject: emptyNext } = replaceLayerMaterial({
    project: emptyProject,
    targetFrameIndices: [0],
    layerId: 'layer1',
    newMaterial: makeMaterial('giant-empty', 4000, 2000),
  });
  const elEmpty = emptyNext.frames[0].elements[0];
  assert.equal(elEmpty.width, 405);
  assert.equal(elEmpty.height, 203);
});

test('replaceLayerMaterial preserves size across repeated swaps of mouths and eyes with varying aspect ratios (zero shrinking)', () => {
  let proj = makeProject([
    {
      id: 'initial-mouth',
      layerId: 'layer1',
      type: 'bitmap',
      x: 400,
      y: 350,
      width: 140,
      height: 50,
      dataUrl: 'data:image/png;base64,M0',
      fill: 'transparent',
      stroke: 'transparent',
      strokeWidth: 0,
      opacity: 1,
    },
  ]);

  // Simulate 10 sequential expression swaps during rigging (closed smile -> round O -> wide grin -> tall shock -> back to initial)
  const sequence: Array<{ w: number; h: number }> = [
    { w: 200, h: 200 }, // 1:1 open "O"
    { w: 360, h: 120 }, // 3:1 wide grin
    { w: 120, h: 180 }, // 2:3 tall surprise
    { w: 280, h: 70 },  // 4:1 flat smile
    { w: 220, h: 220 }, // 1:1
    { w: 140, h: 50 },  // exact original aspect returned!
  ];

  for (let i = 0; i < sequence.length; i++) {
    const s = sequence[i];
    const res = replaceLayerMaterial({
      project: proj,
      targetFrameIndices: [0],
      layerId: 'layer1',
      newMaterial: makeMaterial(`m-${i}`, s.w, s.h, `data:image/png;base64,M${i}`),
      preserveBoundsScale: true,
      referenceFrameIndex: 0,
      actualSourceSize: { width: s.w, height: s.h },
    });
    proj = res.nextProject;
    const replaced = proj.frames[0].elements[0];
    // Major visual span must stay equal to original 140px with zero monotonic collapse!
    assert.equal(Math.max(replaced.width!, replaced.height!), 140);
  }

  // After 6 aspect-changing swaps, returning to 140x50 restores exact 140x50 dimensions and center!
  const finalEl = proj.frames[0].elements[0];
  assert.equal(finalEl.width, 140);
  assert.equal(finalEl.height, 50);
  assert.equal(finalEl.x + finalEl.width! / 2, 470);
  assert.equal(finalEl.y + finalEl.height! / 2, 375);

  // Manual resize between swaps updates the slot span cleanly
  proj.frames[0].elements[0] = {
    ...finalEl,
    width: 210,
    height: 75,
  };
  const afterManualResize = replaceLayerMaterial({
    project: proj,
    targetFrameIndices: [0],
    layerId: 'layer1',
    newMaterial: makeMaterial('resized', 300, 300),
    preserveBoundsScale: true,
    referenceFrameIndex: 0,
    actualSourceSize: { width: 300, height: 300 },
  });
  const resizedEl = afterManualResize.nextProject.frames[0].elements[0];
  assert.equal(resizedEl.width, 210);
  assert.equal(resizedEl.height, 210);
});

