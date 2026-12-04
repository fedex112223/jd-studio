import * as THREE from 'three';
import {
  BodyPresetId,
  BoneNode,
  ThreeDJointId,
  ThreeDRegionProportions,
  ThreeDRenderStyle,
  ThreeDSculptMode,
} from '../types/animation';

export interface ThreeDJointMeta {
  id: string;
  standardId?: ThreeDJointId;
  label: string;
  bone: THREE.Bone;
  restQuaternion: THREE.Quaternion;
  restPosition: THREE.Vector3;
  worldRestPos: THREE.Vector3;
}

export interface ThreeDZoneWeights {
  head: Float32Array;
  chest: Float32Array;
  waist: Float32Array;
  arms: Float32Array;
  legs: Float32Array;
}

export interface EditableMeshEntry {
  mesh: THREE.Mesh;
  basePositions: Float32Array;
  sculptOffsets: Float32Array;
  zoneWeights: ThreeDZoneWeights;
  originalMaterial: THREE.Material | THREE.Material[];
}

export interface Character3DRigContext {
  root: THREE.Group;
  formatLabel: string;
  modelName: string;
  detectionSummary: string;
  detectionSource: 'procedural' | 'embedded-skeleton' | 'auto-rigged-3d' | 'mocap-bvh';
  confidence: number;
  bones: THREE.Bone[];
  joints: ThreeDJointMeta[];
  jointByStandardId: Partial<Record<ThreeDJointId, ThreeDJointMeta>>;
  editableMeshes: EditableMeshEntry[];
  animations: THREE.AnimationClip[];
  boundingHeight: number;
}

export const THREE_D_JOINT_LABELS: Record<ThreeDJointId, string> = {
  hip: 'Cadera (Raíz)',
  spine: 'Columna',
  chest: 'Pecho / Torso',
  neck: 'Cuello',
  head: 'Cabeza',
  lShoulder: 'Hombro Izq',
  lElbow: 'Codo Izq',
  lHand: 'Mano Izq',
  rShoulder: 'Hombro Der',
  rElbow: 'Codo Der',
  rHand: 'Mano Der',
  lHip: 'Muslo Izq',
  lKnee: 'Rodilla Izq',
  lFoot: 'Pie Izq',
  rHip: 'Muslo Der',
  rKnee: 'Rodilla Der',
  rFoot: 'Pie Der',
};

export const DEFAULT_3D_PROPORTIONS: ThreeDRegionProportions = {
  headScale: 1,
  chestWidth: 1,
  waistWidth: 1,
  armThickness: 1,
  legThickness: 1,
  heightScale: 1,
};

export const SUPPORTED_3D_EXTENSIONS = [
  '.glb',
  '.gltf',
  '.vrm',
  '.fbx',
  '.obj',
  '.mtl',
  '.dae',
  '.stl',
  '.ply',
  '.3ds',
  '.3mf',
  '.amf',
  '.bvh',
  '.wrl',
  '.vrml',
  '.pcd',
  '.xyz',
  '.vtk',
  '.vtp',
  '.lwo',
  '.md2',
  '.vox',
  '.usd',
  '.usda',
  '.usdc',
  '.usdz',
  '.svg',
  '.gcode',
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function distPointToSegment3D(
  px: number,
  py: number,
  pz: number,
  ax: number,
  ay: number,
  az: number,
  bx: number,
  by: number,
  bz: number
): number {
  const vx = bx - ax;
  const vy = by - ay;
  const vz = bz - az;
  const wx = px - ax;
  const wy = py - ay;
  const wz = pz - az;
  const c1 = vx * wx + vy * wy + vz * wz;
  if (c1 <= 0) return Math.hypot(px - ax, py - ay, pz - az);
  const c2 = vx * vx + vy * vy + vz * vz;
  if (c2 <= c1) return Math.hypot(px - bx, py - by, pz - bz);
  const t = c1 / c2;
  const projX = ax + t * vx;
  const projY = ay + t * vy;
  const projZ = az + t * vz;
  return Math.hypot(px - projX, py - projY, pz - projZ);
}

/**
 * Builds a multi-part, sculpted, smoothly skinned procedural 3D studio mannequin
 * with 17 anatomical joints grounded at y = 0.
 */
export function createArticulatedMannequin(): Character3DRigContext {
  const root = new THREE.Group();
  root.name = 'ManiquiEstudio3D';

  // Build hierarchical bones
  const hip = new THREE.Bone();
  hip.name = 'hip';
  hip.position.set(0, 0.92, 0);

  const spine = new THREE.Bone();
  spine.name = 'spine';
  spine.position.set(0, 0.16, 0);
  hip.add(spine);

  const chest = new THREE.Bone();
  chest.name = 'chest';
  chest.position.set(0, 0.22, 0);
  spine.add(chest);

  const neck = new THREE.Bone();
  neck.name = 'neck';
  neck.position.set(0, 0.2, 0);
  chest.add(neck);

  const head = new THREE.Bone();
  head.name = 'head';
  head.position.set(0, 0.11, 0);
  neck.add(head);

  // Left arm (+X from character's left, viewer's right when facing +Z)
  const lShoulder = new THREE.Bone();
  lShoulder.name = 'lShoulder';
  lShoulder.position.set(0.21, 0.12, 0);
  chest.add(lShoulder);

  const lElbow = new THREE.Bone();
  lElbow.name = 'lElbow';
  lElbow.position.set(0.26, -0.06, 0);
  lShoulder.add(lElbow);

  const lHand = new THREE.Bone();
  lHand.name = 'lHand';
  lHand.position.set(0.24, -0.05, 0);
  lElbow.add(lHand);

  // Right arm (-X)
  const rShoulder = new THREE.Bone();
  rShoulder.name = 'rShoulder';
  rShoulder.position.set(-0.21, 0.12, 0);
  chest.add(rShoulder);

  const rElbow = new THREE.Bone();
  rElbow.name = 'rElbow';
  rElbow.position.set(-0.26, -0.06, 0);
  rShoulder.add(rElbow);

  const rHand = new THREE.Bone();
  rHand.name = 'rHand';
  rHand.position.set(-0.24, -0.05, 0);
  rElbow.add(rHand);

  // Left leg (+X)
  const lHip = new THREE.Bone();
  lHip.name = 'lHip';
  lHip.position.set(0.11, -0.04, 0);
  hip.add(lHip);

  const lKnee = new THREE.Bone();
  lKnee.name = 'lKnee';
  lKnee.position.set(0.01, -0.42, 0.02);
  lHip.add(lKnee);

  const lFoot = new THREE.Bone();
  lFoot.name = 'lFoot';
  lFoot.position.set(0, -0.41, -0.02);
  lKnee.add(lFoot);

  // Right leg (-X)
  const rHip = new THREE.Bone();
  rHip.name = 'rHip';
  rHip.position.set(-0.11, -0.04, 0);
  hip.add(rHip);

  const rKnee = new THREE.Bone();
  rKnee.name = 'rKnee';
  rKnee.position.set(-0.01, -0.42, 0.02);
  rHip.add(rKnee);

  const rFoot = new THREE.Bone();
  rFoot.name = 'rFoot';
  rFoot.position.set(0, -0.41, -0.02);
  rKnee.add(rFoot);

  root.add(hip);
  root.updateMatrixWorld(true);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee9,
    roughness: 0.42,
    metalness: 0.08,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    roughness: 0.3,
    metalness: 0.55,
  });
  const darkJointMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.68,
    metalness: 0.32,
  });

  // Helper to attach sculpted anatomical meshes directly to bones so rigid parts move seamlessly
  // AND create a unified deformable skinned torso+limb mesh or per-bone sculpted parts that support sculpting!
  const attachPart = (
    parentBone: THREE.Bone,
    geom: THREE.BufferGeometry,
    mat: THREE.Material,
    pos: [number, number, number] = [0, 0, 0],
    rot: [number, number, number] = [0, 0, 0],
    scale: [number, number, number] = [1, 1, 1],
    name = 'Part'
  ) => {
    const m = new THREE.Mesh(geom, mat.clone());
    m.name = name;
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.scale.set(...scale);
    m.castShadow = true;
    m.receiveShadow = true;
    parentBone.add(m);
    return m;
  };

  // Sculpted Pelvis / Hip (Lathe profile)
  const pelvisGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, -0.08),
      new THREE.Vector2(0.13, -0.05),
      new THREE.Vector2(0.145, 0.02),
      new THREE.Vector2(0.115, 0.09),
      new THREE.Vector2(0.01, 0.1),
    ],
    20
  );
  attachPart(hip, pelvisGeo, bodyMat, [0, 0.02, 0], [0, 0, 0], [1.05, 1, 0.78], 'Pelvis');

  // Waist / Spine cylinder-lathe
  const waistGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, -0.06),
      new THREE.Vector2(0.11, -0.04),
      new THREE.Vector2(0.105, 0.06),
      new THREE.Vector2(0.125, 0.14),
      new THREE.Vector2(0.01, 0.15),
    ],
    20
  );
  attachPart(spine, waistGeo, darkJointMat, [0, -0.02, 0], [0, 0, 0], [1.05, 1, 0.78], 'Waist');

  // Sculpted Chest / Ribcage
  const chestGeo = new THREE.LatheGeometry(
    [
      new THREE.Vector2(0.01, -0.08),
      new THREE.Vector2(0.13, -0.05),
      new THREE.Vector2(0.175, 0.08),
      new THREE.Vector2(0.185, 0.15),
      new THREE.Vector2(0.09, 0.2),
      new THREE.Vector2(0.01, 0.21),
    ],
    24
  );
  attachPart(chest, chestGeo, bodyMat, [0, 0.01, 0], [0, 0, 0], [1.08, 1, 0.74], 'Chest');

  // Center chest landmark band (helps see torso twist)
  attachPart(
    chest,
    new THREE.BoxGeometry(0.06, 0.18, 0.03),
    accentMat,
    [0, 0.08, 0.125],
    [0, 0, 0],
    [1, 1, 1],
    'ChestMarker'
  );

  // Neck
  attachPart(
    neck,
    new THREE.CylinderGeometry(0.048, 0.058, 0.12, 16),
    darkJointMat,
    [0, 0.04, 0],
    [0, 0, 0],
    [1, 1, 1],
    'Neck'
  );

  // Sculpted Cranium + Jaw + Brow Landmark (super helpful for 2D head perspective!)
  const headGeo = new THREE.SphereGeometry(0.12, 24, 20);
  attachPart(head, headGeo, bodyMat, [0, 0.11, 0], [0, 0, 0], [0.88, 1.08, 0.96], 'HeadCranium');
  attachPart(
    head,
    new THREE.BoxGeometry(0.085, 0.075, 0.085),
    bodyMat,
    [0, 0.035, 0.035],
    [0.12, 0, 0],
    [1, 1, 1],
    'Jaw'
  );
  // Brow/Visor & nose bridge so facing direction is unmistakable
  attachPart(
    head,
    new THREE.BoxGeometry(0.135, 0.024, 0.03),
    accentMat,
    [0, 0.12, 0.098],
    [0, 0, 0],
    [1, 1, 1],
    'VisorLine'
  );
  attachPart(
    head,
    new THREE.ConeGeometry(0.018, 0.045, 8),
    accentMat,
    [0, 0.09, 0.115],
    [Math.PI / 2, 0, 0],
    [1, 1, 1],
    'NoseBridge'
  );

  const buildLimbSegment = (
    parentBone: THREE.Bone,
    targetLocal: THREE.Vector3,
    topR: number,
    botR: number,
    jointR: number,
    name: string
  ) => {
    const len = targetLocal.length();
    const dir = targetLocal.clone().normalize();
    const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);

    // Joint sphere
    const jMesh = new THREE.Mesh(new THREE.SphereGeometry(jointR, 16, 14), darkJointMat.clone());
    jMesh.name = `${name}Joint`;
    jMesh.castShadow = true;
    jMesh.receiveShadow = true;
    parentBone.add(jMesh);

    // Sculpted limb capsule along direction
    const segGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.005, 0),
        new THREE.Vector2(topR * 0.92, len * 0.06),
        new THREE.Vector2(topR * 1.05, len * 0.35),
        new THREE.Vector2(botR * 1.02, len * 0.72),
        new THREE.Vector2(botR * 0.88, len * 0.96),
        new THREE.Vector2(0.005, len),
      ],
      16
    );
    const segMesh = new THREE.Mesh(segGeo, bodyMat.clone());
    segMesh.name = name;
    segMesh.quaternion.copy(quat);
    segMesh.castShadow = true;
    segMesh.receiveShadow = true;
    parentBone.add(segMesh);
  };

  // Arms
  buildLimbSegment(lShoulder, lElbow.position, 0.056, 0.044, 0.055, 'LeftUpperArm');
  buildLimbSegment(lElbow, lHand.position, 0.045, 0.034, 0.044, 'LeftForearm');
  buildLimbSegment(rShoulder, rElbow.position, 0.056, 0.044, 0.055, 'RightUpperArm');
  buildLimbSegment(rElbow, rHand.position, 0.045, 0.034, 0.044, 'RightForearm');

  // Hands
  attachPart(lHand, new THREE.BoxGeometry(0.11, 0.036, 0.075), accentMat, [0.055, 0, 0], [0, 0, 0], [1, 1, 1], 'LeftHand');
  attachPart(rHand, new THREE.BoxGeometry(0.11, 0.036, 0.075), accentMat, [-0.055, 0, 0], [0, 0, 0], [1, 1, 1], 'RightHand');

  // Legs
  buildLimbSegment(lHip, lKnee.position, 0.082, 0.058, 0.07, 'LeftThigh');
  buildLimbSegment(lKnee, lFoot.position, 0.062, 0.042, 0.056, 'LeftShin');
  buildLimbSegment(rHip, rKnee.position, 0.082, 0.058, 0.07, 'RightThigh');
  buildLimbSegment(rKnee, rFoot.position, 0.062, 0.042, 0.056, 'RightShin');

  // Feet
  attachPart(lFoot, new THREE.BoxGeometry(0.085, 0.055, 0.19), darkJointMat, [0, -0.025, 0.055], [0, 0, 0], [1, 1, 1], 'LeftFoot');
  attachPart(rFoot, new THREE.BoxGeometry(0.085, 0.055, 0.19), darkJointMat, [0, -0.025, 0.055], [0, 0, 0], [1, 1, 1], 'RightFoot');

  root.updateMatrixWorld(true);
  return analyzeAndRig3DModel(root, 'Maniquí Estudio 3D', 'Procedural 3D Rig', 'procedural');
}

