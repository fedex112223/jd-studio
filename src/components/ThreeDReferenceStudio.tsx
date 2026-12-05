import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  Activity,
  Bone,
  Box,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Film,
  Layers,
  Maximize2,
  Minimize2,
  Move,
  PersonStanding,
  Play,
  Pause,
  RefreshCw,
  RotateCcw,
  Scan,
  Sliders,
  Sparkles,
  Upload,
  X,
} from 'lucide-react';
import {
  BodyPresetId,
  BoneNode,
  ThreeDRegionProportions,
  ThreeDRenderStyle,
  ThreeDSculptMode,
} from '../types/animation';
import { BODY_MOTION_PRESETS } from '../utils/bodyDetector';
import {
  analyzeAndRig3DModel,
  apply3DRenderStyle,
  apply3DSculptBrush,
  applyMoldingAndProportions,
  Character3DRigContext,
  createArticulatedMannequin,
  DEFAULT_3D_PROPORTIONS,
  evaluate3DBodyPresetPose,
  loadUniversal3DModel,
  project3DBonesTo2D,
  reset3DRigPose,
  reset3DSculptOffsets,
  SUPPORTED_3D_EXTENSIONS,
  sync2DPoseTo3DRig,
} from '../utils/threeDCharacterEngine';

export interface ThreeDReferenceStudioProps {
  open: boolean;
  onClose: () => void;
  canvasWidth: number;
  canvasHeight: number;
  isDrawingOnly: boolean;
  onStampPoseTo2DLayer: (dataUrl: string, label: string, createNewLayer: boolean) => void;
  onStampMotionSequenceTo2D: (framesDataUrls: string[], label: string) => void;
  onApply3DPoseTo2DPuppet: (bones: BoneNode[]) => void;
  onRequestDetect2DPose: () => BoneNode[] | null;
}

type Studio3DTab = 'articular' | 'moldear' | 'movimiento' | 'exportar2d';

const CAMERA_VIEWS = [
  { id: 'front', label: 'Frontal', pos: [0, 1.05, 3.1] as [number, number, number] },
  { id: 'threeq', label: '3/4', pos: [2.1, 1.25, 2.3] as [number, number, number] },
  { id: 'side', label: 'Perfil', pos: [3.1, 1.05, 0] as [number, number, number] },
  { id: 'back', label: 'Espalda', pos: [0, 1.05, -3.1] as [number, number, number] },
  { id: 'high', label: 'Picado', pos: [1.6, 2.55, 2.1] as [number, number, number] },
];

