import type {
  DeviceProfile,
  HeatmapOptions,
  ZoneLevel,
} from '../shared/types';
import { EFFORT_THRESHOLDS, evaluatePointNormalized } from './models';

interface RGB {
  r: number;
  g: number;
  b: number;
}

const COLOR_NATURAL: RGB = { r: 34, g: 197, b: 94 }; // #22C55E
const COLOR_STRETCH: RGB = { r: 250, g: 204, b: 21 }; // #FACC15
const COLOR_HARD: RGB = { r: 239, g: 68, b: 68 }; // #EF4444
const COLOR_VIEW_ONLY: RGB = { r: 56, g: 189, b: 248 }; // #38BDF8
const COLOR_HINGE: RGB = { r: 168, g: 85, b: 247 }; // #A855F7

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(c1: RGB, c2: RGB, t: number): RGB {
  const clamped = Math.max(0, Math.min(1, t));
  return {
    r: Math.round(lerp(c1.r, c2.r, clamped)),
    g: Math.round(lerp(c1.g, c2.g, clamped)),
    b: Math.round(lerp(c1.b, c2.b, clamped)),
  };
}

function effortToGradientColor(effort: number, zone: ZoneLevel): RGB {
  if (zone === 'view-only') {
    return COLOR_VIEW_ONLY;
  }
  const t1 = EFFORT_THRESHOLDS.naturalMax;
  const t2 = EFFORT_THRESHOLDS.stretchMax;

  if (effort <= t1) {
    const t = effort / t1;
    // Deep emerald to bright green-lime near boundary
    return lerpColor(COLOR_NATURAL, { r: 132, g: 204, b: 22 }, t * 0.45);
  }
  if (effort <= t2) {
    const t = (effort - t1) / (t2 - t1);
    return lerpColor(COLOR_STRETCH, { r: 249, g: 115, b: 22 }, t * 0.55);
  }
  const t = (effort - t2) / (1 - t2);
  return lerpColor({ r: 249, g: 115, b: 22 }, COLOR_HARD, Math.min(1, 0.35 + t * 0.65));
}

function zoneToFlatColor(zone: ZoneLevel): RGB {
  switch (zone) {
    case 'natural':
      return COLOR_NATURAL;
    case 'stretch':
      return COLOR_STRETCH;
    case 'hard':
      return COLOR_HARD;
    case 'view-only':
      return COLOR_VIEW_ONLY;
    case 'hinge':
      return COLOR_HINGE;
  }
}

/**
 * Renders the parametric ergonomic heatmap directly onto a 2D HTMLCanvasElement.
 */
export function renderHeatmapToCanvas(
  canvas: HTMLCanvasElement,
  device: DeviceProfile,
  options: HeatmapOptions,
  targetWidth: number,
  targetHeight: number
): void {
  const w = Math.max(16, Math.round(targetWidth));
  const h = Math.max(16, Math.round(targetHeight));
  canvas.width = w;
  canvas.height = h;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const imageData = ctx.createImageData(w, h);
  const data = imageData.data;

  // Pre-evaluate grid so Zones mode can draw crisp contour borders
  const zoneGrid = new Uint8Array(w * h);
  const effortGrid = new Float32Array(w * h);
  const hingeGrid = new Uint8Array(w * h);

  const zoneToCode = (z: ZoneLevel): number => {
    switch (z) {
      case 'natural':
        return 1;
      case 'stretch':
        return 2;
      case 'hard':
        return 3;
      case 'view-only':
        return 4;
      case 'hinge':
        return 5;
    }
  };

  for (let y = 0; y < h; y++) {
    const yNorm = (y + 0.5) / h;
    for (let x = 0; x < w; x++) {
      const xNorm = (x + 0.5) / w;
      const sample = evaluatePointNormalized(xNorm, yNorm, device, options);
      const idx = y * w + x;
      effortGrid[idx] = sample.effort;
      hingeGrid[idx] = sample.inHinge ? 1 : 0;

      // When showHinge is off, render underlying zone instead of hinge band
      const displayZone: ZoneLevel =
        sample.inHinge && !options.showHinge
          ? sample.effort <= EFFORT_THRESHOLDS.naturalMax
            ? 'natural'
            : sample.effort <= EFFORT_THRESHOLDS.stretchMax
              ? 'stretch'
              : 'hard'
          : sample.zone;
      zoneGrid[idx] = zoneToCode(displayZone);
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = y * w + x;
      const code = zoneGrid[idx];
      const zone: ZoneLevel =
        code === 1
          ? 'natural'
          : code === 2
            ? 'stretch'
            : code === 3
              ? 'hard'
              : code === 4
                ? 'view-only'
                : 'hinge';

      let color: RGB;
      let alpha = 255;

      if (options.style === 'heatmap') {
        color = effortToGradientColor(effortGrid[idx], zone);
      } else {
        color = zoneToFlatColor(zone);
        // Detect boundary pixel for crisp contour line in Zones mode
        const isBorder =
          (x + 1 < w && zoneGrid[idx + 1] !== code) ||
          (y + 1 < h && zoneGrid[idx + w] !== code);
        if (isBorder) {
          color = {
            r: Math.max(0, Math.round(color.r * 0.65)),
            g: Math.max(0, Math.round(color.g * 0.65)),
            b: Math.max(0, Math.round(color.b * 0.65)),
          };
        }
      }

      // Diagonal hatching for foldable hinge dead zone
      if (options.showHinge && hingeGrid[idx] === 1) {
        const stripe = ((x + y) % 10) < 4;
        color = stripe
          ? COLOR_HINGE
          : lerpColor(color, COLOR_HINGE, 0.35);
      }

      const p = idx * 4;
      data[p] = color.r;
      data[p + 1] = color.g;
      data[p + 2] = color.b;
      data[p + 3] = alpha;
    }
  }

  ctx.putImageData(imageData, 0, 0);

  // Draw crisp center crease line if hinge is shown
  if (options.showHinge && device.hinge) {
    const rotated = options.orientation !== device.defaultOrientation;
    const axis = rotated
      ? device.hinge.axis === 'horizontal'
        ? 'vertical'
        : 'horizontal'
      : device.hinge.axis;

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.lineWidth = Math.max(1.5, Math.min(w, h) * 0.008);
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    if (axis === 'horizontal') {
      const cy = Math.round(h * device.hinge.position);
      ctx.moveTo(0, cy);
      ctx.lineTo(w, cy);
    } else {
      const cx = Math.round(w * device.hinge.position);
      ctx.moveTo(cx, 0);
      ctx.lineTo(cx, h);
    }
    ctx.stroke();
    ctx.restore();
  }
}