const STANDARD_BONE_PATTERNS: { id: ThreeDJointId; regex: RegExp }[] = [
  { id: 'hip', regex: /^(mixamorig:?)?(hips|hip|pelvis|root|cadera|j_bip_c_hips)$/i },
  { id: 'spine', regex: /^(mixamorig:?)?(spine|spine_?0?1|abdomen|columna|j_bip_c_spine)$/i },
  { id: 'chest', regex: /^(mixamorig:?)?(spine2|spine_?0?2|chest|upperchest|torso|pecho|j_bip_c_chest|j_bip_c_upperchest)$/i },
  { id: 'neck', regex: /^(mixamorig:?)?(neck|cuello|j_bip_c_neck)$/i },
  { id: 'head', regex: /^(mixamorig:?)?(head|cabeza|j_bip_c_head)$/i },
  { id: 'lShoulder', regex: /^(mixamorig:?)?(leftarm|upperarm_l|upper_arm\.l|l_?shoulder|l_?upperarm|j_bip_l_upperarm|shoulder_l|clavicle_l|hombro_?izq)$/i },
  { id: 'lElbow', regex: /^(mixamorig:?)?(leftforearm|lowerarm_l|forearm\.l|l_?elbow|l_?forearm|j_bip_l_lowerarm|codo_?izq)$/i },
  { id: 'lHand', regex: /^(mixamorig:?)?(lefthand|hand_l|hand\.l|l_?hand|l_?wrist|j_bip_l_hand|mano_?izq)$/i },
  { id: 'rShoulder', regex: /^(mixamorig:?)?(rightarm|upperarm_r|upper_arm\.r|r_?shoulder|r_?upperarm|j_bip_r_upperarm|shoulder_r|clavicle_r|hombro_?der)$/i },
  { id: 'rElbow', regex: /^(mixamorig:?)?(rightforearm|lowerarm_r|forearm\.r|r_?elbow|r_?forearm|j_bip_r_lowerarm|codo_?der)$/i },
  { id: 'rHand', regex: /^(mixamorig:?)?(righthand|hand_r|hand\.r|r_?hand|r_?wrist|j_bip_r_hand|mano_?der)$/i },
  { id: 'lHip', regex: /^(mixamorig:?)?(leftupleg|thigh_l|thigh\.l|l_?hip|l_?thigh|j_bip_l_upperleg|muslo_?izq)$/i },
  { id: 'lKnee', regex: /^(mixamorig:?)?(leftleg|calf_l|shin\.l|l_?knee|l_?calf|j_bip_l_lowerleg|rodilla_?izq)$/i },
  { id: 'lFoot', regex: /^(mixamorig:?)?(leftfoot|foot_l|foot\.l|l_?foot|l_?ankle|j_bip_l_foot|pie_?izq)$/i },
  { id: 'rHip', regex: /^(mixamorig:?)?(rightupleg|thigh_r|thigh\.r|r_?hip|r_?thigh|j_bip_r_upperleg|muslo_?der)$/i },
  { id: 'rKnee', regex: /^(mixamorig:?)?(rightleg|calf_r|shin\.r|r_?knee|r_?calf|j_bip_r_lowerleg|rodilla_?der)$/i },
  { id: 'rFoot', regex: /^(mixamorig:?)?(rightfoot|foot_r|foot\.r|r_?foot|r_?ankle|j_bip_r_foot|pie_?der)$/i },
];

function inferStandardJointId(boneName: string): ThreeDJointId | undefined {
  const clean = boneName.trim().replace(/[\s-]+/g, '_');
  for (const pat of STANDARD_BONE_PATTERNS) {
    if (pat.regex.test(clean) || pat.regex.test(boneName.trim())) {
      return pat.id;
    }
  }
  const low = clean.toLowerCase();
  const isLeft = /(\bl_|_l\b|\.l\b|left|izq)/.test(low);
  const isRight = /(\br_|_r\b|\.r\b|right|der)/.test(low);
  if (low.includes('hip') || low.includes('pelvis') || low.includes('cadera')) {
    if (isLeft) return 'lHip';
    if (isRight) return 'rHip';
    return 'hip';
  }
  if (low.includes('chest') || low.includes('pecho') || low.includes('spine2')) return 'chest';
  if (low.includes('spine') || low.includes('torso')) return 'spine';
  if (low.includes('neck') || low.includes('cuello')) return 'neck';
  if (low.includes('head') || low.includes('cabeza')) return 'head';
  if (isLeft) {
    if (low.includes('forearm') || low.includes('elbow') || low.includes('lowerarm')) return 'lElbow';
    if (low.includes('arm') || low.includes('shoulder') || low.includes('hombro')) return 'lShoulder';
    if (low.includes('hand') || low.includes('wrist') || low.includes('mano')) return 'lHand';
    if (low.includes('leg') || low.includes('shin') || low.includes('calf') || low.includes('knee')) return 'lKnee';
    if (low.includes('thigh') || low.includes('upleg')) return 'lHip';
    if (low.includes('foot') || low.includes('ankle') || low.includes('pie')) return 'lFoot';
  }
  if (isRight) {
    if (low.includes('forearm') || low.includes('elbow') || low.includes('lowerarm')) return 'rElbow';
    if (low.includes('arm') || low.includes('shoulder') || low.includes('hombro')) return 'rShoulder';
    if (low.includes('hand') || low.includes('wrist') || low.includes('mano')) return 'rHand';
    if (low.includes('leg') || low.includes('shin') || low.includes('calf') || low.includes('knee')) return 'rKnee';
    if (low.includes('thigh') || low.includes('upleg')) return 'rHip';
    if (low.includes('foot') || low.includes('ankle') || low.includes('pie')) return 'rFoot';
  }
  return undefined;
}

/**
 * Analyzes a static 3D model's world vertices to detect anatomical body landmarks
 * and automatically generate a 17-bone hierarchy + skin static meshes into SkinnedMeshes.
 */
