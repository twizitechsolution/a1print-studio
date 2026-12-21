import { ShapeDefinition } from '../lib/shapeLibrary';
import { firebaseCloudDb } from '../config/firebase';

export interface CustomFontAsset {
  id: string;
  name: string;
  format: string;
  dataUrl: string;
  createdAt: string;
}

const CUSTOM_SHAPES_KEY = 'a1print_custom_shapes_v1';
const CUSTOM_FONTS_KEY = 'a1print_custom_fonts_v1';

// ============================================================
// 1. CUSTOM SVG SHAPES (localStorage + Firestore persistent)
// ============================================================

export function getCustomShapes(): ShapeDefinition[] {
  try {
    const raw = localStorage.getItem(CUSTOM_SHAPES_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomShapesLocal(shapes: ShapeDefinition[]) {
  try {
    localStorage.setItem(CUSTOM_SHAPES_KEY, JSON.stringify(shapes));
  } catch (e) {
    console.warn('Could not save custom shapes locally:', e);
  }
}

export async function syncCustomShapesFromCloud(): Promise<ShapeDefinition[]> {
  const local = getCustomShapes();
  try {
    const cloud = await firebaseCloudDb.getCollection('custom_shapes');
    if (cloud && cloud.length > 0) {
      const map = new Map<string, ShapeDefinition>();
      local.forEach((s) => s?.id && map.set(s.id, s));
      cloud.forEach((s: any) => s?.id && s?.svgPath && map.set(s.id, s));
      const merged = Array.from(map.values());
      saveCustomShapesLocal(merged);
      return merged;
    }
  } catch (e) {
    console.warn('Custom shapes cloud sync fallback:', e);
  }
  return local;
}

/**
 * Parses an uploaded SVG file into a reusable ShapeDefinition (supports <path d="...">, <circle>, <rect>, <polygon>).
 */
export async function parseSvgFileToShape(file: File): Promise<ShapeDefinition> {
  const svgText = await file.text();
  const parser = new DOMParser();
  const doc = parser.parseFromString(svgText, 'image/svg+xml');
  const svgEl = doc.querySelector('svg');
  if (!svgEl) {
    throw new Error('Invalid SVG file: no <svg> root element found.');
  }

  let viewBox = svgEl.getAttribute('viewBox') || '';
  if (!viewBox) {
    const w = parseFloat(svgEl.getAttribute('width') || '100') || 100;
    const h = parseFloat(svgEl.getAttribute('height') || '100') || 100;
    viewBox = `0 0 ${w} ${h}`;
  }

  const pathParts: string[] = [];

  doc.querySelectorAll('path').forEach((p) => {
    const d = p.getAttribute('d');
    if (d && d.trim()) pathParts.push(d.trim());
  });

  if (pathParts.length === 0) {
    doc.querySelectorAll('polygon').forEach((poly) => {
      const pts = (poly.getAttribute('points') || '').trim().split(/\s+/);
      if (pts.length >= 3) {
        pathParts.push(`M ${pts.join(' L ')} Z`);
      }
    });
  }

  if (pathParts.length === 0) {
    doc.querySelectorAll('circle').forEach((c) => {
      const cx = parseFloat(c.getAttribute('cx') || '50');
      const cy = parseFloat(c.getAttribute('cy') || '50');
      const r = parseFloat(c.getAttribute('r') || '45');
      pathParts.push(`M ${cx - r},${cy} A ${r},${r} 0 1,0 ${cx + r},${cy} A ${r},${r} 0 1,0 ${cx - r},${cy} Z`);
    });
  }

  if (pathParts.length === 0) {
    doc.querySelectorAll('rect').forEach((rect) => {
      const x = parseFloat(rect.getAttribute('x') || '0');
      const y = parseFloat(rect.getAttribute('y') || '0');
      const w = parseFloat(rect.getAttribute('width') || '100');
      const h = parseFloat(rect.getAttribute('height') || '100');
      pathParts.push(`M ${x},${y} H ${x + w} V ${y + h} H ${x} Z`);
    });
  }

  if (pathParts.length === 0) {
    throw new Error('Could not find a valid <path>, <polygon>, <circle>, or <rect> inside this SVG file.');
  }

  const cleanName = file.name.replace(/\.svg$/i, '').replace(/[-_]+/g, ' ').trim() || 'Custom Shape';
  const id = `custom-shape-${Date.now()}`;

  const shape: ShapeDefinition = {
    id,
    name: cleanName,
    category: 'custom' as any,
    svgPath: pathParts.join(' '),
    viewBox,
  };

  const existing = getCustomShapes();
  const updated = [shape, ...existing];
  saveCustomShapesLocal(updated);

  try {
    await firebaseCloudDb.setDocument('custom_shapes', id, shape);
  } catch (e) {
    console.warn('Saved custom shape locally; cloud sync pending:', e);
  }

  return shape;
}

// ============================================================
// 2. CUSTOM FONTS (TTF / OTF / WOFF / WOFF2 / SVG)
// ============================================================

export function getCustomFonts(): CustomFontAsset[] {
  try {
    const raw = localStorage.getItem(CUSTOM_FONTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveCustomFontsLocal(fonts: CustomFontAsset[]) {
  try {
    localStorage.setItem(CUSTOM_FONTS_KEY, JSON.stringify(fonts));
  } catch (e) {
    console.warn('Could not save custom fonts locally:', e);
  }
}

const injectedFontNames = new Set<string>();

export async function registerCustomFontInBrowser(font: CustomFontAsset): Promise<void> {
  if (typeof document === 'undefined' || !font?.name || !font?.dataUrl) return;
  if (injectedFontNames.has(font.name)) return;

  try {
    if (font.format === 'svg') {
      // SVG fonts use @font-face style tag fallback
      const styleId = `custom-font-${font.id}`;
      if (!document.getElementById(styleId)) {
        const style = document.createElement('style');
        style.id = styleId;
        style.textContent = `@font-face { font-family: "${font.name}"; src: url("${font.dataUrl}") format("svg"); font-display: swap; }`;
        document.head.appendChild(style);
      }
    } else {
      const face = new FontFace(font.name, `url("${font.dataUrl}")`);
      const loaded = await face.load();
      document.fonts.add(loaded);
    }
    injectedFontNames.add(font.name);
  } catch (e) {
    console.warn(`Font registration fallback for "${font.name}":`, e);
  }
}

export async function syncCustomFontsFromCloud(): Promise<CustomFontAsset[]> {
  const local = getCustomFonts();
  await Promise.all(local.map(registerCustomFontInBrowser));
  try {
    const cloud = await firebaseCloudDb.getCollection('custom_fonts');
    if (cloud && cloud.length > 0) {
      const map = new Map<string, CustomFontAsset>();
      local.forEach((f) => f?.id && map.set(f.id, f));
      cloud.forEach((f: any) => f?.id && f?.dataUrl && map.set(f.id, f));
      const merged = Array.from(map.values());
      saveCustomFontsLocal(merged);
      await Promise.all(merged.map(registerCustomFontInBrowser));
      return merged;
    }
  } catch (e) {
    console.warn('Custom fonts cloud sync fallback:', e);
  }
  return local;
}

export async function uploadAndSaveCustomFont(file: File): Promise<CustomFontAsset> {
  const ext = (file.name.split('.').pop() || '').toLowerCase();
  if (!['ttf', 'otf', 'woff', 'woff2', 'svg'].includes(ext)) {
    throw new Error('Please upload a valid font file (.ttf, .otf, .woff, .woff2, or .svg).');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read font file.'));
    reader.readAsDataURL(file);
  });

  const cleanName = file.name.replace(/\.(ttf|otf|woff2?|svg)$/i, '').replace(/[-_]+/g, ' ').trim() || 'Custom Font';
  const id = `custom-font-${Date.now()}`;

  const font: CustomFontAsset = {
    id,
    name: cleanName,
    format: ext,
    dataUrl,
    createdAt: new Date().toISOString(),
  };

  await registerCustomFontInBrowser(font);

  const existing = getCustomFonts().filter((f) => f.name.toLowerCase() !== cleanName.toLowerCase());
  const updated = [font, ...existing];
  saveCustomFontsLocal(updated);

  try {
    await firebaseCloudDb.setDocument('custom_fonts', id, font);
  } catch (e) {
    console.warn('Saved custom font locally; cloud sync pending:', e);
  }

  return font;
}