/**
 * Generates an optimized PNG Uint8Array for Figma's `figma.createImage(bytes)`.
 * Uses ~220px on the short side for fast generation (<30ms) and small file size (~15-40KB).
 */
export async function renderHeatmapPngBytes(
  device: DeviceProfile,
  options: HeatmapOptions,
  frameWidth: number,
  frameHeight: number
): Promise<Uint8Array> {
  const shortSide = 220;
  const ratio = Math.max(0.2, Math.min(5, frameWidth / Math.max(1, frameHeight)));
  const canvasW = ratio >= 1 ? Math.round(shortSide * ratio) : shortSide;
  const canvasH = ratio >= 1 ? shortSide : Math.round(shortSide / ratio);

  const canvas = document.createElement('canvas');
  renderHeatmapToCanvas(canvas, device, options, canvasW, canvasH);

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, 'image/png')
  );
  if (!blob) {
    throw new Error('Failed to encode heatmap canvas to PNG');
  }
  const buffer = await blob.arrayBuffer();
  return new Uint8Array(buffer);
}

/**
 * Builds a concise human-readable scenario subtitle for UI & Figma legend.
 */
export function formatScenarioSubtitle(
  device: DeviceProfile,
  options: HeatmapOptions
): string {
  switch (device.ergonomicModel) {
    case 'smartphone': {
      const gripLabels = {
        right: 'Right hand',
        left: 'Left hand',
        'two-thumb': 'Two thumbs',
        cradled: 'Cradled',
      };
      return `${gripLabels[options.smartphoneGrip]} · Hand ${options.handSize}`;
    }
    case 'foldable-flip': {
      if (options.foldableMode === 'flex') {
        return 'Flex Mode (View + Controls)';
      }
      const gripLabels = {
        right: 'Right hand',
        left: 'Left hand',
        'two-thumb': 'Two thumbs',
        cradled: 'Cradled',
      };
      return `${gripLabels[options.smartphoneGrip]} · Hand ${options.handSize} · Hinge`;
    }
    case 'foldable-fold': {
      const grip = options.tabletGrip === 'two-hand' ? 'Two-hand grip' : 'Desk / Lap';
      return `${grip} · Hand ${options.handSize} · Hinge`;
    }
    case 'tablet': {
      const grip = options.tabletGrip === 'two-hand' ? 'Two-hand grip' : 'Desk / Lap';
      return `${grip} · Hand ${options.handSize}`;
    }
    case 'kiosk': {
      const profiles = {
        standing: 'Standing Adult',
        ada: 'ADA Wheelchair',
        universal: 'Universal (ADA + Standing)',
        child: 'Child',
      };
      const shelf = options.kioskHasShelf ? ' · Shelf' : '';
      return `${profiles[options.kioskProfile]} · ${options.kioskMountHeightMm} mm${shelf}`;
    }
    case 'smart-display': {
      return options.smartDisplayMount === 'countertop'
        ? 'Countertop / Nightstand'
        : 'Wall-mounted';
    }
  }
}