function autoDetectAndRigStaticModel(root: THREE.Group): {
  bones: THREE.Bone[];
  confidence: number;
  summary: string;
} {
  root.updateMatrixWorld(true);
  const meshes: THREE.Mesh[] = [];
  const samplePoints: THREE.Vector3[] = [];
  const tmpV = new THREE.Vector3();

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (!m.geometry || !m.geometry.attributes.position) return;
      meshes.push(m);
      const pos = m.geometry.attributes.position;
      const step = Math.max(1, Math.floor(pos.count / 1200));
      for (let i = 0; i < pos.count; i += step) {
        tmpV.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        samplePoints.push(tmpV.clone());
      }
    }
  });

  const box = new THREE.Box3().setFromObject(root);
  const min = box.min;
  const max = box.max;
  const height = Math.max(0.2, max.y - min.y);
  const width = Math.max(0.1, max.x - min.x);
  const centerX = (min.x + max.x) * 0.5;
  const centerZ = (min.z + max.z) * 0.5;

  // Slice analysis along Y (20 vertical bands)
  const slices = 20;
  const sliceData = Array.from({ length: slices }, () => ({
    count: 0,
    minX: Infinity,
    maxX: -Infinity,
    sumX: 0,
    sumZ: 0,
  }));

  for (const pt of samplePoints) {
    const t = clamp((pt.y - min.y) / height, 0, 0.999);
    const idx = Math.floor(t * slices);
    const s = sliceData[idx];
    s.count++;
    s.sumX += pt.x;
    s.sumZ += pt.z;
    if (pt.x < s.minX) s.minX = pt.x;
    if (pt.x > s.maxX) s.maxX = pt.x;
  }

  // Head & neck detection (top 72%..100%)
  let headSumX = 0;
  let headSumZ = 0;
  let headCount = 0;
  for (let i = 15; i < slices; i++) {
    headSumX += sliceData[i].sumX;
    headSumZ += sliceData[i].sumZ;
    headCount += sliceData[i].count;
  }
  const headX = headCount > 0 ? headSumX / headCount : centerX;
  const headZ = headCount > 0 ? headSumZ / headCount : centerZ;

  // Neck constriction between 72% and 88%
  let neckIdx = 16;
  let minSpan = Infinity;
  for (let i = 14; i <= 17; i++) {
    const s = sliceData[i];
    if (s.count > 0) {
      const span = s.maxX - s.minX;
      if (span < minSpan) {
        minSpan = span;
        neckIdx = i;
      }
    }
  }
  const neckY = min.y + ((neckIdx + 0.5) / slices) * height;
  const headY = clamp(neckY + height * 0.06, min.y + height * 0.84, max.y - height * 0.08);

  // Hip & torso detection (42%..56%)
  let hipY = min.y + height * 0.49;
  let foundLegSplit = false;
  for (let i = 8; i <= 11; i++) {
    const bandMinY = min.y + (i / slices) * height;
    const bandMaxY = min.y + ((i + 1) / slices) * height;
    let leftHits = 0;
    let rightHits = 0;
    let centerHits = 0;
    for (const pt of samplePoints) {
      if (pt.y >= bandMinY && pt.y <= bandMaxY) {
        if (pt.x < headX - width * 0.05) leftHits++;
        else if (pt.x > headX + width * 0.05) rightHits++;
        else centerHits++;
      }
    }
    if (leftHits > 2 && rightHits > 2 && centerHits < Math.min(leftHits, rightHits) * 0.5) {
      hipY = (bandMinY + bandMaxY) * 0.5;
      foundLegSplit = true;
    }
  }

  const spineY = hipY + (neckY - hipY) * 0.35;
  const chestY = hipY + (neckY - hipY) * 0.72;
  const shoulderY = clamp(neckY - height * 0.04, chestY, neckY - 0.02);

  // Detect arms laterally outside torso corridor in y ∈ [0.40H, 0.85H]
  const torsoHalfW = clamp(width * 0.14, 0.08, 0.22);
  const detectArm = (side: 1 | -1) => {
    let farthest: THREE.Vector3 | null = null;
    let maxDist = 0;
    const shoulderPt = new THREE.Vector3(headX + side * torsoHalfW * 0.9, shoulderY, headZ);
    for (const pt of samplePoints) {
      if (pt.y < min.y + height * 0.36 || pt.y > min.y + height * 0.88) continue;
      if ((pt.x - headX) * side < torsoHalfW * 1.1) continue;
      const d = pt.distanceTo(shoulderPt);
      if (d > maxDist) {
        maxDist = d;
        farthest = pt;
      }
    }

    if (!farthest || maxDist < height * 0.12) {
      const hand = new THREE.Vector3(
        shoulderPt.x + side * height * 0.12,
        shoulderPt.y - height * 0.31,
        shoulderPt.z
      );
      const elbow = shoulderPt.clone().lerp(hand, 0.52);
      return { shoulder: shoulderPt, elbow, hand, found: false };
    }

    // Refine hand cluster near farthest
    const handAcc = new THREE.Vector3();
    let hc = 0;
    const snapR = height * 0.06;
    for (const pt of samplePoints) {
      if (pt.distanceTo(farthest) <= snapR) {
        handAcc.add(pt);
        hc++;
      }
    }
    const hand = hc > 0 ? handAcc.divideScalar(hc) : farthest.clone();

    // Find elbow near midpoint
    const mid = shoulderPt.clone().lerp(hand, 0.5);
    const elbAcc = new THREE.Vector3();
    let ec = 0;
    for (const pt of samplePoints) {
      if (pt.distanceTo(mid) <= maxDist * 0.24) {
        elbAcc.add(pt);
        ec++;
      }
    }
    const elbow = ec > 0 ? elbAcc.divideScalar(ec) : mid;
    return { shoulder: shoulderPt, elbow, hand, found: true };
  };

  const lArm = detectArm(1);
  const rArm = detectArm(-1);

  // Detect legs below hipY
  const detectLeg = (side: 1 | -1) => {
    const hipPt = new THREE.Vector3(headX + side * clamp(width * 0.09, 0.07, 0.15), hipY - height * 0.02, headZ);
    const footAcc = new THREE.Vector3();
    let fc = 0;
    for (const pt of samplePoints) {
      if (pt.y <= min.y + height * 0.14 && (pt.x - headX) * side >= 0) {
        footAcc.add(pt);
        fc++;
      }
    }
    const foot =
      fc > 0
        ? footAcc.divideScalar(fc)
        : new THREE.Vector3(hipPt.x, min.y + height * 0.03, headZ);
    foot.y = Math.max(min.y + height * 0.02, foot.y);

    const kneeMidY = (hipPt.y + foot.y) * 0.5;
    const kneeAcc = new THREE.Vector3();
    let kc = 0;
    for (const pt of samplePoints) {
      if (Math.abs(pt.y - kneeMidY) <= height * 0.08 && (pt.x - headX) * side >= 0) {
        kneeAcc.add(pt);
        kc++;
      }
    }
    const knee = kc > 0 ? kneeAcc.divideScalar(kc) : hipPt.clone().lerp(foot, 0.5);
    return { hip: hipPt, knee, foot, found: fc > 0 };
  };

  const lLeg = detectLeg(1);
  const rLeg = detectLeg(-1);

  // Create bone hierarchy in world coords, then convert offsets relative to parent
  const worldPositions: Record<ThreeDJointId, THREE.Vector3> = {
    hip: new THREE.Vector3(headX, hipY, headZ),
    spine: new THREE.Vector3(headX, spineY, headZ),
    chest: new THREE.Vector3(headX, chestY, headZ),
    neck: new THREE.Vector3(headX, neckY, headZ),
    head: new THREE.Vector3(headX, headY, headZ),
    lShoulder: lArm.shoulder,
    lElbow: lArm.elbow,
    lHand: lArm.hand,
    rShoulder: rArm.shoulder,
    rElbow: rArm.elbow,
    rHand: rArm.hand,
    lHip: lLeg.hip,
    lKnee: lLeg.knee,
    lFoot: lLeg.foot,
    rHip: rLeg.hip,
    rKnee: rLeg.knee,
    rFoot: rLeg.foot,
  };

  const boneMap = {} as Record<ThreeDJointId, THREE.Bone>;
  const parentMap: Record<ThreeDJointId, ThreeDJointId | null> = {
    hip: null,
    spine: 'hip',
    chest: 'spine',
    neck: 'chest',
    head: 'neck',
    lShoulder: 'chest',
    lElbow: 'lShoulder',
    lHand: 'lElbow',
    rShoulder: 'chest',
    rElbow: 'rShoulder',
    rHand: 'rElbow',
    lHip: 'hip',
    lKnee: 'lHip',
    lFoot: 'lKnee',
    rHip: 'hip',
    rKnee: 'rHip',
    rFoot: 'rKnee',
  };

  const orderedIds: ThreeDJointId[] = [
    'hip',
    'spine',
    'chest',
    'neck',
    'head',
    'lShoulder',
    'lElbow',
    'lHand',
    'rShoulder',
    'rElbow',
    'rHand',
    'lHip',
    'lKnee',
    'lFoot',
    'rHip',
    'rKnee',
    'rFoot',
  ];

  const bones: THREE.Bone[] = [];
  for (const id of orderedIds) {
    const bone = new THREE.Bone();
    bone.name = id;
    const pId = parentMap[id];
    if (pId) {
      const pBone = boneMap[pId];
      pBone.add(bone);
      bone.position.copy(worldPositions[id]).sub(worldPositions[pId]);
    } else {
      root.add(bone);
      bone.position.copy(worldPositions[id]);
    }
    boneMap[id] = bone;
    bones.push(bone);
  }
  root.updateMatrixWorld(true);

  // Build segments for distance-based smooth skinning
  const segments: { parentIdx: number; a: THREE.Vector3; b: THREE.Vector3 }[] = [];
  for (let i = 0; i < orderedIds.length; i++) {
    const id = orderedIds[i];
    const pId = parentMap[id];
    if (!pId) continue;
    const pIdx = orderedIds.indexOf(pId);
    segments.push({
      parentIdx: pIdx,
      a: worldPositions[pId],
      b: worldPositions[id],
    });
  }

  // Convert each static mesh into a SkinnedMesh bound to our auto-detected skeleton!
  const skeleton = new THREE.Skeleton(bones);
  const vPos = new THREE.Vector3();

  for (const mesh of meshes) {
    // Skip tiny non-body artifacts or already skinned meshes
    if ((mesh as THREE.SkinnedMesh).isSkinnedMesh) continue;
    const geo = mesh.geometry.clone();
    const posAttr = geo.attributes.position;
    const vertCount = posAttr.count;
    const skinIndices = new Uint16Array(vertCount * 4);
    const skinWeights = new Float32Array(vertCount * 4);

    // Subdivide sparse geometries slightly? Keep exact topology, compute smooth 4-bone weights
    for (let v = 0; v < vertCount; v++) {
      vPos.fromBufferAttribute(posAttr, v).applyMatrix4(mesh.matrixWorld);

      // Compute influence from each bone segment
      const influences: { idx: number; w: number }[] = [];
      for (const seg of segments) {
        const d = distPointToSegment3D(
          vPos.x,
          vPos.y,
          vPos.z,
          seg.a.x,
          seg.a.y,
          seg.a.z,
          seg.b.x,
          seg.b.y,
          seg.b.z
        );
        const w = 1 / Math.pow(d + height * 0.045, 3.2);
        influences.push({ idx: seg.parentIdx, w });
      }
      // Also end-effector attraction for hands/feet/head
      const headDist = vPos.distanceTo(worldPositions.head);
      influences.push({ idx: orderedIds.indexOf('head'), w: 1 / Math.pow(headDist + height * 0.05, 3.2) });

      // Aggregate by bone index
      const byBone = new Map<number, number>();
      for (const inf of influences) {
        byBone.set(inf.idx, (byBone.get(inf.idx) || 0) + inf.w);
      }
      const top4 = [...byBone.entries()]
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4);

      const sumW = top4.reduce((acc, item) => acc + item[1], 0) || 1;
      for (let k = 0; k < 4; k++) {
        if (k < top4.length) {
          skinIndices[v * 4 + k] = top4[k][0];
          skinWeights[v * 4 + k] = top4[k][1] / sumW;
        } else {
          skinIndices[v * 4 + k] = 0;
          skinWeights[v * 4 + k] = 0;
        }
      }
    }

    geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(skinIndices, 4));
    geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(skinWeights, 4));

    const skinned = new THREE.SkinnedMesh(geo, mesh.material);
    skinned.name = mesh.name || 'AutoRiggedMesh';
    skinned.castShadow = true;
    skinned.receiveShadow = true;

    // Preserve world transform relative to root
    skinned.matrixAutoUpdate = true;
    const parent = mesh.parent;
    if (parent) {
      const localMat = mesh.matrix.clone();
      localMat.decompose(skinned.position, skinned.quaternion, skinned.scale);
      parent.add(skinned);
      parent.remove(mesh);
    } else {
      root.add(skinned);
    }

    skinned.updateMatrixWorld(true);
    skinned.bind(skeleton, skinned.matrixWorld.clone());
  }

  let confidence = 62;
  if (foundLegSplit) confidence += 14;
  if (lArm.found || rArm.found) confidence += 12;
  if (lLeg.found && rLeg.found) confidence += 8;
  confidence = clamp(confidence, 45, 96);

  return {
    bones,
    confidence,
    summary: `Auto-Rig 3D Anatómico (${confidence}%) · 17 juntas`,
  };
}

