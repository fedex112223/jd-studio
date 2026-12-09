import {
  Project,
  LayerMeta,
  Frame,
  CanvasElement,
  CustomBrush,
  MaterialItem,
  DynamicBackgroundConfig,
  MaterialCategory,
} from '../types/animation';

export interface JdImportResult {
  project: Project;
  importedMaterials: MaterialItem[];
  importedBrushes: CustomBrush[];
  summaryMessage: string;
}

export function parseAndImportJdFile(rawJsonString: string, existingMaterials: MaterialItem[] = []): JdImportResult {
  let parsed: any;
  try {
    parsed = JSON.parse(rawJsonString);
  } catch (err: any) {
    throw new Error(`El archivo .jd no contiene un JSON válido: ${err?.message || 'Error de sintaxis'}`);
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Estructura de archivo .jd vacía o inválida.');
  }

  // Support both direct Project structure or wrapper object { project, brushes, materials, characterParts, dynamicBackground }
  const projData = parsed.project && typeof parsed.project === 'object' ? parsed.project : parsed;

  const width = Math.max(128, Math.min(8192, Number(projData.width) || 1080));
  const height = Math.max(128, Math.min(8192, Number(projData.height) || 1920));
  const dpi = Number(projData.dpi) || 150;
  const fps = Number(projData.fps) || 12;
  const paperColor = projData.paperColor || '#ffffff';
  const name = projData.name || parsed.name || 'Proyecto JD importado';
  const mode = projData.mode || 'animation';

  // 1. Extract Brushes (customBrushes, brushes, brushPack)
  const rawBrushes = parsed.customBrushes || parsed.brushes || parsed.brushPack || projData.customBrushes || [];
  const importedBrushes: CustomBrush[] = Array.isArray(rawBrushes)
    ? rawBrushes.map((b: any, i: number) => ({
        id: b.id || `brush-jd-${Date.now()}-${i}`,
        name: b.name || `Pincel JD ${i + 1}`,
        dataUrl: b.dataUrl || b.icon || '',
        spacing: typeof b.spacing === 'number' ? b.spacing : 12,
      })).filter((b: CustomBrush) => !!b.dataUrl)
    : [];

  // 2. Extract Dynamic Backgrounds
  const dynamicBackground: DynamicBackgroundConfig | null =
    parsed.dynamicBackground || projData.dynamicBackground || null;

  // 3. Extract Materials & 3D/2D Objects (furniture, computers, phones, desks, chairs, objects)
  const rawMaterials = parsed.materials || parsed.materialItems || projData.materials || [];
  const importedMaterials: MaterialItem[] = [];

  if (Array.isArray(rawMaterials)) {
    for (const [i, m] of rawMaterials.entries()) {
      if (!m || !m.dataUrl) continue;
      const catInput = (m.category || m.type || 'Otros').toString().toLowerCase();
      let category: MaterialCategory = 'Otros';
      if (catInput.includes('ojo') || catInput.includes('eye')) category = 'Ojos';
      else if (catInput.includes('boca') || catInput.includes('mouth')) category = 'Bocas';
      else if (catInput.includes('cara') || catInput.includes('face') || catInput.includes('head')) category = 'Caras';
      else if (catInput.includes('cuerpo') || catInput.includes('body')) category = 'Cuerpos';
      else if (catInput.includes('fondo') || catInput.includes('background') || catInput.includes('dyn')) category = 'Fondos Dinámicos';
      else category = 'Otros';

      const matItem: MaterialItem = {
        id: m.id || `mat-jd-${Date.now()}-${i}`,
        name: m.name || `Objeto / Material ${i + 1}`,
        category,
        dataUrl: m.dataUrl,
        width: Number(m.width) || 200,
        height: Number(m.height) || 200,
        createdAt: Number(m.createdAt) || Date.now(),
        dynamicBackgroundId: m.dynamicBackgroundId,
        customDynamicBackground: m.customDynamicBackground,
      };
      importedMaterials.push(matItem);
    }
  }

  // 4. Extract Layers & Frames (including Character Parts)
  let layers: LayerMeta[] = [];
  if (Array.isArray(projData.layers) && projData.layers.length > 0) {
    layers = projData.layers.map((l: any, i: number) => ({
      id: l.id || `layer-${i}-${Date.now()}`,
      name: l.name || `Capa ${i + 1}`,
      visible: typeof l.visible === 'boolean' ? l.visible : true,
      opacity: typeof l.opacity === 'number' ? l.opacity : 1,
      locked: !!l.locked,
    }));
  }

  // Character Parts mapping (eyes, mouths, heads, bodies, accessories)
  const rawCharacterParts = parsed.characterParts || projData.characterParts;
  if (Array.isArray(rawCharacterParts) && rawCharacterParts.length > 0) {
    // Ensure we have layers for character parts if not already present
    const partLayersToAdd = [
      { key: 'body', name: 'Cuerpo / Torso' },
      { key: 'head', name: 'Cabeza' },
      { key: 'eyes', name: 'Ojos' },
      { key: 'mouth', name: 'Boca' },
      { key: 'accessory', name: 'Accesorios y Muebles' },
    ];

    for (const pl of partLayersToAdd) {
      if (!layers.some((l) => l.name.toLowerCase().includes(pl.key))) {
        layers.push({
          id: `layer-part-${pl.key}-${Date.now()}`,
          name: pl.name,
          visible: true,
          opacity: 1,
        });
      }
    }
  }

  if (layers.length === 0) {
    layers = [
      { id: 'layer-bg', name: 'Fondo 3D / Escenario', visible: true, opacity: 1 },
      { id: 'layer-body', name: 'Cuerpo y Partes', visible: true, opacity: 1 },
      { id: 'layer-ink', name: 'Tinta Principal', visible: true, opacity: 1 },
    ];
  }

  let frames: Frame[] = [];
  if (Array.isArray(projData.frames) && projData.frames.length > 0) {
    frames = projData.frames.map((f: any, fIdx: number) => {
      const elements: CanvasElement[] = Array.isArray(f.elements)
        ? f.elements.map((el: any, elIdx: number) => ({
            id: el.id || `el-${fIdx}-${elIdx}-${Date.now()}`,
            layerId: el.layerId || layers[0].id,
            type: el.type || 'bitmap',
            x: Number(el.x) || Math.round(width * 0.25),
            y: Number(el.y) || Math.round(height * 0.25),
            width: Number(el.width) || 200,
            height: Number(el.height) || 200,
            endX: el.endX !== undefined ? Number(el.endX) : undefined,
            endY: el.endY !== undefined ? Number(el.endY) : undefined,
            radius: el.radius !== undefined ? Number(el.radius) : undefined,
            points: Array.isArray(el.points) ? el.points : undefined,
            dataUrl: el.dataUrl || '',
            fill: el.fill || 'transparent',
            stroke: el.stroke || 'transparent',
            strokeWidth: Number(el.strokeWidth) || 0,
            opacity: Number(el.opacity) || 1,
            brushStyle: el.brushStyle,
          }))
        : [];
      return {
        id: f.id || `frame-${fIdx}-${Date.now()}`,
        elements,
      };
    });
  } else {
    // Default 1 frame with elements from characterParts if any
    const defaultElements: CanvasElement[] = [];
    if (Array.isArray(rawCharacterParts)) {
      for (const [cpIdx, cp] of rawCharacterParts.entries()) {
        if (!cp || !cp.dataUrl) continue;
        const targetLayer = layers.find((l) => l.name.toLowerCase().includes(cp.partType)) || layers[0];
        defaultElements.push({
          id: `cp-el-${cpIdx}-${Date.now()}`,
          layerId: targetLayer.id,
          type: 'bitmap',
          x: Math.round(width * 0.35 + (cpIdx * 20) % 100),
          y: Math.round(height * 0.35 + (cpIdx * 20) % 100),
          width: Number(cp.width) || 250,
          height: Number(cp.height) || 250,
          dataUrl: cp.dataUrl,
          fill: 'transparent',
          stroke: 'transparent',
          strokeWidth: 0,
          opacity: 1,
        });
      }
    }

    frames = [
      {
        id: `frame-0-${Date.now()}`,
        elements: defaultElements,
      },
    ];
  }

  const finalProject: Project = {
    id: `proj-jd-${Date.now()}`,
    name,
    mode,
    width,
    height,
    dpi,
    fps,
    paperColor,
    updatedAt: Date.now(),
    layers,
    frames,
    customBrushes: importedBrushes.length > 0 ? importedBrushes : projData.customBrushes || [],
    dynamicBackground: dynamicBackground || projData.dynamicBackground || null,
  };

  const partsCount = Array.isArray(rawCharacterParts) ? rawCharacterParts.length : 0;
  const matsCount = importedMaterials.length;
  const brushCount = importedBrushes.length;

  let summaryMessage = `¡Proyecto .jd importado con éxito: "${name}" (${width}x${height}px)!`;
  const details: string[] = [];
  if (brushCount > 0) details.push(`${brushCount} pinceles/texturas`);
  if (matsCount > 0) details.push(`${matsCount} materiales/objetos 2D-3D`);
  if (partsCount > 0) details.push(`${partsCount} partes modulares de personajes`);
  if (dynamicBackground?.enabled) details.push(`fondo dinámico (${dynamicBackground.presetId})`);

  if (details.length > 0) {
    summaryMessage += ` Incluye: ${details.join(', ')}.`;
  }

  return {
    project: finalProject,
    importedMaterials,
    importedBrushes,
    summaryMessage,
  };
}