export const ThreeDReferenceStudio: React.FC<ThreeDReferenceStudioProps> = ({
  open,
  onClose,
  canvasWidth,
  canvasHeight,
  isDrawingOnly,
  onStampPoseTo2DLayer,
  onStampMotionSequenceTo2D,
  onApply3DPoseTo2DPuppet,
  onRequestDetect2DPose,
}) => {
  const [floatingMode, setFloatingMode] = useState<boolean>(false);
  const [floatRect, setFloatRect] = useState({ x: 20, y: 74, w: 300, h: 360 });
  const [floatOpacity, setFloatOpacity] = useState<number>(0.92);
  const [transparentBg, setTransparentBg] = useState<boolean>(false);

  const [activeTab, setActiveTab] = useState<Studio3DTab>('articular');
  const [dockCollapsed, setDockCollapsed] = useState<boolean>(false);

  const [rigInfo, setRigInfo] = useState<{
    name: string;
    format: string;
    summary: string;
    boneCount: number;
    clips: string[];
  }>({
    name: 'Maniquí Estudio 3D',
    format: 'PROCEDURAL',
    summary: 'Maniquí Articulado 3D (17 juntas)',
    boneCount: 17,
    clips: [],
  });

  const [selectedJointId, setSelectedJointId] = useState<string | null>(null);
  const [jointEulerDeg, setJointEulerDeg] = useState<{ x: number; y: number; z: number }>({
    x: 0,
    y: 0,
    z: 0,
  });
  const [showSkeleton, setShowSkeleton] = useState<boolean>(true);

  // Molding & Sculpt Detectors
  const [proportions, setProportions] = useState<ThreeDRegionProportions>(DEFAULT_3D_PROPORTIONS);
  const [sculptMode, setSculptMode] = useState<ThreeDSculptMode>('none');
  const [sculptRadius, setSculptRadius] = useState<number>(0.22);
  const [sculptStrength, setSculptStrength] = useState<number>(0.6);
  const [sculptMirrorX, setSculptMirrorX] = useState<boolean>(true);

  // Motion & Clips
  const [motionSource, setMotionSource] = useState<'preset' | 'clip'>('preset');
  const [activePreset, setActivePreset] = useState<BodyPresetId | 'tpose' | 'idle'>('idle');
  const [activeClipIndex, setActiveClipIndex] = useState<number>(0);
  const [motionPlaying, setMotionPlaying] = useState<boolean>(false);
  const [motionPhase, setMotionPhase] = useState<number>(0);
  const [motionIntensity, setMotionIntensity] = useState<number>(1);
  const [sequenceFrameCount, setSequenceFrameCount] = useState<number>(8);

  // 2D Render & Stamp Options
  const [renderStyle, setRenderStyle] = useState<ThreeDRenderStyle>('studio');
  const [stampNewLayer, setStampNewLayer] = useState<boolean>(true);
  const [loadingMsg, setLoadingMsg] = useState<string>('');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [statusMsg, setStatusMsg] = useState<string>('');

  // Three.js Refs (isolated mount container)
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const threeRef = useRef<{
    renderer: THREE.WebGLRenderer;
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    orbit: OrbitControls;
    transform: TransformControls;
    rig: Character3DRigContext;
    skeletonHelper: THREE.SkeletonHelper | null;
    jointHandlesGroup: THREE.Group;
    jointHandleMeshes: THREE.Mesh[];
    floorMesh: THREE.Mesh;
    gridHelper: THREE.GridHelper;
    mixer: THREE.AnimationMixer | null;
    activeAction: THREE.AnimationAction | null;
    isSoftwareGl: boolean;
    requestRender: () => void;
    syncJointSelection: (jointUuid: string | null) => void;
    loadRigIntoScene: (newRig: Character3DRigContext) => void;
  } | null>(null);

  // Refs for live callbacks without tearing down WebGL context
  const sculptCfgRef = useRef({
    mode: sculptMode,
    radius: sculptRadius,
    strength: sculptStrength,
    mirrorX: sculptMirrorX,
    proportions,
  });
  sculptCfgRef.current = {
    mode: sculptMode,
    radius: sculptRadius,
    strength: sculptStrength,
    mirrorX: sculptMirrorX,
    proportions,
  };

  const renderStyleRef = useRef<ThreeDRenderStyle>(renderStyle);
  renderStyleRef.current = renderStyle;

  const showSkeletonRef = useRef<boolean>(showSkeleton);
  showSkeletonRef.current = showSkeleton;

  const showToast3D = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg((c) => (c === msg ? '' : c)), 2600);
  };

  // Initialize Three.js WebGL scene once when opened
  useEffect(() => {
    if (!open) return;
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      try {
        const gl = document.createElement('canvas').getContext('webgl2');
        if (!gl) return true;
        const ext = gl.getExtension('WEBGL_debug_renderer_info');
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param));
        gl.getExtension('WEBGL_lose_context')?.loseContext();
        return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
      } catch {
        return true;
      }
    })();

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      alpha: true,
      preserveDrawingBuffer: true,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setClearColor(0x111114, 1);

    const w = Math.max(120, container.clientWidth);
    const h = Math.max(120, container.clientHeight);
    renderer.setSize(w, h);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x111114, 0.045);

    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(42, w / h, 0.05, 60);
    camera.position.set(1.9, 1.25, 2.45);

    // 3-Point Warm/Cool Studio Lighting Rig
    const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xfff4e6, 2.1);
    keyLight.position.set(2.8, 4.5, 3.2);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -2.2;
    keyLight.shadow.camera.right = 2.2;
    keyLight.shadow.camera.top = 2.6;
    keyLight.shadow.camera.bottom = -0.5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x60a5fa, 1.15);
    rimLight.position.set(-2.5, 2.4, -2.8);
    scene.add(rimLight);

    // Radial Contact Shadow + Grid Grounding
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const sCtx = shadowCanvas.getContext('2d')!;
    const grad = sCtx.createRadialGradient(64, 64, 6, 64, 64, 60);
    grad.addColorStop(0, 'rgba(0,0,0,0.52)');
    grad.addColorStop(0.55, 'rgba(0,0,0,0.2)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    sCtx.fillStyle = grad;
    sCtx.fillRect(0, 0, 128, 128);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    shadowTex.colorSpace = THREE.SRGBColorSpace;

    const floorMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.4),
      new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false,
        opacity: 0.7,
      })
    );
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0.002;
    scene.add(floorMesh);

    const gridHelper = new THREE.GridHelper(6, 18, 0x3f3f46, 0x27272a);
    gridHelper.position.y = 0;
    scene.add(gridHelper);

    const orbit = new OrbitControls(camera, renderer.domElement);
    orbit.target.set(0, 0.92, 0);
    orbit.enableDamping = !isSoftwareGl;
    orbit.dampingFactor = 0.08;
    orbit.minDistance = 0.8;
    orbit.maxDistance = 9;
    orbit.update();

    const transform = new TransformControls(camera, renderer.domElement);
    transform.setMode('rotate');
    transform.setSpace('local');
    transform.setSize(0.65);
    scene.add(transform.getHelper());

    const jointHandlesGroup = new THREE.Group();
    jointHandlesGroup.name = 'JointHandles';
    scene.add(jointHandlesGroup);

    let frameId = 0;
    let renderBusy = false;
    let renderDirty = false;
    let disposed = false;

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) return;
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const requestRender = () => {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        orbit.update();
        if (threeRef.current) {
          updateJointHandlePositions(threeRef.current.rig, threeRef.current.jointHandleMeshes);
        }
        renderer.render(scene, camera);
        const done = () => {
          renderBusy = false;
          if (renderDirty) requestRender();
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    };

    orbit.addEventListener('change', requestRender);

    transform.addEventListener('dragging-changed', (ev) => {
      orbit.enabled = !ev.value;
    });

    transform.addEventListener('objectChange', () => {
      const obj = transform.object;
      if (obj) {
        setJointEulerDeg({
          x: Math.round(THREE.MathUtils.radToDeg(obj.rotation.x)),
          y: Math.round(THREE.MathUtils.radToDeg(obj.rotation.y)),
          z: Math.round(THREE.MathUtils.radToDeg(obj.rotation.z)),
        });
      }
      requestRender();
    });

    const handleGeo = new THREE.SphereGeometry(0.036, 14, 12);

    const updateJointHandlePositions = (rig: Character3DRigContext, handles: THREE.Mesh[]) => {
      const wp = new THREE.Vector3();
      rig.root.updateMatrixWorld(true);
      for (let i = 0; i < handles.length; i++) {
        const hm = handles[i];
        const bone = hm.userData.bone as THREE.Bone | undefined;
        if (bone) {
          bone.getWorldPosition(wp);
          hm.position.copy(wp);
        }
      }
    };

    const syncJointSelection = (jointUuid: string | null) => {
      const ctx = threeRef.current;
      if (!ctx) return;
      if (!jointUuid) {
        transform.detach();
        for (const hm of ctx.jointHandleMeshes) {
          (hm.material as THREE.MeshBasicMaterial).color.setHex(
            hm.userData.isStd ? 0x3b82f6 : 0x94a3b8
          );
          hm.scale.setScalar(1);
        }
        setSelectedJointId(null);
        requestRender();
        return;
      }
      const found = ctx.rig.joints.find((j) => j.id === jointUuid);
      if (!found) return;
      transform.attach(found.bone);
      setSelectedJointId(found.id);
      setJointEulerDeg({
        x: Math.round(THREE.MathUtils.radToDeg(found.bone.rotation.x)),
        y: Math.round(THREE.MathUtils.radToDeg(found.bone.rotation.y)),
        z: Math.round(THREE.MathUtils.radToDeg(found.bone.rotation.z)),
      });
      for (const hm of ctx.jointHandleMeshes) {
        const isSel = hm.userData.jointId === found.id;
        (hm.material as THREE.MeshBasicMaterial).color.setHex(
          isSel ? 0xf59e0b : hm.userData.isStd ? 0x3b82f6 : 0x94a3b8
        );
        hm.scale.setScalar(isSel ? 1.45 : 1);
      }
      requestRender();
    };

    const loadRigIntoScene = (newRig: Character3DRigContext) => {
      const ctx = threeRef.current;
      if (!ctx) return;

      transform.detach();
      if (ctx.rig && ctx.rig.root.parent === scene) {
        scene.remove(ctx.rig.root);
      }
      if (ctx.skeletonHelper && ctx.skeletonHelper.parent === scene) {
        scene.remove(ctx.skeletonHelper);
      }
      ctx.jointHandlesGroup.clear();
      ctx.jointHandleMeshes = [];

      if (ctx.mixer) {
        ctx.mixer.stopAllAction();
        ctx.mixer = null;
        ctx.activeAction = null;
      }

      ctx.rig = newRig;
      scene.add(newRig.root);

      const skelHelper = new THREE.SkeletonHelper(newRig.root);
      (skelHelper.material as THREE.LineBasicMaterial).depthTest = false;
      (skelHelper.material as THREE.LineBasicMaterial).transparent = true;
      (skelHelper.material as THREE.LineBasicMaterial).opacity = 0.72;
      skelHelper.visible = showSkeletonRef.current;
      scene.add(skelHelper);
      ctx.skeletonHelper = skelHelper;

      // Create clickable joint spheres on Layer 1
      newRig.root.updateMatrixWorld(true);
      const wp = new THREE.Vector3();
      for (const j of newRig.joints) {
        const hm = new THREE.Mesh(
          handleGeo,
          new THREE.MeshBasicMaterial({
            color: j.standardId ? 0x3b82f6 : 0x94a3b8,
            depthTest: false,
            transparent: true,
            opacity: 0.9,
          })
        );
        hm.layers.set(1);
        hm.renderOrder = 10;
        hm.userData.bone = j.bone;
        hm.userData.jointId = j.id;
        hm.userData.isStd = Boolean(j.standardId);
        hm.visible = showSkeletonRef.current;
        j.bone.getWorldPosition(wp);
        hm.position.copy(wp);
        ctx.jointHandlesGroup.add(hm);
        ctx.jointHandleMeshes.push(hm);
      }

      if (newRig.animations.length > 0) {
        ctx.mixer = new THREE.AnimationMixer(newRig.root);
        const clip = newRig.animations[0];
        ctx.activeAction = ctx.mixer.clipAction(clip);
        ctx.activeAction.play();
        setMotionSource('clip');
        setActiveClipIndex(0);
      } else {
        setMotionSource('preset');
      }

      apply3DRenderStyle(newRig, renderStyleRef.current);

      setRigInfo({
        name: newRig.modelName,
        format: newRig.formatLabel,
        summary: newRig.detectionSummary,
        boneCount: newRig.bones.length,
        clips: newRig.animations.map((c, idx) => c.name || `Animación ${idx + 1}`),
      });
      setSelectedJointId(null);
      setProportions(DEFAULT_3D_PROPORTIONS);
      requestRender();
    };

    const initialRig = createArticulatedMannequin();

    threeRef.current = {
      renderer,
      scene,
      camera,
      orbit,
      transform,
      rig: initialRig,
      skeletonHelper: null,
      jointHandlesGroup,
      jointHandleMeshes: [],
      floorMesh,
      gridHelper,
      mixer: null,
      activeAction: null,
      isSoftwareGl,
      requestRender,
      syncJointSelection,
      loadRigIntoScene,
    };

    loadRigIntoScene(initialRig);
    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Raycasting for Joint Selection & 3D Sculpting Brush
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let sculptDragging = false;
    let sculptLastHitWorld: THREE.Vector3 | null = null;
    let sculptPlane = new THREE.Plane();
    let pointerDownPos = { x: 0, y: 0 };

    const updateNdc = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerDown = (ev: PointerEvent) => {
      const ctx = threeRef.current;
      if (!ctx) return;
      pointerDownPos = { x: ev.clientX, y: ev.clientY };

      if (sculptCfgRef.current.mode !== 'none') {
        updateNdc(ev);
        raycaster.layers.set(0);
        raycaster.setFromCamera(pointerNdc, camera);
        const meshes = ctx.rig.editableMeshes.map((e) => e.mesh);
        const hits = raycaster.intersectObjects(meshes, false);
        if (hits.length > 0) {
          orbit.enabled = false;
          sculptDragging = true;
          sculptLastHitWorld = hits[0].point.clone();
          const camDir = new THREE.Vector3();
          camera.getWorldDirection(camDir);
          sculptPlane.setFromNormalAndCoplanarPoint(camDir.negate(), hits[0].point);
          const normal = hits[0].face?.normal
            ? hits[0].face.normal.clone().transformDirection(hits[0].object.matrixWorld).normalize()
            : new THREE.Vector3(0, 0, 1);
          if (sculptCfgRef.current.mode !== 'grab') {
            apply3DSculptBrush(
              ctx.rig,
              hits[0].point,
              normal,
              new THREE.Vector3(),
              sculptCfgRef.current.mode,
              sculptCfgRef.current.radius,
              sculptCfgRef.current.strength,
              sculptCfgRef.current.mirrorX,
              sculptCfgRef.current.proportions
            );
            requestRender();
          }
        }
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      const ctx = threeRef.current;
      if (!ctx || !sculptDragging || sculptCfgRef.current.mode === 'none') return;
      updateNdc(ev);
      raycaster.layers.set(0);
      raycaster.setFromCamera(pointerNdc, camera);

      if (sculptCfgRef.current.mode === 'grab' && sculptLastHitWorld) {
        const currPlanePt = new THREE.Vector3();
        if (raycaster.ray.intersectPlane(sculptPlane, currPlanePt)) {
          const delta = currPlanePt.clone().sub(sculptLastHitWorld);
          apply3DSculptBrush(
            ctx.rig,
            sculptLastHitWorld,
            new THREE.Vector3(0, 1, 0),
            delta,
            'grab',
            sculptCfgRef.current.radius,
            sculptCfgRef.current.strength,
            sculptCfgRef.current.mirrorX,
            sculptCfgRef.current.proportions
          );
          sculptLastHitWorld.copy(currPlanePt);
          requestRender();
        }
      } else {
        const meshes = ctx.rig.editableMeshes.map((e) => e.mesh);
        const hits = raycaster.intersectObjects(meshes, false);
        if (hits.length > 0) {
          const normal = hits[0].face?.normal
            ? hits[0].face.normal.clone().transformDirection(hits[0].object.matrixWorld).normalize()
            : new THREE.Vector3(0, 0, 1);
          apply3DSculptBrush(
            ctx.rig,
            hits[0].point,
            normal,
            new THREE.Vector3(),
            sculptCfgRef.current.mode,
            sculptCfgRef.current.radius,
            sculptCfgRef.current.strength,
            sculptCfgRef.current.mirrorX,
            sculptCfgRef.current.proportions
          );
          requestRender();
        }
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      const ctx = threeRef.current;
      if (!ctx) return;
      if (sculptDragging) {
        sculptDragging = false;
        sculptLastHitWorld = null;
        orbit.enabled = true;
        return;
      }

      const moved = Math.hypot(ev.clientX - pointerDownPos.x, ev.clientY - pointerDownPos.y);
      if (moved > 6 || transform.dragging) return;

      if (showSkeletonRef.current && sculptCfgRef.current.mode === 'none') {
        updateNdc(ev);
        raycaster.layers.set(1);
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(ctx.jointHandleMeshes, false);
        if (hits.length > 0) {
          const jId = hits[0].object.userData.jointId as string;
          ctx.syncJointSelection(jId);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const resizeObserver = new ResizeObserver(() => {
      if (disposed || !container) return;
      const nw = Math.max(120, container.clientWidth);
      const nh = Math.max(120, container.clientHeight);
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
      requestRender();
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      transform.dispose();
      orbit.dispose();
      handleGeo.dispose();
      shadowTex.dispose();
      renderer.dispose();
      threeRef.current = null;
    };
  }, [open]);

  // Sync skeleton visibility
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    if (ctx.skeletonHelper) ctx.skeletonHelper.visible = showSkeleton;
    for (const hm of ctx.jointHandleMeshes) {
      hm.visible = showSkeleton;
    }
    if (!showSkeleton) ctx.transform.detach();
    ctx.requestRender();
  }, [showSkeleton]);

  // Sync transparent background (useful when floating over 2D canvas for rotoscoping)
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    if (transparentBg) {
      ctx.scene.fog = null;
      ctx.renderer.setClearColor(0x000000, 0);
      ctx.gridHelper.visible = false;
      ctx.floorMesh.visible = false;
    } else {
      ctx.scene.fog = new THREE.FogExp2(0x0b1120, 0.045);
      ctx.renderer.setClearColor(0x0b1120, 1);
      ctx.gridHelper.visible = true;
      ctx.floorMesh.visible = true;
    }
    ctx.requestRender();
  }, [transparentBg]);

  // Sync render style
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    apply3DRenderStyle(ctx.rig, renderStyle);
    ctx.requestRender();
  }, [renderStyle]);

  // Sync sculpting mode (detach gizmo while sculpting)
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    if (sculptMode !== 'none') {
      ctx.transform.detach();
    } else if (selectedJointId) {
      ctx.syncJointSelection(selectedJointId);
    }
    ctx.requestRender();
  }, [sculptMode, selectedJointId]);

  // Sync parametric body proportions
  useEffect(() => {
    const ctx = threeRef.current;
    if (!ctx) return;
    applyMoldingAndProportions(ctx.rig, proportions);
    ctx.requestRender();
  }, [proportions]);

  // Apply motion preset / clip phase
  const applyMotionAtPhase = (
    src: 'preset' | 'clip',
    preset: BodyPresetId | 'tpose' | 'idle',
    clipIdx: number,
    phase: number,
    intensity: number
  ) => {
    const ctx = threeRef.current;
    if (!ctx) return;
    if (src === 'clip' && ctx.mixer && ctx.rig.animations[clipIdx]) {
      const clip = ctx.rig.animations[clipIdx];
      if (!ctx.activeAction || ctx.activeAction.getClip() !== clip) {
        ctx.mixer.stopAllAction();
        ctx.activeAction = ctx.mixer.clipAction(clip);
        ctx.activeAction.play();
      }
      ctx.mixer.setTime(phase * Math.max(0.01, clip.duration));
      ctx.rig.root.updateMatrixWorld(true);
    } else {
      evaluate3DBodyPresetPose(ctx.rig, preset, phase, intensity);
    }
    ctx.requestRender();
  };

  // Continuous playback loop for 3D motion preview
  useEffect(() => {
    if (!open || !motionPlaying) return;
    const ctx = threeRef.current;
    if (!ctx) return;

    let rafId = 0;
    let lastTs = performance.now();
    let timerId = 0;

    const step = (now: number) => {
      const dt = Math.min(0.08, (now - lastTs) / 1000);
      lastTs = now;
      setMotionPhase((prev) => {
        const clipDur =
          motionSource === 'clip' && ctx.rig.animations[activeClipIndex]
            ? Math.max(0.4, ctx.rig.animations[activeClipIndex].duration)
            : 1.15;
        const next = (prev + dt / clipDur) % 1;
        applyMotionAtPhase(motionSource, activePreset, activeClipIndex, next, motionIntensity);
        return next;
      });
      if (ctx.isSoftwareGl) {
        timerId = window.setTimeout(() => {
          rafId = requestAnimationFrame(step);
        }, 70);
      } else {
        rafId = requestAnimationFrame(step);
      }
    };
    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
    };
  }, [open, motionPlaying, motionSource, activePreset, activeClipIndex, motionIntensity]);

  if (!open) return null;

  const handleImport3DFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setErrorMsg('');
    setLoadingMsg('Analizando modelo 3D y detectando esqueleto...');
    try {
      const rig = await loadUniversal3DModel(fileList);
      threeRef.current?.loadRigIntoScene(rig);
      showToast3D(`${rig.formatLabel}: ${rig.detectionSummary}`);
    } catch (err: any) {
      setErrorMsg(
        err?.message ||
          'No se pudo cargar este archivo 3D. Prueba con .glb, .gltf, .fbx, .obj, .stl, .dae, .ply, .bvh o .vrm.'
      );
    } finally {
      setLoadingMsg('');
    }
  };

  const handleJointEulerChange = (axis: 'x' | 'y' | 'z', deg: number) => {
    const ctx = threeRef.current;
    if (!ctx || !selectedJointId) return;
    const j = ctx.rig.joints.find((x) => x.id === selectedJointId);
    if (!j) return;
    const next = { ...jointEulerDeg, [axis]: deg };
    setJointEulerDeg(next);
    j.bone.rotation.set(
      THREE.MathUtils.degToRad(next.x),
      THREE.MathUtils.degToRad(next.y),
      THREE.MathUtils.degToRad(next.z)
    );
    ctx.rig.root.updateMatrixWorld(true);
    ctx.requestRender();
  };

  const handleCameraPreset = (pos: [number, number, number]) => {
    const ctx = threeRef.current;
    if (!ctx) return;
    ctx.camera.position.set(...pos);
    ctx.orbit.target.set(0, 0.92, 0);
    ctx.orbit.update();
    ctx.requestRender();
  };

  const renderCleanTransparentSnapshot = (): string | null => {
    const ctx = threeRef.current;
    if (!ctx) return null;

    const prevBg = ctx.scene.background;
    const prevFog = ctx.scene.fog;
    const prevGrid = ctx.gridHelper.visible;
    const prevFloor = ctx.floorMesh.visible;
    const prevSkel = ctx.skeletonHelper?.visible ?? false;
    const prevHandles = ctx.jointHandlesGroup.visible;
    const prevGizmo = ctx.transform.getHelper().visible;
    const prevClearAlpha = ctx.renderer.getClearAlpha();

    ctx.scene.background = null;
    ctx.scene.fog = null;
    ctx.gridHelper.visible = false;
    ctx.floorMesh.visible = false;
    if (ctx.skeletonHelper) ctx.skeletonHelper.visible = false;
    ctx.jointHandlesGroup.visible = false;
    ctx.transform.getHelper().visible = false;
    ctx.renderer.setClearColor(0x000000, 0);

    ctx.renderer.render(ctx.scene, ctx.camera);
    const dataUrl = ctx.renderer.domElement.toDataURL('image/png');

    // Restore viewport visuals
    ctx.scene.background = prevBg;
    ctx.scene.fog = prevFog;
    ctx.gridHelper.visible = prevGrid;
    ctx.floorMesh.visible = prevFloor;
    if (ctx.skeletonHelper) ctx.skeletonHelper.visible = prevSkel;
    ctx.jointHandlesGroup.visible = prevHandles;
    ctx.transform.getHelper().visible = prevGizmo;
    ctx.renderer.setClearColor(0x0b1120, prevClearAlpha);
    ctx.renderer.render(ctx.scene, ctx.camera);

    return dataUrl;
  };

  const handleStampCurrentPose = () => {
    const dataUrl = renderCleanTransparentSnapshot();
    if (!dataUrl) return;
    onStampPoseTo2DLayer(dataUrl, rigInfo.name, stampNewLayer);
    showToast3D('Pose 3D estampada en la capa 2D');
  };

  const handleStampSequence = () => {
    if (isDrawingOnly) {
      handleStampCurrentPose();
      return;
    }
    const count = Math.max(2, Math.min(24, sequenceFrameCount));
    const snaps: string[] = [];
    for (let i = 0; i < count; i++) {
      const p = i / count;
      applyMotionAtPhase(motionSource, activePreset, activeClipIndex, p, motionIntensity);
      const url = renderCleanTransparentSnapshot();
      if (url) snaps.push(url);
    }
    if (snaps.length > 0) {
      onStampMotionSequenceTo2D(snaps, rigInfo.name);
      showToast3D(`${snaps.length} poses 3D enviadas a fotogramas 2D`);
    }
  };

  const handleProject3DSkeletonTo2D = () => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const bones2D = project3DBonesTo2D(ctx.rig, ctx.camera, canvasWidth, canvasHeight);
    if (bones2D.length < 4) {
      showToast3D('Este modelo no tiene suficientes huesos anatómicos mapeados');
      return;
    }
    onApply3DPoseTo2DPuppet(bones2D);
  };

  const handleDetect2DPoseTo3D = () => {
    const ctx = threeRef.current;
    if (!ctx) return;
    const bones2D = onRequestDetect2DPose();
    if (!bones2D || bones2D.length < 4) {
      showToast3D('No se detectó un cuerpo o stickman en la capa 2D actual');
      return;
    }
    setMotionPlaying(false);
    sync2DPoseTo3DRig(ctx.rig, bones2D);
    ctx.requestRender();
    showToast3D('Pose del dibujo 2D aplicada al modelo 3D');
  };

  const handleReRunAutoRig = () => {
    const ctx = threeRef.current;
    if (!ctx) return;
    // Strip existing bones by cloning meshes without skinning and re-running detector
    const staticClone = new THREE.Group();
    for (const entry of ctx.rig.editableMeshes) {
      const geo = entry.mesh.geometry.clone();
      geo.deleteAttribute('skinIndex');
      geo.deleteAttribute('skinWeight');
      const m = new THREE.Mesh(geo, entry.originalMaterial);
      entry.mesh.updateMatrixWorld(true);
      m.applyMatrix4(entry.mesh.matrixWorld);
      staticClone.add(m);
    }
    const reRigged = analyzeAndRig3DModel(staticClone, rigInfo.name, rigInfo.format, 'auto-rigged-3d');
    ctx.loadRigIntoScene(reRigged);
    showToast3D(reRigged.detectionSummary);
  };

  const ctx = threeRef.current;
  const jointsList = ctx ? ctx.rig.joints : [];

  return (
    <div
      onPointerDown={(e) => e.stopPropagation()}
      style={
        floatingMode
          ? {
              transform: `translate(${floatRect.x}px, ${floatRect.y}px)`,
              width: floatRect.w,
              height: floatRect.h,
              opacity: floatOpacity,
            }
          : undefined
      }
      className={
        floatingMode
          ? 'fixed top-0 left-0 z-40 rounded-2xl border-2 border-white/20 frosted-matte shadow-2xl flex flex-col overflow-hidden'
          : 'fixed inset-0 z-40 bg-neutral-950 studio-canvas-desk flex flex-col overflow-hidden'
      }
      onWheel={(e) => e.stopPropagation()}
    >
      {/* Hidden Multi-File 3D Input */}
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept={[...SUPPORTED_3D_EXTENSIONS, '.bin', '.png', '.jpg', '.jpeg', '.webp', '.tga'].join(',')}
        className="hidden"
        onChange={(e) => {
          handleImport3DFiles(e.target.files);
          e.target.value = '';
        }}
      />

      {/* TOP HEADER */}
      <div
        onPointerDown={(e) => {
          if (!floatingMode) return;
          e.stopPropagation();
          const sx = e.clientX;
          const sy = e.clientY;
          const ox = floatRect.x;
          const oy = floatRect.y;
          const onMove = (me: PointerEvent) => {
            setFloatRect((r) => ({
              ...r,
              x: Math.max(0, Math.min(window.innerWidth - 160, ox + (me.clientX - sx))),
              y: Math.max(0, Math.min(window.innerHeight - 160, oy + (me.clientY - sy))),
            }));
          };
          const onUp = () => {
            window.removeEventListener('pointermove', onMove);
            window.removeEventListener('pointerup', onUp);
          };
          window.addEventListener('pointermove', onMove);
          window.addEventListener('pointerup', onUp);
        }}
        className={`flex items-center justify-between gap-2 px-3 py-2 border-b border-neutral-800 bg-neutral-900 shrink-0 ${
          floatingMode ? 'cursor-move' : ''
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-lg bg-neutral-800/20 border border-neutral-500/40 text-neutral-300 flex items-center justify-center shrink-0">
            <Box className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-bold text-white truncate">{rigInfo.name}</span>
              <span className="px-1.5 py-0.5 rounded bg-neutral-800/20 text-neutral-300 font-mono text-[10px] shrink-0">
                {rigInfo.format}
              </span>
            </div>
            {!floatingMode && (
              <p className="text-[11px] text-neutral-400 truncate">{rigInfo.summary}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!floatingMode && (
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="px-2.5 py-1.5 bg-neutral-700 hover:bg-neutral-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[34px]"
              title="Importar cualquier archivo 3D (.glb, .gltf, .fbx, .obj, .stl, .dae, .ply, .bvh, .vrm, .3ds, .3mf, .usdz...)"
            >
              <Upload className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Importar 3D</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              setFloatingMode((f) => {
                const next = !f;
                setTransparentBg(next);
                return next;
              });
            }}
            className="px-2.5 py-1.5 bg-neutral-800 hover:bg-neutral-700 border border-neutral-700 text-neutral-200 rounded-xl text-xs font-semibold flex items-center gap-1.5 min-h-[34px]"
            title={floatingMode ? 'Expandir Estudio 3D completo' : 'Flotar sobre el lienzo 2D para calcar'}
          >
            {floatingMode ? <Maximize2 className="w-3.5 h-3.5" /> : <Minimize2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{floatingMode ? 'Expandir' : 'Flotar 2D'}</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center justify-center"
            title="Cerrar referencia 3D"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* 3D VIEWPORT MOUNT (100% Unobstructed Center) */}
      <div className="relative flex-1 min-h-0 overflow-hidden">
        <div ref={mountRef} className="w-full h-full touch-none" />

        {/* Subtle status / error / loading banners */}
        {(loadingMsg || errorMsg || statusMsg) && (
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 max-w-[90%] pointer-events-none">
            <div
              className={`px-3.5 py-2 rounded-xl text-xs font-semibold shadow-xl border ${
                errorMsg
                  ? 'bg-neutral-800/95 border-neutral-500/60 text-neutral-200'
                  : 'bg-neutral-900/95 border-neutral-500/50 text-neutral-200'
              }`}
            >
              {loadingMsg || errorMsg || statusMsg}
            </div>
          </div>
        )}

        {/* Quick Camera Pills (Top-Left, non-occluding) */}
        {!floatingMode && (
          <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-1">
            {CAMERA_VIEWS.map((cv) => (
              <button
                key={cv.id}
                type="button"
                onClick={() => handleCameraPreset(cv.pos)}
                className="px-2 py-1 rounded-lg bg-neutral-900/90 hover:bg-neutral-800 border border-neutral-700/80 text-[11px] font-semibold text-neutral-200"
              >
                {cv.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => setShowSkeleton((s) => !s)}
              className={`px-2 py-1 rounded-lg border text-[11px] font-semibold flex items-center gap-1 ${
                showSkeleton
                  ? 'bg-neutral-800/90 border-neutral-400 text-white'
                  : 'bg-neutral-900/90 border-neutral-700 text-neutral-400'
              }`}
            >
              {showSkeleton ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
              Huesos
            </button>
          </div>
        )}

        {/* UNIFIED COLLAPSIBLE BOTTOM CONTROL DOCK (Full Studio Mode) */}
        {!floatingMode && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[min(920px,95vw)] z-20 flex flex-col items-center">
            <button
              type="button"
              onClick={() => setDockCollapsed((c) => !c)}
              className="px-3 py-1 rounded-t-xl bg-neutral-900 border border-b-0 border-neutral-700 text-[11px] font-semibold text-neutral-300 flex items-center gap-1.5"
            >
              {dockCollapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              {dockCollapsed ? 'Mostrar controles 3D' : 'Ocultar controles'}
            </button>

            {!dockCollapsed && (
              <div className="w-full bg-neutral-900 border border-neutral-700/90 rounded-2xl shadow-2xl overflow-hidden">
                {/* Dock Tabs */}
                <div className="flex items-center justify-between border-b border-neutral-800 px-2 overflow-x-auto">
                  <div className="flex items-center gap-1">
                    {[
                      { id: 'articular', label: 'Articular 3D', icon: Bone },
                      { id: 'moldear', label: 'Moldear y Detectores', icon: Sliders },
                      { id: 'movimiento', label: 'Movimientos 3D', icon: Activity },
                      { id: 'exportar2d', label: 'Enviar a Capa 2D', icon: Layers },
                    ].map((t) => {
                      const Icon = t.icon;
                      const active = activeTab === t.id;
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => {
                            setActiveTab(t.id as Studio3DTab);
                            if (t.id !== 'moldear') setSculptMode('none');
                          }}
                          className={`px-3 py-2.5 text-xs font-semibold flex items-center gap-1.5 border-b-2 whitespace-nowrap ${
                            active
                              ? 'border-neutral-500 text-white'
                              : 'border-transparent text-neutral-400 hover:text-neutral-200'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          {t.label}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={handleStampCurrentPose}
                    className="px-3 py-1.5 my-1 rounded-xl bg-neutral-700 hover:bg-neutral-700 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0"
                  >
                    <Layers className="w-3.5 h-3.5" />
                    Estampar en 2D
                  </button>
                </div>

                {/* Dock Body */}
                <div className="p-3 max-h-[215px] overflow-y-auto space-y-3">
                  {activeTab === 'articular' && (
                    <div className="space-y-2.5">
                      {/* Joint Pills */}
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                        {jointsList.map((j) => (
                          <button
                            key={j.id}
                            type="button"
                            onClick={() => threeRef.current?.syncJointSelection(j.id)}
                            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap border ${
                              selectedJointId === j.id
                                ? 'bg-neutral-800/20 border-neutral-400 text-neutral-200'
                                : j.standardId
                                ? 'bg-neutral-950 border-neutral-800 text-neutral-200 hover:border-neutral-500/60'
                                : 'bg-neutral-950 border-neutral-800 text-neutral-400'
                            }`}
                          >
                            {j.label}
                          </button>
                        ))}
                      </div>

                      {/* Rotation XYZ Sliders for Selected Joint */}
                      {selectedJointId ? (
                        <div className="grid grid-cols-3 gap-3 bg-neutral-950 border border-neutral-800 rounded-xl p-2.5">
                          {(['x', 'y', 'z'] as const).map((ax) => (
                            <div key={ax}>
                              <div className="flex justify-between text-[11px] mb-1">
                                <span className="font-semibold text-neutral-300 uppercase">Eje {ax}</span>
                                <span className="font-mono text-neutral-300">{jointEulerDeg[ax]}°</span>
                              </div>
                              <input
                                type="range"
                                min={-160}
                                max={160}
                                value={jointEulerDeg[ax]}
                                onChange={(e) => handleJointEulerChange(ax, Number(e.target.value))}
                                className="w-full studio-slider"
                              />
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-neutral-400">
                          Toca cualquier esfera azul en el cuerpo 3D (o elige una junta arriba) para rotarla con el gizmo 3D o con los deslizadores.
                        </p>
                      )}

                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleDetect2DPoseTo3D}
                          className="px-3 py-1.5 rounded-xl bg-neutral-800/25 hover:bg-neutral-800/35 border border-neutral-500/50 text-neutral-200 text-xs font-semibold flex items-center gap-1.5"
                        >
                          <Scan className="w-3.5 h-3.5" />
                          Detectar Dibujo 2D → Pose 3D
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (threeRef.current) {
                              setMotionPlaying(false);
                              reset3DRigPose(threeRef.current.rig);
                              threeRef.current.syncJointSelection(null);
                              threeRef.current.requestRender();
                            }
                          }}
                          className="px-3 py-1.5 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-semibold flex items-center gap-1.5"
                        >
                          <RotateCcw className="w-3.5 h-3.5" />
                          Pose Neutral
                        </button>
                      </div>
                    </div>
                  )}

                  {activeTab === 'moldear' && (
                    <div className="space-y-3">
                      {/* Detectors & Proportion Morphing */}
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-[11px] font-semibold text-neutral-300 mr-1">
                            Moldes rápidos:
                          </span>
                          {[
                            {
                              label: 'Normal',
                              p: DEFAULT_3D_PROPORTIONS,
                            },
                            {
                              label: 'Heroico',
                              p: { headScale: 0.92, chestWidth: 1.28, waistWidth: 0.88, armThickness: 1.25, legThickness: 1.15, heightScale: 1.06 },
                            },
                            {
                              label: 'Chibi',
                              p: { headScale: 1.48, chestWidth: 0.95, waistWidth: 1.05, armThickness: 1.1, legThickness: 1.1, heightScale: 0.78 },
                            },
                            {
                              label: 'Estilizado',
                              p: { headScale: 0.96, chestWidth: 0.92, waistWidth: 0.82, armThickness: 0.84, legThickness: 0.9, heightScale: 1.08 },
                            },
                          ].map((mp) => (
                            <button
                              key={mp.label}
                              type="button"
                              onClick={() => setProportions(mp.p)}
                              className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-800/30 border border-neutral-700 text-[11px] font-semibold text-neutral-200"
                            >
                              {mp.label}
                            </button>
                          ))}
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={handleReRunAutoRig}
                            className="px-2.5 py-1 rounded-lg bg-neutral-800/25 hover:bg-neutral-800/40 border border-neutral-500/50 text-[11px] font-semibold text-neutral-200 flex items-center gap-1"
                            title="Re-analiza la malla 3D con el detector anatómico"
                          >
                            <RefreshCw className="w-3 h-3" />
                            Auto-Rig 3D
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setProportions(DEFAULT_3D_PROPORTIONS);
                              if (threeRef.current) {
                                reset3DSculptOffsets(threeRef.current.rig, DEFAULT_3D_PROPORTIONS);
                                threeRef.current.requestRender();
                              }
                            }}
                            className="px-2.5 py-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-[11px] font-semibold text-neutral-300"
                          >
                            Resetear Molde
                          </button>
                        </div>
                      </div>

                      {/* Zone Proportion Sliders */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 bg-neutral-950 border border-neutral-800 rounded-xl p-2.5">
                        {[
                          { key: 'headScale', label: 'Cabeza', min: 0.6, max: 1.7 },
                          { key: 'chestWidth', label: 'Pecho / Hombros', min: 0.7, max: 1.5 },
                          { key: 'waistWidth', label: 'Cintura / Cadera', min: 0.65, max: 1.45 },
                          { key: 'armThickness', label: 'Brazos', min: 0.65, max: 1.5 },
                          { key: 'legThickness', label: 'Piernas', min: 0.65, max: 1.5 },
                          { key: 'heightScale', label: 'Estatura', min: 0.7, max: 1.25 },
                        ].map((item) => {
                          const val = proportions[item.key as keyof ThreeDRegionProportions];
                          return (
                            <div key={item.key}>
                              <div className="flex justify-between text-[11px] mb-0.5">
                                <span className="text-neutral-300">{item.label}</span>
                                <span className="font-mono text-neutral-300">{Math.round(val * 100)}%</span>
                              </div>
                              <input
                                type="range"
                                min={item.min}
                                max={item.max}
                                step={0.02}
                                value={val}
                                onChange={(e) =>
                                  setProportions((p) => ({
                                    ...p,
                                    [item.key]: Number(e.target.value),
                                  }))
                                }
                                className="w-full studio-slider"
                              />
                            </div>
                          );
                        })}
                      </div>

                      {/* Freeform 3D Sculpting Brush */}
                      <div className="bg-neutral-950 border border-neutral-800 rounded-xl p-2.5 space-y-2">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <span className="text-[11px] font-semibold text-white flex items-center gap-1.5">
                            <Sparkles className="w-3.5 h-3.5 text-neutral-300" />
                            Pincel Escultor 3D (moldear arrastrando sobre el cuerpo)
                          </span>
                          <button
                            type="button"
                            onClick={() => setSculptMirrorX((m) => !m)}
                            className={`px-2 py-0.5 rounded-lg text-[10px] font-semibold border ${
                              sculptMirrorX
                                ? 'bg-neutral-800/25 border-neutral-500/60 text-neutral-200'
                                : 'bg-neutral-900 border-neutral-700 text-neutral-400'
                            }`}
                          >
                            Simetría X {sculptMirrorX ? 'ON' : 'OFF'}
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {(
                            [
                              { id: 'none', label: 'Navegar / Rotar' },
                              { id: 'grab', label: 'Empujar (Grab)' },
                              { id: 'inflate', label: 'Inflar' },
                              { id: 'pinch', label: 'Estrechar' },
                              { id: 'smooth', label: 'Suavizar' },
                            ] as { id: ThreeDSculptMode; label: string }[]
                          ).map((sm) => (
                            <button
                              key={sm.id}
                              type="button"
                              onClick={() => setSculptMode(sm.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                                sculptMode === sm.id
                                  ? 'bg-neutral-700 border-neutral-400 text-white'
                                  : 'bg-neutral-900 border-neutral-800 text-neutral-300'
                              }`}
                            >
                              {sm.label}
                            </button>
                          ))}
                        </div>

                        {sculptMode !== 'none' && (
                          <div className="grid grid-cols-2 gap-3 pt-1">
                            <div>
                              <div className="flex justify-between text-[10px] text-neutral-400 mb-0.5">
                                <span>Radio pincel 3D</span>
                                <span className="font-mono text-neutral-300">{sculptRadius.toFixed(2)}m</span>
                              </div>
                              <input
                                type="range"
                                min={0.06}
                                max={0.55}
                                step={0.02}
                                value={sculptRadius}
                                onChange={(e) => setSculptRadius(Number(e.target.value))}
                                className="w-full studio-slider"
                              />
                            </div>
                            <div>
                              <div className="flex justify-between text-[10px] text-neutral-400 mb-0.5">
                                <span>Fuerza</span>
                                <span className="font-mono text-neutral-300">{Math.round(sculptStrength * 100)}%</span>
                              </div>
                              <input
                                type="range"
                                min={0.15}
                                max={1.5}
                                step={0.05}
                                value={sculptStrength}
                                onChange={(e) => setSculptStrength(Number(e.target.value))}
                                className="w-full studio-slider"
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {activeTab === 'movimiento' && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setMotionPlaying((p) => !p)}
                            className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 ${
                              motionPlaying ? 'bg-neutral-700 text-white' : 'bg-neutral-700 text-white'
                            }`}
                          >
                            {motionPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                            {motionPlaying ? 'Pausar' : 'Reproducir'}
                          </button>

                          <div className="flex items-center gap-1.5 bg-neutral-950 border border-neutral-800 rounded-xl px-2.5 py-1">
                            <span className="text-[11px] text-neutral-400">Fase</span>
                            <input
                              type="range"
                              min={0}
                              max={0.99}
                              step={0.01}
                              value={motionPhase}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setMotionPlaying(false);
                                setMotionPhase(val);
                                applyMotionAtPhase(
                                  motionSource,
                                  activePreset,
                                  activeClipIndex,
                                  val,
                                  motionIntensity
                                );
                              }}
                              className="w-24 sm:w-36 studio-slider"
                            />
                            <span className="text-[10px] font-mono text-neutral-300 w-8 text-right">
                              {Math.round(motionPhase * 100)}%
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] text-neutral-400">Intensidad</span>
                          {[0.65, 1, 1.35].map((lvl) => (
                            <button
                              key={lvl}
                              type="button"
                              onClick={() => {
                                setMotionIntensity(lvl);
                                applyMotionAtPhase(
                                  motionSource,
                                  activePreset,
                                  activeClipIndex,
                                  motionPhase,
                                  lvl
                                );
                              }}
                              className={`px-2 py-1 rounded-lg text-[11px] font-semibold ${
                                Math.abs(motionIntensity - lvl) < 0.05
                                  ? 'bg-neutral-700 text-white'
                                  : 'bg-neutral-800 text-neutral-300'
                              }`}
                            >
                              {lvl < 1 ? 'Suave' : lvl > 1 ? 'Fuerte' : 'Normal'}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Embedded Clips (from .glb/.fbx/.dae/.bvh) */}
                      {rigInfo.clips.length > 0 && (
                        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                          <span className="text-[11px] font-semibold text-neutral-300 shrink-0">
                            Clips del archivo:
                          </span>
                          {rigInfo.clips.map((cname, idx) => (
                            <button
                              key={`${cname}-${idx}`}
                              type="button"
                              onClick={() => {
                                setMotionSource('clip');
                                setActiveClipIndex(idx);
                                setMotionPlaying(true);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold whitespace-nowrap border ${
                                motionSource === 'clip' && activeClipIndex === idx
                                  ? 'bg-neutral-700 border-neutral-400 text-white'
                                  : 'bg-neutral-950 border-neutral-800 text-neutral-300'
                              }`}
                            >
                              {cname}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Standard 8 Motion Presets + Idle / T-Pose */}
                      <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                        {[
                          { id: 'idle', label: 'Reposo' },
                          { id: 'tpose', label: 'T-Pose' },
                          ...BODY_MOTION_PRESETS.map((p) => ({ id: p.id, label: p.label })),
                        ].map((item) => {
                          const isSel = motionSource === 'preset' && activePreset === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => {
                                const id = item.id as BodyPresetId | 'tpose' | 'idle';
                                setMotionSource('preset');
                                setActivePreset(id);
                                applyMotionAtPhase('preset', id, 0, motionPhase, motionIntensity);
                              }}
                              className={`px-2.5 py-1.5 rounded-xl text-xs font-semibold whitespace-nowrap ${
                                isSel
                                  ? 'bg-neutral-700 text-white'
                                  : 'bg-neutral-800 hover:bg-neutral-700 text-neutral-200'
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {activeTab === 'exportar2d' && (
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-semibold text-neutral-300">Estilo visual:</span>
                          {(
                            [
                              { id: 'studio', label: 'Estudio 3D' },
                              { id: 'cel', label: 'Cel / Cómic' },
                              { id: 'silhouette', label: 'Silueta' },
                              { id: 'wireframe', label: 'Malla Guía' },
                            ] as { id: ThreeDRenderStyle; label: string }[]
                          ).map((st) => (
                            <button
                              key={st.id}
                              type="button"
                              onClick={() => setRenderStyle(st.id)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                                renderStyle === st.id
                                  ? 'bg-neutral-700 border-neutral-400 text-white'
                                  : 'bg-neutral-950 border-neutral-800 text-neutral-300'
                              }`}
                            >
                              {st.label}
                            </button>
                          ))}
                        </div>

                        <button
                          type="button"
                          onClick={() => setStampNewLayer((v) => !v)}
                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border ${
                            stampNewLayer
                              ? 'bg-neutral-800/20 border-neutral-500/60 text-neutral-300'
                              : 'bg-neutral-950 border-neutral-800 text-neutral-400'
                          }`}
                        >
                          {stampNewLayer ? 'Crear Capa Ref. 3D' : 'En Capa 2D Actual'}
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={handleStampCurrentPose}
                          className="py-2 px-3 rounded-xl bg-neutral-700 hover:bg-neutral-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                        >
                          <Layers className="w-4 h-4" />
                          Estampar Pose en Capa 2D
                        </button>

                        {!isDrawingOnly && (
                          <div className="flex items-center gap-1">
                            <select
                              value={sequenceFrameCount}
                              onChange={(e) => setSequenceFrameCount(Number(e.target.value))}
                              className="h-full px-2 rounded-xl bg-neutral-950 border border-neutral-700 text-xs text-white font-mono"
                              title="Cantidad de fotogramas a generar"
                            >
                              {[4, 6, 8, 12, 16].map((n) => (
                                <option key={n} value={n}>
                                  {n}f
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={handleStampSequence}
                              className="flex-1 py-2 px-3 rounded-xl bg-neutral-700 hover:bg-neutral-700 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
                            >
                              <Film className="w-4 h-4" />
                              Secuencia → 2D
                            </button>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={handleProject3DSkeletonTo2D}
                          className="py-2 px-3 rounded-xl bg-neutral-800/20 hover:bg-neutral-800/30 border border-neutral-500/50 text-neutral-200 text-xs font-semibold flex items-center justify-center gap-1.5"
                          title="Proyecta las juntas del personaje 3D al Bone Puppet 2D de tu dibujo"
                        >
                          <PersonStanding className="w-4 h-4" />
                          Esqueleto 3D → Puppet 2D
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* FLOATING MODE MINI CONTROLS + RESIZE HANDLE */}
      {floatingMode && (
        <div className="px-2.5 py-1.5 bg-neutral-900 border-t border-neutral-800 space-y-1.5 shrink-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setMotionPlaying((p) => !p)}
              className={`px-2 py-1 rounded-lg text-[11px] font-semibold flex items-center gap-1 ${
                motionPlaying ? 'bg-neutral-700 text-white' : 'bg-neutral-700 text-white'
              }`}
            >
              {motionPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
            </button>
            <input
              type="range"
              min={0.2}
              max={1}
              step={0.05}
              value={floatOpacity}
              onChange={(e) => setFloatOpacity(Number(e.target.value))}
              className="flex-1 studio-slider"
              title="Opacidad de ventana 3D"
            />
            <button
              type="button"
              onClick={handleStampCurrentPose}
              className="px-2 py-1 rounded-lg bg-neutral-700 hover:bg-neutral-700 text-white text-[11px] font-semibold"
              title="Estampar pose 3D en capa 2D"
            >
              2D
            </button>
            <button
              type="button"
              onPointerDown={(e) => {
                e.stopPropagation();
                const sx = e.clientX;
                const sy = e.clientY;
                const ow = floatRect.w;
                const oh = floatRect.h;
                const onMove = (me: PointerEvent) => {
                  setFloatRect((r) => ({
                    ...r,
                    w: Math.max(220, Math.min(640, ow + (me.clientX - sx))),
                    h: Math.max(240, Math.min(680, oh + (me.clientY - sy))),
                  }));
                };
                const onUp = () => {
                  window.removeEventListener('pointermove', onMove);
                  window.removeEventListener('pointerup', onUp);
                };
                window.addEventListener('pointermove', onMove);
                window.addEventListener('pointerup', onUp);
              }}
              className="w-6 h-6 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 flex items-center justify-center cursor-nwse-resize"
              title="Redimensionar ventana 3D"
            >
              <Move className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