function computeMeshZoneWeights(
  mesh: THREE.Mesh,
  jointByStandardId: Partial<Record<ThreeDJointId, ThreeDJointMeta>>,
  rootBox: THREE.Box3
): ThreeDZoneWeights {
  const posAttr = mesh.geometry.attributes.position;
  const count = posAttr.count;
  const head = new Float32Array(count);
  const chest = new Float32Array(count);
  const waist = new Float32Array(count);
  const arms = new Float32Array(count);
  const legs = new Float32Array(count);

  const minY = rootBox.min.y;
  const height = Math.max(0.2, rootBox.max.y - rootBox.min.y);
  const width = Math.max(0.1, rootBox.max.x - rootBox.min.x);

  const getPos = (id: ThreeDJointId, fallback: THREE.Vector3) =>
    jointByStandardId[id]?.worldRestPos ?? fallback;

  const hipPos = getPos('hip', new THREE.Vector3(0, minY + height * 0.5, 0));
  const chestPos = getPos('chest', new THREE.Vector3(0, minY + height * 0.72, 0));
  const headPos = getPos('head', new THREE.Vector3(0, minY + height * 0.88, 0));
  const lSh = getPos('lShoulder', new THREE.Vector3(width * 0.22, minY + height * 0.78, 0));
  const lHa = getPos('lHand', new THREE.Vector3(width * 0.45, minY + height * 0.55, 0));
  const rSh = getPos('rShoulder', new THREE.Vector3(-width * 0.22, minY + height * 0.78, 0));
  const rHa = getPos('rHand', new THREE.Vector3(-width * 0.45, minY + height * 0.55, 0));
  const lHip = getPos('lHip', new THREE.Vector3(width * 0.1, minY + height * 0.48, 0));
  const lFoot = getPos('lFoot', new THREE.Vector3(width * 0.1, minY + height * 0.04, 0));
  const rHip = getPos('rHip', new THREE.Vector3(-width * 0.1, minY + height * 0.48, 0));
  const rFoot = getPos('rFoot', new THREE.Vector3(-width * 0.1, minY + height * 0.04, 0));

  const v = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    v.fromBufferAttribute(posAttr, i).applyMatrix4(mesh.matrixWorld);

    const dHead = v.distanceTo(headPos);
    const dChest = v.distanceTo(chestPos);
    const dWaist = v.distanceTo(hipPos);
    const dLArm = distPointToSegment3D(v.x, v.y, v.z, lSh.x, lSh.y, lSh.z, lHa.x, lHa.y, lHa.z);
    const dRArm = distPointToSegment3D(v.x, v.y, v.z, rSh.x, rSh.y, rSh.z, rHa.x, rHa.y, rHa.z);
    const dLLeg = distPointToSegment3D(v.x, v.y, v.z, lHip.x, lHip.y, lHip.z, lFoot.x, lFoot.y, lFoot.z);
    const dRLeg = distPointToSegment3D(v.x, v.y, v.z, rHip.x, rHip.y, rHip.z, rFoot.x, rFoot.y, rFoot.z);

    head[i] = Math.exp(-Math.pow(dHead / (height * 0.13), 2));
    chest[i] = Math.exp(-Math.pow(dChest / (height * 0.16), 2));
    waist[i] = Math.exp(-Math.pow(dWaist / (height * 0.14), 2));
    arms[i] = Math.exp(-Math.pow(Math.min(dLArm, dRArm) / (height * 0.1), 2));
    legs[i] = Math.exp(-Math.pow(Math.min(dLLeg, dRLeg) / (height * 0.12), 2));
  }

  return { head, chest, waist, arms, legs };
}

/**
 * Inspects a loaded 3D scene/group, discovers or creates its articulated skeleton,
 * builds joint metadata and molding zone detectors, and returns a ready Rig Context.
 */
export function analyzeAndRig3DModel(
  root: THREE.Group,
  modelName: string,
  formatLabel: string,
  preferredSource?: Character3DRigContext['detectionSource']
): Character3DRigContext {
  root.updateMatrixWorld(true);

  const discoveredBones: THREE.Bone[] = [];
  const seenBoneIds = new Set<string>();
  root.traverse((obj) => {
    if ((obj as THREE.Bone).isBone && !seenBoneIds.has(obj.uuid)) {
      seenBoneIds.add(obj.uuid);
      discoveredBones.push(obj as THREE.Bone);
    }
  });

  let detectionSource: Character3DRigContext['detectionSource'] =
    preferredSource || (discoveredBones.length > 0 ? 'embedded-skeleton' : 'auto-rigged-3d');
  let confidence = discoveredBones.length > 0 ? 94 : 78;
  let detectionSummary =
    discoveredBones.length > 0
      ? `Esqueleto 3D detectado (${discoveredBones.length} huesos)`
      : '';

  if (discoveredBones.length === 0) {
    const auto = autoDetectAndRigStaticModel(root);
    discoveredBones.push(...auto.bones);
    confidence = auto.confidence;
    detectionSummary = auto.summary;
    detectionSource = 'auto-rigged-3d';
  }

  root.updateMatrixWorld(true);
  const joints: ThreeDJointMeta[] = [];
  const jointByStandardId: Partial<Record<ThreeDJointId, ThreeDJointMeta>> = {};

  for (const bone of discoveredBones) {
    const stdId = inferStandardJointId(bone.name);
    const worldPos = new THREE.Vector3();
    bone.getWorldPosition(worldPos);
    const meta: ThreeDJointMeta = {
      id: bone.uuid,
      standardId: stdId,
      label: stdId ? THREE_D_JOINT_LABELS[stdId] : bone.name || 'Hueso',
      bone,
      restQuaternion: bone.quaternion.clone(),
      restPosition: bone.position.clone(),
      worldRestPos: worldPos,
    };
    joints.push(meta);
    if (stdId && !jointByStandardId[stdId]) {
      jointByStandardId[stdId] = meta;
    }
  }

  const rootBox = new THREE.Box3().setFromObject(root);
  const boundingHeight = Math.max(0.2, rootBox.max.y - rootBox.min.y);

  const editableMeshes: EditableMeshEntry[] = [];
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const m = obj as THREE.Mesh;
      if (!m.geometry || !m.geometry.attributes.position) return;
      // Ensure normals exist for smooth shading & sculpting
      if (!m.geometry.attributes.normal) {
        m.geometry.computeVertexNormals();
      }
      const posAttr = m.geometry.attributes.position;
      const basePositions = new Float32Array(posAttr.array as ArrayLike<number>);
      const sculptOffsets = new Float32Array(basePositions.length);
      const zoneWeights = computeMeshZoneWeights(m, jointByStandardId, rootBox);
      editableMeshes.push({
        mesh: m,
        basePositions,
        sculptOffsets,
        zoneWeights,
        originalMaterial: m.material,
      });
    }
  });

  if (preferredSource === 'procedural') {
    detectionSummary = `Maniquí Articulado 3D (17 juntas)`;
    confidence = 100;
  }

  return {
    root,
    formatLabel,
    modelName,
    detectionSummary,
    detectionSource,
    confidence,
    bones: discoveredBones,
    joints,
    jointByStandardId,
    editableMeshes,
    animations: [],
    boundingHeight,
  };
}

/**
 * Normalizes any imported 3D Object3D: centers X/Z, places bottom at y = 0,
 * scales tallest dimension to 1.80 units, enables shadows, and ensures lit materials.
 */
function normalizeImportedObject(obj: THREE.Object3D): THREE.Group {
  const wrapper = new THREE.Group();
  wrapper.name = 'Imported3DRoot';
  wrapper.add(obj);
  wrapper.updateMatrixWorld(true);

  const box = new THREE.Box3().setFromObject(wrapper);
  if (box.isEmpty()) {
    return wrapper;
  }

  const size = box.getSize(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z, 0.001);
  const targetHeight = 1.8;
  const scaleFactor = targetHeight / maxDim;

  obj.scale.multiplyScalar(scaleFactor);
  wrapper.updateMatrixWorld(true);

  const scaledBox = new THREE.Box3().setFromObject(wrapper);
  const center = scaledBox.getCenter(new THREE.Vector3());
  obj.position.x -= center.x;
  obj.position.z -= center.z;
  obj.position.y -= scaledBox.min.y;
  wrapper.updateMatrixWorld(true);

  wrapper.traverse((child) => {
    if ((child as THREE.Mesh).isMesh) {
      const m = child as THREE.Mesh;
      m.castShadow = true;
      m.receiveShadow = true;
      if (!m.geometry.attributes.normal) {
        m.geometry.computeVertexNormals();
      }
      if (!m.material) {
        m.material = new THREE.MeshStandardMaterial({
          color: 0xd8dee9,
          roughness: 0.45,
          metalness: 0.1,
          side: THREE.DoubleSide,
        });
      }
    }
  });

  return wrapper;
}

/**
 * Builds an articulated 3D capsule-and-sphere mannequin along a BVH mocap skeleton
 * so motion capture files (.bvh) render as a full visible 3D character!
 */
function buildBvhVisualBody(skeleton: THREE.Skeleton): THREE.Group {
  const group = new THREE.Group();
  group.name = 'BVHCharacter';
  const rootBone = skeleton.bones[0];
  if (!rootBone) return group;
  group.add(rootBone);
  rootBone.updateMatrixWorld(true);

  const jointMat = new THREE.MeshStandardMaterial({
    color: 0x3b82f6,
    roughness: 0.35,
    metalness: 0.4,
  });
  const limbMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.45,
    metalness: 0.1,
  });

  // Estimate skeleton height for proportional limb thickness
  const tmpBox = new THREE.Box3();
  const wp = new THREE.Vector3();
  for (const b of skeleton.bones) {
    b.getWorldPosition(wp);
    tmpBox.expandByPoint(wp);
  }
  const skelHeight = Math.max(1, tmpBox.getSize(new THREE.Vector3()).y);
  const rBase = skelHeight * 0.028;

  for (const b of skeleton.bones) {
    const jSphere = new THREE.Mesh(new THREE.SphereGeometry(rBase * 1.15, 12, 10), jointMat.clone());
    jSphere.castShadow = true;
    b.add(jSphere);

    for (const child of b.children) {
      if ((child as THREE.Bone).isBone) {
        const len = child.position.length();
        if (len > 1e-4) {
          const dir = child.position.clone().normalize();
          const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
          const cyl = new THREE.Mesh(
            new THREE.CylinderGeometry(rBase * 0.72, rBase * 0.95, len, 12),
            limbMat.clone()
          );
          cyl.position.copy(child.position).multiplyScalar(0.5);
          cyl.quaternion.copy(quat);
          cyl.castShadow = true;
          b.add(cyl);
        }
      }
    }
  }

  return group;
}

async function detectFormatByHeader(file: File): Promise<string> {
  const slice = file.slice(0, 128);
  const buf = await slice.arrayBuffer();
  const bytes = new Uint8Array(buf);
  // glTF binary magic 'glTF'
  if (bytes[0] === 0x67 && bytes[1] === 0x6c && bytes[2] === 0x54 && bytes[3] === 0x46) return 'glb';
  // ZIP archive (3MF, USDZ, KMZ)
  if (bytes[0] === 0x50 && bytes[1] === 0x4b) return 'zip-3d';
  const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  if (text.includes('Kaydara FBX')) return 'fbx';
  if (text.includes('<COLLADA')) return 'dae';
  if (text.includes('HIERARCHY')) return 'bvh';
  if (text.trimStart().startsWith('ply')) return 'ply';
  if (text.trimStart().startsWith('solid ')) return 'stl';
  if (text.trimStart().startsWith('{') && text.includes('"asset"')) return 'gltf';
  if (text.includes('#VRML')) return 'wrl';
  if (/^(v|vn|vt|o|g|f)\s/m.test(text)) return 'obj';
  return 'stl';
}

/**
 * Universal 3D file importer supporting virtually all 3D formats
 * (.glb, .gltf, .vrm, .fbx, .obj+.mtl, .dae, .stl, .ply, .3ds, .3mf, .amf, .bvh, .wrl, .pcd, .xyz, .vtk, .lwo, .md2, .vox, .usd/.usdz, .svg, .gcode).
 */
export async function loadUniversal3DModel(fileList: File[] | FileList): Promise<Character3DRigContext> {
  const files = Array.from(fileList);
  if (files.length === 0) {
    throw new Error('No se seleccionó ningún archivo 3D.');
  }

  // Pick primary model file (skip auxiliary .mtl / .bin / texture images if a primary mesh exists)
  const auxExts = new Set(['mtl', 'bin', 'png', 'jpg', 'jpeg', 'webp', 'tga', 'bmp']);
  const primaryFile =
    files.find((f) => {
      const ext = f.name.split('.').pop()?.toLowerCase() || '';
      return !auxExts.has(ext);
    }) || files[0];

  const mtlFile = files.find((f) => f.name.toLowerCase().endsWith('.mtl'));

  // Build URL map for multi-file textures / .bin references
  const blobUrlMap = new Map<string, string>();
  for (const f of files) {
    const url = URL.createObjectURL(f);
    blobUrlMap.set(f.name, url);
    blobUrlMap.set(f.name.toLowerCase(), url);
  }

  const manager = new THREE.LoadingManager();
  manager.setURLModifier((url) => {
    const clean = url.split('/').pop()?.split('?')[0] || url;
    return blobUrlMap.get(clean) || blobUrlMap.get(clean.toLowerCase()) || url;
  });

  const primaryUrl = blobUrlMap.get(primaryFile.name)!;
  let ext = primaryFile.name.split('.').pop()?.toLowerCase() || '';
  if (!ext || !SUPPORTED_3D_EXTENSIONS.includes(`.${ext}`)) {
    ext = await detectFormatByHeader(primaryFile);
  }

  try {
    let loadedRoot: THREE.Object3D | null = null;
    let clips: THREE.AnimationClip[] = [];
    let preferredSource: Character3DRigContext['detectionSource'] | undefined;

    if (ext === 'glb' || ext === 'gltf' || ext === 'vrm') {
      const [{ GLTFLoader }, { DRACOLoader }] = await Promise.all([
        import('three/addons/loaders/GLTFLoader.js'),
        import('three/addons/loaders/DRACOLoader.js'),
      ]);
      const draco = new DRACOLoader(manager);
      draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
      const loader = new GLTFLoader(manager);
      loader.setDRACOLoader(draco);
      const gltf = await loader.loadAsync(primaryUrl);
      loadedRoot = gltf.scene;
      clips = gltf.animations || [];
    } else if (ext === 'fbx') {
      const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
      const loader = new FBXLoader(manager);
      const fbx = await loader.loadAsync(primaryUrl);
      loadedRoot = fbx;
      clips = fbx.animations || [];
    } else if (ext === 'obj') {
      const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js');
      const objLoader = new OBJLoader(manager);
      if (mtlFile) {
        const { MTLLoader } = await import('three/addons/loaders/MTLLoader.js');
        const mtlLoader = new MTLLoader(manager);
        const materials = await mtlLoader.loadAsync(blobUrlMap.get(mtlFile.name)!);
        materials.preload();
        objLoader.setMaterials(materials);
      }
      loadedRoot = await objLoader.loadAsync(primaryUrl);
    } else if (ext === 'dae') {
      const { ColladaLoader } = await import('three/addons/loaders/ColladaLoader.js');
      const loader = new ColladaLoader(manager);
      const dae = await loader.loadAsync(primaryUrl);
      if (!dae) throw new Error('El archivo Collada (.dae) está vacío.');
      loadedRoot = dae.scene;
      // Extract Collada animations if present
      const daeAnims = (dae.scene as unknown as { animations?: THREE.AnimationClip[] }).animations;
      if (Array.isArray(daeAnims)) clips = daeAnims;
    } else if (ext === 'stl') {
      const { STLLoader } = await import('three/addons/loaders/STLLoader.js');
      const loader = new STLLoader(manager);
      const geo = await loader.loadAsync(primaryUrl);
      geo.computeVertexNormals();
      loadedRoot = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ color: 0xd8dee9, roughness: 0.45, metalness: 0.1 })
      );
    } else if (ext === 'ply') {
      const { PLYLoader } = await import('three/addons/loaders/PLYLoader.js');
      const loader = new PLYLoader(manager);
      const geo = await loader.loadAsync(primaryUrl);
      geo.computeVertexNormals();
      const hasVertexColors = Boolean(geo.attributes.color);
      loadedRoot = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({
          color: hasVertexColors ? 0xffffff : 0xd8dee9,
          vertexColors: hasVertexColors,
          roughness: 0.45,
          metalness: 0.1,
        })
      );
    } else if (ext === '3ds') {
      const { TDSLoader } = await import('three/addons/loaders/TDSLoader.js');
      const loader = new TDSLoader(manager);
      loadedRoot = await loader.loadAsync(primaryUrl);
    } else if (ext === '3mf') {
      const { ThreeMFLoader } = await import('three/addons/loaders/3MFLoader.js');
      const loader = new ThreeMFLoader(manager);
      loadedRoot = await loader.loadAsync(primaryUrl);
    } else if (ext === 'amf') {
      const { AMFLoader } = await import('three/addons/loaders/AMFLoader.js');
      const loader = new AMFLoader(manager);
      loadedRoot = await loader.loadAsync(primaryUrl);
    } else if (ext === 'bvh') {
      const { BVHLoader } = await import('three/addons/loaders/BVHLoader.js');
      const loader = new BVHLoader(manager);
      const bvh = await loader.loadAsync(primaryUrl);
      loadedRoot = buildBvhVisualBody(bvh.skeleton);
      clips = bvh.clip ? [bvh.clip] : [];
      preferredSource = 'mocap-bvh';
    } else if (ext === 'wrl' || ext === 'vrml') {
      const { VRMLLoader } = await import('three/addons/loaders/VRMLLoader.js');
      const loader = new VRMLLoader(manager);
      loadedRoot = await loader.loadAsync(primaryUrl);
    } else if (ext === 'pcd') {
      const { PCDLoader } = await import('three/addons/loaders/PCDLoader.js');
      const loader = new PCDLoader(manager);
      loadedRoot = await loader.loadAsync(primaryUrl);
    } else if (ext === 'xyz') {
      const { XYZLoader } = await import('three/addons/loaders/XYZLoader.js');
      const loader = new XYZLoader(manager);
      const geo = await loader.loadAsync(primaryUrl);
      loadedRoot = new THREE.Points(
        geo,
        new THREE.PointsMaterial({ size: 0.02, vertexColors: Boolean(geo.attributes.color), color: 0x93c5fd })
      );
    } else if (ext === 'vtk' || ext === 'vtp') {
      const { VTKLoader } = await import('three/addons/loaders/VTKLoader.js');
      const loader = new VTKLoader(manager);
      const geo = await loader.loadAsync(primaryUrl);
      geo.computeVertexNormals();
      loadedRoot = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ color: 0xd8dee9, roughness: 0.45, metalness: 0.1 })
      );
    } else if (ext === 'lwo') {
      const { LWOLoader } = await import('three/addons/loaders/LWOLoader.js');
      const loader = new LWOLoader(manager);
      const lwo = await loader.loadAsync(primaryUrl);
      loadedRoot = new THREE.Group();
      lwo.meshes.forEach((m) => loadedRoot!.add(m));
    } else if (ext === 'md2') {
      const { MD2Loader } = await import('three/addons/loaders/MD2Loader.js');
      const loader = new MD2Loader(manager);
      const geo = await loader.loadAsync(primaryUrl);
      loadedRoot = new THREE.Mesh(
        geo,
        new THREE.MeshStandardMaterial({ color: 0xd8dee9, roughness: 0.5 })
      );
    } else if (ext === 'vox') {
      const { VOXLoader, buildMesh } = await import('three/addons/loaders/VOXLoader.js');
      const loader = new VOXLoader(manager);
      const vox = await loader.loadAsync(primaryUrl);
      const grp = new THREE.Group();
      vox.chunks.forEach((c) => grp.add(buildMesh(c)));
      loadedRoot = grp;
    } else if (ext === 'usd' || ext === 'usda' || ext === 'usdc' || ext === 'usdz') {
      const { USDLoader } = await import('three/addons/loaders/USDLoader.js');
      const loader = new USDLoader(manager);
      loadedRoot = await loader.loadAsync(primaryUrl);
    } else if (ext === 'svg') {
      const { SVGLoader } = await import('three/addons/loaders/SVGLoader.js');
      const loader = new SVGLoader(manager);
      const svgData = await loader.loadAsync(primaryUrl);
      const grp = new THREE.Group();
      for (const path of svgData.paths) {
        const shapes = SVGLoader.createShapes(path);
        for (const shape of shapes) {
          const geo = new THREE.ExtrudeGeometry(shape, { depth: 12, bevelEnabled: true, bevelThickness: 1.5, bevelSize: 1.5 });
          grp.add(
            new THREE.Mesh(
              geo,
              new THREE.MeshStandardMaterial({ color: path.color || 0xd8dee9, roughness: 0.45 })
            )
          );
        }
      }
      grp.scale.y = -1;
      loadedRoot = grp;
    } else if (ext === 'gcode') {
      const { GCodeLoader } = await import('three/addons/loaders/GCodeLoader.js');
      const loader = new GCodeLoader(manager);
      loadedRoot = await loader.loadAsync(primaryUrl);
    } else {
      // Fallback attempt: try GLTF -> OBJ -> STL
      const { OBJLoader } = await import('three/addons/loaders/OBJLoader.js');
      loadedRoot = await new OBJLoader(manager).loadAsync(primaryUrl);
    }

    if (!loadedRoot) {
      throw new Error(`No se pudo construir geometría desde .${ext}`);
    }

    const normalized = normalizeImportedObject(loadedRoot);
    const rig = analyzeAndRig3DModel(
      normalized,
      primaryFile.name.replace(/\.[^.]+$/, ''),
      ext.toUpperCase(),
      preferredSource
    );
    rig.animations = clips;
    return rig;
  } finally {
    for (const url of blobUrlMap.values()) {
      URL.revokeObjectURL(url);
    }
  }
}

/**
 * Applies parametric body proportions (molding detector) + sculpted vertex offsets
 * cleanly on top of each mesh's base positions.
 */
export function applyMoldingAndProportions(
  rig: Character3DRigContext,
  proportions: ThreeDRegionProportions
): void {
  const { headScale, chestWidth, waistWidth, armThickness, legThickness, heightScale } = proportions;

  // Also scale overall root height cleanly
  rig.root.scale.set(1, heightScale, 1);

  const headPivot = rig.jointByStandardId.head?.bone.getWorldPosition(new THREE.Vector3()) || new THREE.Vector3(0, 1.55, 0);
  const chestPivot = rig.jointByStandardId.chest?.bone.getWorldPosition(new THREE.Vector3()) || new THREE.Vector3(0, 1.25, 0);
  const hipPivot = rig.jointByStandardId.hip?.bone.getWorldPosition(new THREE.Vector3()) || new THREE.Vector3(0, 0.92, 0);

  const tmpWorld = new THREE.Vector3();
  const invMat = new THREE.Matrix4();

  for (const entry of rig.editableMeshes) {
    const posAttr = entry.mesh.geometry.attributes.position;
    const base = entry.basePositions;
    const offsets = entry.sculptOffsets;
    const zw = entry.zoneWeights;
    const count = posAttr.count;

    entry.mesh.updateMatrixWorld(true);
    invMat.copy(entry.mesh.matrixWorld).invert();

    for (let i = 0; i < count; i++) {
      const i3 = i * 3;
      const bx = base[i3] + offsets[i3];
      const by = base[i3 + 1] + offsets[i3 + 1];
      const bz = base[i3 + 2] + offsets[i3 + 2];

      const wHead = zw.head[i];
      const wChest = zw.chest[i];
      const wWaist = zw.waist[i];
      const wArm = zw.arms[i];
      const wLeg = zw.legs[i];

      const isDefault =
        Math.abs(headScale - 1) < 0.005 &&
        Math.abs(chestWidth - 1) < 0.005 &&
        Math.abs(waistWidth - 1) < 0.005 &&
        Math.abs(armThickness - 1) < 0.005 &&
        Math.abs(legThickness - 1) < 0.005;

      if (isDefault) {
        posAttr.setXYZ(i, bx, by, bz);
        continue;
      }

      tmpWorld.set(bx, by, bz).applyMatrix4(entry.mesh.matrixWorld);

      // Head scale around headPivot
      if (wHead > 0.02 && Math.abs(headScale - 1) > 0.005) {
        const s = 1 + (headScale - 1) * wHead;
        tmpWorld.x = headPivot.x + (tmpWorld.x - headPivot.x) * s;
        tmpWorld.y = headPivot.y + (tmpWorld.y - headPivot.y) * s;
        tmpWorld.z = headPivot.z + (tmpWorld.z - headPivot.z) * s;
      }

      // Chest width/depth
      if (wChest > 0.02 && Math.abs(chestWidth - 1) > 0.005) {
        const s = 1 + (chestWidth - 1) * wChest;
        tmpWorld.x = chestPivot.x + (tmpWorld.x - chestPivot.x) * s;
        tmpWorld.z = chestPivot.z + (tmpWorld.z - chestPivot.z) * (1 + (s - 1) * 0.7);
      }

      // Waist width
      if (wWaist > 0.02 && Math.abs(waistWidth - 1) > 0.005) {
        const s = 1 + (waistWidth - 1) * wWaist;
        tmpWorld.x = hipPivot.x + (tmpWorld.x - hipPivot.x) * s;
        tmpWorld.z = hipPivot.z + (tmpWorld.z - hipPivot.z) * s;
      }

      // Arm thickness
      if (wArm > 0.02 && Math.abs(armThickness - 1) > 0.005) {
        const s = 1 + (armThickness - 1) * wArm * 0.6;
        tmpWorld.y += (tmpWorld.y >= chestPivot.y ? 0.01 : -0.01) * (s - 1);
        tmpWorld.z = chestPivot.z + (tmpWorld.z - chestPivot.z) * s;
      }

      // Leg thickness
      if (wLeg > 0.02 && Math.abs(legThickness - 1) > 0.005) {
        const s = 1 + (legThickness - 1) * wLeg * 0.75;
        const sideCenter = tmpWorld.x >= 0 ? Math.abs(hipPivot.x) + 0.09 : -Math.abs(hipPivot.x) - 0.09;
        tmpWorld.x = sideCenter + (tmpWorld.x - sideCenter) * s;
        tmpWorld.z = hipPivot.z + (tmpWorld.z - hipPivot.z) * s;
      }

      tmpWorld.applyMatrix4(invMat);
      posAttr.setXYZ(i, tmpWorld.x, tmpWorld.y, tmpWorld.z);
    }

    posAttr.needsUpdate = true;
    entry.mesh.geometry.computeVertexNormals();
  }
}

/**
 * Sculpt / mold vertices directly on any mesh of the 3D character using a 3D brush.
 */
export function apply3DSculptBrush(
  rig: Character3DRigContext,
  worldHitPoint: THREE.Vector3,
  worldHitNormal: THREE.Vector3,
  dragDeltaWorld: THREE.Vector3,
  mode: ThreeDSculptMode,
  radius: number,
  strength: number,
  mirrorX: boolean,
  proportions: ThreeDRegionProportions
): void {
  if (mode === 'none') return;

  const hitPoints = mirrorX
    ? [
        worldHitPoint,
        new THREE.Vector3(-worldHitPoint.x, worldHitPoint.y, worldHitPoint.z),
      ]
    : [worldHitPoint];

  const vWorld = new THREE.Vector3();
  const nWorld = new THREE.Vector3();
  const invMat = new THREE.Matrix4();
  const invRot = new THREE.Matrix3();
  const deltaLocal = new THREE.Vector3();

  for (const entry of rig.editableMeshes) {
    const posAttr = entry.mesh.geometry.attributes.position;
    const normAttr = entry.mesh.geometry.attributes.normal;
    const count = posAttr.count;
    entry.mesh.updateMatrixWorld(true);
    invMat.copy(entry.mesh.matrixWorld).invert();
    invRot.setFromMatrix4(invMat);

    let modified = false;

    for (let hIdx = 0; hIdx < hitPoints.length; hIdx++) {
      const hp = hitPoints[hIdx];
      const deltaW =
        hIdx === 1
          ? new THREE.Vector3(-dragDeltaWorld.x, dragDeltaWorld.y, dragDeltaWorld.z)
          : dragDeltaWorld;
      const normalW =
        hIdx === 1
          ? new THREE.Vector3(-worldHitNormal.x, worldHitNormal.y, worldHitNormal.z)
          : worldHitNormal;

      for (let i = 0; i < count; i++) {
        vWorld.fromBufferAttribute(posAttr, i).applyMatrix4(entry.mesh.matrixWorld);
        const dist = vWorld.distanceTo(hp);
        if (dist > radius) continue;

        const falloff = Math.pow(1 - dist / radius, 2) * strength;
        modified = true;
        const i3 = i * 3;

        if (mode === 'grab') {
          deltaLocal.copy(deltaW).multiplyScalar(falloff * 1.4).applyMatrix3(invRot);
        } else if (mode === 'inflate' || mode === 'pinch') {
          if (normAttr) {
            nWorld.fromBufferAttribute(normAttr, i).transformDirection(entry.mesh.matrixWorld).normalize();
          } else {
            nWorld.copy(normalW);
          }
          const dirSign = mode === 'inflate' ? 1 : -1;
          deltaLocal
            .copy(nWorld)
            .multiplyScalar(dirSign * falloff * 0.018)
            .applyMatrix3(invRot);
        } else {
          // smooth: gently relax sculpt offsets toward 0
          entry.sculptOffsets[i3] *= 1 - clamp(falloff * 0.35, 0, 0.8);
          entry.sculptOffsets[i3 + 1] *= 1 - clamp(falloff * 0.35, 0, 0.8);
          entry.sculptOffsets[i3 + 2] *= 1 - clamp(falloff * 0.35, 0, 0.8);
          continue;
        }

        entry.sculptOffsets[i3] += deltaLocal.x;
        entry.sculptOffsets[i3 + 1] += deltaLocal.y;
        entry.sculptOffsets[i3 + 2] += deltaLocal.z;
      }
    }

    if (modified) {
      entry.mesh.geometry.computeVertexNormals();
    }
  }

  applyMoldingAndProportions(rig, proportions);
}

export function reset3DSculptOffsets(rig: Character3DRigContext, proportions: ThreeDRegionProportions): void {
  for (const entry of rig.editableMeshes) {
    entry.sculptOffsets.fill(0);
  }
  applyMoldingAndProportions(rig, proportions);
}

/**
 * Resets all bones back to their rest pose.
 */
export function reset3DRigPose(rig: Character3DRigContext): void {
  for (const j of rig.joints) {
    j.bone.quaternion.copy(j.restQuaternion);
    j.bone.position.copy(j.restPosition);
  }
  rig.root.updateMatrixWorld(true);
}

const _euler = new THREE.Euler();
const _deltaQ = new THREE.Quaternion();

function setJointRotationDelta(
  rig: Character3DRigContext,
  stdId: ThreeDJointId,
  rxDeg: number,
  ryDeg: number,
  rzDeg: number
): void {
  const j = rig.jointByStandardId[stdId];
  if (!j) return;
  _euler.set(
    THREE.MathUtils.degToRad(rxDeg),
    THREE.MathUtils.degToRad(ryDeg),
    THREE.MathUtils.degToRad(rzDeg),
    'XYZ'
  );
  _deltaQ.setFromEuler(_euler);
  j.bone.quaternion.copy(j.restQuaternion).multiply(_deltaQ);
}

function smoothPulse(t: number, start: number, peak: number, end: number): number {
  if (t <= start || t >= end) return 0;
  const u = t < peak ? (t - start) / Math.max(1e-4, peak - start) : (end - t) / Math.max(1e-4, end - peak);
  return u * u * (3 - 2 * u);
}

/**
 * Evaluates full 3D skeletal poses for the 8 studio motion presets + neutral T-pose / A-pose.
 */
export function evaluate3DBodyPresetPose(
  rig: Character3DRigContext,
  presetId: BodyPresetId | 'tpose' | 'idle',
  phase: number,
  intensity = 1
): void {
  reset3DRigPose(rig);
  if (presetId === 'tpose') return;

  const p = ((phase % 1) + 1) % 1;
  const theta = p * Math.PI * 2;
  const amp = clamp(intensity, 0.3, 1.5);

  if (presetId === 'idle') {
    const breath = Math.sin(theta) * 2.5 * amp;
    setJointRotationDelta(rig, 'chest', breath, 0, 0);
    setJointRotationDelta(rig, 'lShoulder', 4, 0, -64);
    setJointRotationDelta(rig, 'rShoulder', 4, 0, 64);
    setJointRotationDelta(rig, 'lElbow', -14, 0, -8);
    setJointRotationDelta(rig, 'rElbow', -14, 0, 8);
    return;
  }

  switch (presetId) {
    case 'walk': {
      const s = Math.sin(theta);
      const hipJ = rig.jointByStandardId.hip;
      if (hipJ) hipJ.bone.position.y = hipJ.restPosition.y + Math.abs(Math.cos(theta)) * 0.03 * amp;
      setJointRotationDelta(rig, 'hip', 4 * amp, -s * 8 * amp, 0);
      setJointRotationDelta(rig, 'chest', 4 * amp, s * 10 * amp, 0);
      setJointRotationDelta(rig, 'head', -3 * amp, -s * 5 * amp, 0);

      setJointRotationDelta(rig, 'lHip', -28 * s * amp, 0, 0);
      setJointRotationDelta(rig, 'lKnee', (18 + 26 * Math.max(0, s)) * amp, 0, 0);
      setJointRotationDelta(rig, 'rHip', 28 * s * amp, 0, 0);
      setJointRotationDelta(rig, 'rKnee', (18 + 26 * Math.max(0, -s)) * amp, 0, 0);

      setJointRotationDelta(rig, 'lShoulder', 22 * s * amp, 0, -68);
      setJointRotationDelta(rig, 'lElbow', -22 * amp, 0, -10);
      setJointRotationDelta(rig, 'rShoulder', -22 * s * amp, 0, 68);
      setJointRotationDelta(rig, 'rElbow', -22 * amp, 0, 10);
      break;
    }

    case 'run': {
      const s = Math.sin(theta);
      const hipJ = rig.jointByStandardId.hip;
      if (hipJ) hipJ.bone.position.y = hipJ.restPosition.y - Math.abs(s) * 0.07 * amp;
      setJointRotationDelta(rig, 'hip', 16 * amp, -s * 14 * amp, 0);
      setJointRotationDelta(rig, 'chest', 14 * amp, s * 18 * amp, 0);
      setJointRotationDelta(rig, 'head', -16 * amp, -s * 6 * amp, 0);

      setJointRotationDelta(rig, 'lHip', -54 * s * amp, 0, 0);
      setJointRotationDelta(rig, 'lKnee', (28 + 58 * Math.max(0, s)) * amp, 0, 0);
      setJointRotationDelta(rig, 'rHip', 54 * s * amp, 0, 0);
      setJointRotationDelta(rig, 'rKnee', (28 + 58 * Math.max(0, -s)) * amp, 0, 0);

      setJointRotationDelta(rig, 'lShoulder', 48 * s * amp, 0, -66);
      setJointRotationDelta(rig, 'lElbow', -78 * amp, 0, -18);
      setJointRotationDelta(rig, 'rShoulder', -48 * s * amp, 0, 66);
      setJointRotationDelta(rig, 'rElbow', -78 * amp, 0, 18);
      break;
    }

    case 'jump': {
      const crouch = Math.max(smoothPulse(p, 0, 0.18, 0.36), smoothPulse(p, 0.76, 0.9, 1.0));
      const air = smoothPulse(p, 0.25, 0.55, 0.85);
      const hipJ = rig.jointByStandardId.hip;
      if (hipJ) {
        hipJ.bone.position.y = hipJ.restPosition.y + (0.34 * air - 0.16 * crouch) * amp;
      }
      setJointRotationDelta(rig, 'chest', 22 * crouch - 10 * air, 0, 0);
      setJointRotationDelta(rig, 'lHip', (-45 * crouch - 25 * air) * amp, 0, 6);
      setJointRotationDelta(rig, 'lKnee', (68 * crouch + 45 * air) * amp, 0, 0);
      setJointRotationDelta(rig, 'rHip', (-45 * crouch - 32 * air) * amp, 0, -6);
      setJointRotationDelta(rig, 'rKnee', (68 * crouch + 35 * air) * amp, 0, 0);

      setJointRotationDelta(rig, 'lShoulder', (30 * crouch - 40 * air) * amp, 0, -60 + 110 * air);
      setJointRotationDelta(rig, 'lElbow', -35 * amp, 0, -25);
      setJointRotationDelta(rig, 'rShoulder', (30 * crouch - 40 * air) * amp, 0, 60 - 110 * air);
      setJointRotationDelta(rig, 'rElbow', -35 * amp, 0, 25);
      break;
    }

    case 'crouch': {
      const dip = Math.pow(Math.sin(p * Math.PI), 0.9) * amp;
      const hipJ = rig.jointByStandardId.hip;
      if (hipJ) hipJ.bone.position.y = hipJ.restPosition.y - 0.34 * dip;
      setJointRotationDelta(rig, 'chest', 28 * dip, 0, 0);
      setJointRotationDelta(rig, 'head', -20 * dip, 0, 0);
      setJointRotationDelta(rig, 'lHip', -74 * dip, 0, 10 * dip);
      setJointRotationDelta(rig, 'lKnee', 112 * dip, 0, 0);
      setJointRotationDelta(rig, 'rHip', -74 * dip, 0, -10 * dip);
      setJointRotationDelta(rig, 'rKnee', 112 * dip, 0, 0);
      setJointRotationDelta(rig, 'lShoulder', -20 * dip, 0, -62);
      setJointRotationDelta(rig, 'lElbow', -48 * dip, 0, -12);
      setJointRotationDelta(rig, 'rShoulder', -20 * dip, 0, 62);
      setJointRotationDelta(rig, 'rElbow', -48 * dip, 0, 12);
      break;
    }

    case 'punch': {
      const wind = smoothPulse(p, 0.0, 0.22, 0.4);
      const strike = smoothPulse(p, 0.24, 0.5, 0.88);
      setJointRotationDelta(rig, 'hip', 6 * strike, (-24 * wind + 34 * strike) * amp, 0);
      setJointRotationDelta(rig, 'chest', 10 * strike, (-18 * wind + 38 * strike) * amp, 0);
      setJointRotationDelta(rig, 'head', 0, (25 * wind - 45 * strike) * amp, 0);

      // Guard left arm
      setJointRotationDelta(rig, 'lShoulder', -35 * amp, 20, -45);
      setJointRotationDelta(rig, 'lElbow', -95 * amp, 0, -35);

      // Punching right arm
      setJointRotationDelta(rig, 'rShoulder', (-20 * wind - 78 * strike) * amp, 0, 58 - 45 * strike);
      setJointRotationDelta(rig, 'rElbow', (-80 * (1 - strike)) * amp, 0, 12 * (1 - strike));

      setJointRotationDelta(rig, 'lHip', -22 * amp, 12, 8);
      setJointRotationDelta(rig, 'lKnee', 28 * amp, 0, 0);
      setJointRotationDelta(rig, 'rHip', 22 * amp, -12, -8);
      setJointRotationDelta(rig, 'rKnee', 18 * amp, 0, 0);
      break;
    }

    case 'kick': {
      const chamber = smoothPulse(p, 0.0, 0.24, 0.45);
      const ext = smoothPulse(p, 0.26, 0.52, 0.86);
      setJointRotationDelta(rig, 'hip', (-18 * ext) * amp, 24 * ext, -12 * ext);
      setJointRotationDelta(rig, 'chest', -12 * ext * amp, -16 * ext, 0);
      setJointRotationDelta(rig, 'lHip', 8 * ext, 0, 5);
      setJointRotationDelta(rig, 'lKnee', 10 * ext, 0, 0);

      setJointRotationDelta(rig, 'rHip', (-75 * chamber - 98 * ext) * amp, 0, -10);
      setJointRotationDelta(rig, 'rKnee', (88 * chamber + 12 * ext) * amp, 0, 0);

      setJointRotationDelta(rig, 'lShoulder', -25, 0, -48);
      setJointRotationDelta(rig, 'lElbow', -85, 0, -20);
      setJointRotationDelta(rig, 'rShoulder', 15, 0, 50);
      setJointRotationDelta(rig, 'rElbow', -65, 0, 15);
      break;
    }

    case 'wave': {
      const sway = Math.sin(theta) * amp;
      const waveArm = Math.sin(p * Math.PI * 4) * 28 * amp;
      setJointRotationDelta(rig, 'chest', 0, sway * 8, sway * 5);
      setJointRotationDelta(rig, 'head', -4, -sway * 6, -sway * 8);
      setJointRotationDelta(rig, 'lShoulder', 0, 0, -68 + sway * 5);
      setJointRotationDelta(rig, 'lElbow', -14, 0, -8);
      setJointRotationDelta(rig, 'rShoulder', -10, 0, -68);
      setJointRotationDelta(rig, 'rElbow', 0, 0, -78 + waveArm);
      break;
    }

    case 'dance': {
      const beat = Math.sin(theta * 2);
      const groove = Math.sin(theta);
      const hipJ = rig.jointByStandardId.hip;
      if (hipJ) hipJ.bone.position.y = hipJ.restPosition.y - Math.abs(beat) * 0.08 * amp;
      setJointRotationDelta(rig, 'hip', 0, groove * 22 * amp, groove * 8 * amp);
      setJointRotationDelta(rig, 'chest', 6 * beat * amp, -groove * 16 * amp, -groove * 10 * amp);
      setJointRotationDelta(rig, 'head', 8 * beat * amp, groove * 12 * amp, 0);

      setJointRotationDelta(rig, 'lHip', -28 * Math.max(0, groove) * amp, 0, 10);
      setJointRotationDelta(rig, 'lKnee', (22 + 34 * Math.abs(beat)) * amp, 0, 0);
      setJointRotationDelta(rig, 'rHip', -28 * Math.max(0, -groove) * amp, 0, -10);
      setJointRotationDelta(rig, 'rKnee', (22 + 34 * Math.abs(beat)) * amp, 0, 0);

      setJointRotationDelta(rig, 'lShoulder', -30 * groove * amp, 0, -45 + beat * 35 * amp);
      setJointRotationDelta(rig, 'lElbow', -65 * amp, 0, -35);
      setJointRotationDelta(rig, 'rShoulder', 30 * groove * amp, 0, 45 - beat * 35 * amp);
      setJointRotationDelta(rig, 'rElbow', -65 * amp, 0, 35);
      break;
    }
  }

  rig.root.updateMatrixWorld(true);
}

/**
 * Projects the 3D character's 13 core anatomical joints through the active 3D camera
 * into 2D canvas coordinates compatible with JDstudio's 2D Bone Puppet tool!
 */
export function project3DBonesTo2D(
  rig: Character3DRigContext,
  camera: THREE.Camera,
  canvasWidth: number,
  canvasHeight: number
): BoneNode[] {
  rig.root.updateMatrixWorld(true);
  camera.updateMatrixWorld(true);

  const proj = new THREE.Vector3();
  const mapped: { id: string; parentId: string | null; std: ThreeDJointId }[] = [
    { id: 'hip', parentId: null, std: 'hip' },
    { id: 'chest', parentId: 'hip', std: 'chest' },
    { id: 'head', parentId: 'chest', std: 'head' },
    { id: 'lShoulder', parentId: 'chest', std: 'lShoulder' },
    { id: 'lElbow', parentId: 'lShoulder', std: 'lElbow' },
    { id: 'lHand', parentId: 'lElbow', std: 'lHand' },
    { id: 'rShoulder', parentId: 'chest', std: 'rShoulder' },
    { id: 'rElbow', parentId: 'rShoulder', std: 'rElbow' },
    { id: 'rHand', parentId: 'rElbow', std: 'rHand' },
    { id: 'lKnee', parentId: 'hip', std: 'lKnee' },
    { id: 'lFoot', parentId: 'lKnee', std: 'lFoot' },
    { id: 'rKnee', parentId: 'hip', std: 'rKnee' },
    { id: 'rFoot', parentId: 'rKnee', std: 'rFoot' },
  ];

  const out: BoneNode[] = [];
  for (const item of mapped) {
    const j = rig.jointByStandardId[item.std];
    if (!j) continue;
    j.bone.getWorldPosition(proj);
    proj.project(camera);
    const x = ((proj.x + 1) / 2) * canvasWidth;
    const y = ((-proj.y + 1) / 2) * canvasHeight;
    out.push({
      id: item.id,
      parentId: item.parentId,
      restX: x,
      restY: y,
      x,
      y,
    });
  }
  return out;
}

/**
 * Syncs a 2D detected stickman/character pose (from `detectDrawnBody`) onto the 3D rig!
 */
export function sync2DPoseTo3DRig(rig: Character3DRigContext, bones2D: BoneNode[]): void {
  reset3DRigPose(rig);
  const byId = new Map<string, BoneNode>();
  for (const b of bones2D) byId.set(b.id, b);

  const hip = byId.get('hip');
  const chest = byId.get('chest');
  const head = byId.get('head');
  const lSh = byId.get('lShoulder');
  const lEl = byId.get('lElbow');
  const lHa = byId.get('lHand');
  const rSh = byId.get('rShoulder');
  const rEl = byId.get('rElbow');
  const rHa = byId.get('rHand');
  const lKn = byId.get('lKnee');
  const lFo = byId.get('lFoot');
  const rKn = byId.get('rKnee');
  const rFo = byId.get('rFoot');

  const degFromDown = (ax: number, ay: number, bx: number, by: number) => {
    const dx = bx - ax;
    const dy = by - ay;
    // +angle rotates CCW in 2D screen (rightward is +X, downward is +Y)
    return THREE.MathUtils.radToDeg(Math.atan2(dx, dy));
  };

  if (hip && chest) {
    const torsoTilt = THREE.MathUtils.radToDeg(Math.atan2(chest.x - hip.x, -(chest.y - hip.y)));
    setJointRotationDelta(rig, 'chest', 0, 0, -clamp(torsoTilt, -45, 45));
  }
  if (chest && head) {
    const headTilt = THREE.MathUtils.radToDeg(Math.atan2(head.x - chest.x, -(head.y - chest.y)));
    setJointRotationDelta(rig, 'head', 0, 0, -clamp(headTilt * 0.6, -35, 35));
  }
  if (lSh && lEl) {
    const a = degFromDown(lSh.x, lSh.y, lEl.x, lEl.y);
    setJointRotationDelta(rig, 'lShoulder', 0, 0, clamp(a - 90, -140, 140));
    if (lHa) {
      const f = degFromDown(lEl.x, lEl.y, lHa.x, lHa.y);
      setJointRotationDelta(rig, 'lElbow', 0, 0, clamp(f - a, -135, 135));
    }
  }
  if (rSh && rEl) {
    const a = degFromDown(rSh.x, rSh.y, rEl.x, rEl.y);
    setJointRotationDelta(rig, 'rShoulder', 0, 0, clamp(a + 90, -140, 140));
    if (rHa) {
      const f = degFromDown(rEl.x, rEl.y, rHa.x, rHa.y);
      setJointRotationDelta(rig, 'rElbow', 0, 0, clamp(f - a, -135, 135));
    }
  }
  if (hip && lKn) {
    const a = degFromDown(hip.x, hip.y, lKn.x, lKn.y);
    setJointRotationDelta(rig, 'lHip', 0, 0, clamp(a, -95, 95));
    if (lFo) {
      const s = degFromDown(lKn.x, lKn.y, lFo.x, lFo.y);
      setJointRotationDelta(rig, 'lKnee', Math.abs(s - a) * 0.8, 0, clamp(s - a, -95, 95));
    }
  }
  if (hip && rKn) {
    const a = degFromDown(hip.x, hip.y, rKn.x, rKn.y);
    setJointRotationDelta(rig, 'rHip', 0, 0, clamp(a, -95, 95));
    if (rFo) {
      const s = degFromDown(rKn.x, rKn.y, rFo.x, rFo.y);
      setJointRotationDelta(rig, 'rKnee', Math.abs(s - a) * 0.8, 0, clamp(s - a, -95, 95));
    }
  }

  rig.root.updateMatrixWorld(true);
}

/**
 * Applies visual rendering style (Studio PBR, Cel/Toon, Silhouette, Wireframe)
 * to the 3D character meshes without losing their original materials.
 */
export function apply3DRenderStyle(rig: Character3DRigContext, style: ThreeDRenderStyle): void {
  for (const entry of rig.editableMeshes) {
    if (style === 'studio') {
      entry.mesh.material = entry.originalMaterial;
      continue;
    }
    if (style === 'wireframe') {
      entry.mesh.material = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
      });
    } else if (style === 'silhouette') {
      entry.mesh.material = new THREE.MeshBasicMaterial({
        color: 0x0f172a,
      });
    } else if (style === 'cel') {
      entry.mesh.material = new THREE.MeshToonMaterial({
        color: 0xe2e8f0,
      });
    }
  }
}
