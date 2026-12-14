import { getOrientedPhysicalMm } from '../data/devices';
import type {
  DeviceProfile,
  EffortSample,
  HandSize,
  HeatmapOptions,
  Orientation,
  ZoneLevel,
} from '../shared/types';

export const HAND_SCALE: Record<HandSize, number> = {
  S: 0.88,
  M: 1.0,
  L: 1.12,
};

/**
 * Thresholds mapping continuous effort (0..1) into discrete ergonomic zones.
 */
export const EFFORT_THRESHOLDS = {
  naturalMax: 0.38,
  stretchMax: 0.72,
} as const;

export function clamp01(v: number): number {
  if (v <= 0) return 0;
  if (v >= 1) return 1;
  return v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  if (edge0 === edge1) return x < edge0 ? 0 : 1;
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

export function effortToZone(effort: number): ZoneLevel {
  if (effort <= EFFORT_THRESHOLDS.naturalMax) return 'natural';
  if (effort <= EFFORT_THRESHOLDS.stretchMax) return 'stretch';
  return 'hard';
}

/**
 * Computes single-thumb effort in physical millimeters from a side pivot.
 * Based on Steven Hoober (2013) & Scott Hurff (2014) anatomical thumb arc.
 */
function singleThumbEffortMm(
  xMm: number,
  yMm: number,
  widthMm: number,
  heightMm: number,
  side: 'right' | 'left',
  handScale: number
): number {
  const localX = side === 'right' ? xMm : widthMm - xMm;
  // Thumb CMC joint sits just outside the device edge, ~20% up from the bottom.
  const pivotX = widthMm + 4 * handScale;
  const pivotY = heightMm * 0.82;

  const dx = pivotX - localX; // positive moving inward (left for right-hand)
  const dy = pivotY - yMm; // positive moving upward

  // Rotate slightly (~28 deg) so natural diagonal thumb sweep has lowest strain
  const angle = (28 * Math.PI) / 180;
  const cosA = Math.cos(angle);
  const sinA = Math.sin(angle);
  const u = dx * cosA + dy * sinA; // along natural diagonal sweep
  const v = -dx * sinA + dy * cosA; // perpendicular to sweep

  // Slight anisotropy: perpendicular bending is slightly harder than sweeping along the arc
  const effectiveDist = Math.sqrt(u * u + (v * 1.12) * (v * 1.12));

  const innerTightMm = 23 * handScale;
  const naturalOuterMm = 62 * handScale;
  const stretchOuterMm = 88 * handScale;

  // Outer reach strain (far from thumb pivot)
  let outerEffort: number;
  if (effectiveDist <= naturalOuterMm) {
    outerEffort =
      EFFORT_THRESHOLDS.naturalMax *
      Math.pow(effectiveDist / naturalOuterMm, 1.5);
  } else if (effectiveDist <= stretchOuterMm) {
    const t =
      (effectiveDist - naturalOuterMm) / (stretchOuterMm - naturalOuterMm);
    outerEffort =
      EFFORT_THRESHOLDS.naturalMax +
      t * (EFFORT_THRESHOLDS.stretchMax - EFFORT_THRESHOLDS.naturalMax);
  } else {
    const extra = (effectiveDist - stretchOuterMm) / (38 * handScale);
    outerEffort =
      EFFORT_THRESHOLDS.stretchMax +
      clamp01(extra) * (1 - EFFORT_THRESHOLDS.stretchMax);
  }

  // Tight tuck strain right under the base of the thumb (bottom-right corner for right hand)
  let tuckEffort = 0;
  if (effectiveDist < innerTightMm) {
    const t = (innerTightMm - effectiveDist) / innerTightMm;
    tuckEffort = 0.22 + t * 0.36; // transitions softly into yellow stretch zone
  }

  return clamp01(Math.max(outerEffort, tuckEffort));
}

function smartphoneEffort(
  xMm: number,
  yMm: number,
  widthMm: number,
  heightMm: number,
  options: HeatmapOptions
): number {
  const scale = HAND_SCALE[options.handSize];

  switch (options.smartphoneGrip) {
    case 'right':
      return singleThumbEffortMm(xMm, yMm, widthMm, heightMm, 'right', scale);
    case 'left':
      return singleThumbEffortMm(xMm, yMm, widthMm, heightMm, 'left', scale);
    case 'two-thumb': {
      const right = singleThumbEffortMm(
        xMm,
        yMm,
        widthMm,
        heightMm,
        'right',
        scale
      );
      const left = singleThumbEffortMm(
        xMm,
        yMm,
        widthMm,
        heightMm,
        'left',
        scale
      );
      return Math.min(right, left);
    }
    case 'cradled': {
      // Holding with one hand, tapping with opposite index finger:
      // Lower 70% and center are natural; extreme top corners become stretch.
      const xNorm = xMm / Math.max(1, widthMm);
      const yNorm = yMm / Math.max(1, heightMm);
      const centerXDist = Math.abs(xNorm - 0.5) * 2; // 0 at center, 1 at edges
      const topFactor = clamp01((0.3 - yNorm) / 0.3); // >0 in top 30%
      const cornerEffort = topFactor * (0.35 + 0.38 * centerXDist);
      const baseEffort = 0.12 + 0.14 * centerXDist * (1 - yNorm * 0.5);
      return clamp01(Math.max(baseEffort, cornerEffort));
    }
  }
}

function tabletEffort(
  xMm: number,
  yMm: number,
  widthMm: number,
  heightMm: number,
  options: HeatmapOptions
): number {
  const scale = HAND_SCALE[options.handSize];

  if (options.tabletGrip === 'desk') {
    // On desk or lap: index finger easily reaches lower & middle zones; top 20% stretches
    const xNorm = xMm / Math.max(1, widthMm);
    const yNorm = yMm / Math.max(1, heightMm);
    const edgeDist = Math.abs(xNorm - 0.5) * 2;
    const topStrain = smoothstep(0.32, 0.0, yNorm) * (0.45 + 0.25 * edgeDist);
    return clamp01(0.15 + 0.12 * edgeDist + topStrain);
  }

  // Two-handed side grip: pivots on left & right bezels at ~65% from top (35% from bottom)
  const pivotY = heightMm * 0.65;
  const distLeft = Math.hypot(xMm + 6 * scale, (yMm - pivotY) * 1.05);
  const distRight = Math.hypot(
    widthMm - xMm + 6 * scale,
    (yMm - pivotY) * 1.05
  );
  const dist = Math.min(distLeft, distRight);

  const naturalOuterMm = 64 * scale;
  const stretchOuterMm = 94 * scale;

  if (dist <= naturalOuterMm) {
    return (
      EFFORT_THRESHOLDS.naturalMax * Math.pow(dist / naturalOuterMm, 1.35)
    );
  }
  if (dist <= stretchOuterMm) {
    const t = (dist - naturalOuterMm) / (stretchOuterMm - naturalOuterMm);
    return (
      EFFORT_THRESHOLDS.naturalMax +
      t * (EFFORT_THRESHOLDS.stretchMax - EFFORT_THRESHOLDS.naturalMax)
    );
  }
  const extra = (dist - stretchOuterMm) / (45 * scale);
  return clamp01(
    EFFORT_THRESHOLDS.stretchMax +
      clamp01(extra) * (1 - EFFORT_THRESHOLDS.stretchMax)
  );
}

/**
 * Evaluates effort for a single height band from the floor (mm).
 */
function heightBandEffort(
  heightFromFloorMm: number,
  greenMin: number,
  greenMax: number,
  yellowMin: number,
  yellowMax: number
): number {
  if (heightFromFloorMm >= greenMin && heightFromFloorMm <= greenMax) {
    // Slight preference for the middle of the green belt
    const mid = (greenMin + greenMax) / 2;
    const half = Math.max(1, (greenMax - greenMin) / 2);
    const rel = Math.abs(heightFromFloorMm - mid) / half;
    return 0.08 + rel * (EFFORT_THRESHOLDS.naturalMax - 0.12);
  }
  if (heightFromFloorMm > greenMax && heightFromFloorMm <= yellowMax) {
    const t = (heightFromFloorMm - greenMax) / Math.max(1, yellowMax - greenMax);
    return (
      EFFORT_THRESHOLDS.naturalMax +
      t * (EFFORT_THRESHOLDS.stretchMax - EFFORT_THRESHOLDS.naturalMax)
    );
  }
  if (heightFromFloorMm < greenMin && heightFromFloorMm >= yellowMin) {
    const t = (greenMin - heightFromFloorMm) / Math.max(1, greenMin - yellowMin);
    return (
      EFFORT_THRESHOLDS.naturalMax +
      t * (EFFORT_THRESHOLDS.stretchMax - EFFORT_THRESHOLDS.naturalMax)
    );
  }
  // Outside yellow bounds -> Hard / Red
  const excess =
    heightFromFloorMm > yellowMax
      ? heightFromFloorMm - yellowMax
      : yellowMin - heightFromFloorMm;
  return clamp01(
    EFFORT_THRESHOLDS.stretchMax +
      clamp01(excess / 180) * (1 - EFFORT_THRESHOLDS.stretchMax)
  );
}

function kioskEffort(
  xMm: number,
  yMm: number,
  widthMm: number,
  heightMm: number,
  options: HeatmapOptions
): number {
  const heightFromFloorMm = options.kioskMountHeightMm + (heightMm - yMm);

  // Subtle horizontal edge penalty on very wide kiosks
  const xNorm = xMm / Math.max(1, widthMm);
  const sidePenalty = Math.pow(Math.abs(xNorm - 0.5) * 2, 3) * 0.08;

  const adaYellowMax = options.kioskHasShelf ? 1120 : 1220;
  const adaGreenMax = options.kioskHasShelf ? 1040 : 1100;

  const adaEffort = heightBandEffort(
    heightFromFloorMm,
    600,
    adaGreenMax,
    380,
    adaYellowMax
  );
  const standingEffort = heightBandEffort(
    heightFromFloorMm,
    1050,
    1550,
    850,
    1700
  );

  switch (options.kioskProfile) {
    case 'ada':
      return clamp01(adaEffort + sidePenalty);
    case 'standing':
      return clamp01(standingEffort + sidePenalty);
    case 'child':
      return clamp01(
        heightBandEffort(heightFromFloorMm, 650, 1050, 450, 1180) + sidePenalty
      );
    case 'universal':
      // Intersection: comfortable for BOTH wheelchair (ADA) and standing adults
      return clamp01(Math.max(adaEffort, standingEffort) + sidePenalty);
  }
}

function smartDisplayEffort(
  xMm: number,
  yMm: number,
  widthMm: number,
  heightMm: number,
  options: HeatmapOptions
): number {
  const xNorm = xMm / Math.max(1, widthMm);
  const yNorm = yMm / Math.max(1, heightMm);
  const centerEdge = Math.abs(xNorm - 0.5) * 2;

  if (options.smartDisplayMount === 'wall') {
    // Wall-mounted hub: comfortable center & lower third; top 20% hard for shorter users/kids
    let vEffort: number;
    if (yNorm < 0.2) {
      const t = (0.2 - yNorm) / 0.2;
      vEffort =
        EFFORT_THRESHOLDS.stretchMax +
        t * (1 - EFFORT_THRESHOLDS.stretchMax);
    } else if (yNorm < 0.35) {
      const t = (0.35 - yNorm) / 0.15;
      vEffort =
        EFFORT_THRESHOLDS.naturalMax +
        t * (EFFORT_THRESHOLDS.stretchMax - EFFORT_THRESHOLDS.naturalMax);
    } else if (yNorm <= 0.88) {
      vEffort = 0.14 + Math.abs(yNorm - 0.62) * 0.4;
    } else {
      const t = (yNorm - 0.88) / 0.12;
      vEffort = EFFORT_THRESHOLDS.naturalMax + t * 0.22;
    }
    return clamp01(vEffort + centerEdge * 0.08);
  }

  // Countertop / nightstand: lower 40% natural, middle 30% stretch, top 30% hard (glanceable)
  let vEffort: number;
  if (yNorm >= 0.6) {
    // Bottom 40% -> Green (natural)
    const t = (1 - yNorm) / 0.4; // 0 at bottom, 1 at 60%
    vEffort = 0.1 + t * (EFFORT_THRESHOLDS.naturalMax - 0.12);
  } else if (yNorm >= 0.3) {
    // Middle 30% -> Yellow (stretch)
    const t = (0.6 - yNorm) / 0.3;
    vEffort =
      EFFORT_THRESHOLDS.naturalMax +
      t * (EFFORT_THRESHOLDS.stretchMax - EFFORT_THRESHOLDS.naturalMax);
  } else {
    // Top 30% -> Red (glanceable / hard)
    const t = (0.3 - yNorm) / 0.3;
    vEffort =
      EFFORT_THRESHOLDS.stretchMax +
      t * (1 - EFFORT_THRESHOLDS.stretchMax);
  }

  return clamp01(vEffort + centerEdge * 0.07);
}

/**
 * Checks whether a point (xMm, yMm) falls inside the device's foldable hinge dead zone.
 */
export function isPointInHinge(
  xMm: number,
  yMm: number,
  device: DeviceProfile,
  orientation: Orientation
): boolean {
  if (!device.hinge) return false;
  const phys = getOrientedPhysicalMm(device, orientation);
  const rotated = orientation !== device.defaultOrientation;
  const effectiveAxis = rotated
    ? device.hinge.axis === 'horizontal'
      ? 'vertical'
      : 'horizontal'
    : device.hinge.axis;

  if (effectiveAxis === 'horizontal') {
    const hingeY = phys.height * device.hinge.position;
    return Math.abs(yMm - hingeY) <= device.hinge.deadZoneMm;
  }
  const hingeX = phys.width * device.hinge.position;
  return Math.abs(xMm - hingeX) <= device.hinge.deadZoneMm;
}

/**
 * Main entry point: evaluates ergonomic effort and zone classification
 * for a normalized screen coordinate (xNorm in 0..1, yNorm in 0..1).
 */
export function evaluatePointNormalized(
  xNorm: number,
  yNorm: number,
  device: DeviceProfile,
  options: HeatmapOptions
): EffortSample {
  const phys = getOrientedPhysicalMm(device, options.orientation);
  const xMm = clamp01(xNorm) * phys.width;
  const yMm = clamp01(yNorm) * phys.height;

  const inHinge = isPointInHinge(xMm, yMm, device, options.orientation);

  // Special case: Flip device in Flex / Tabletop Mode
  if (
    device.ergonomicModel === 'foldable-flip' &&
    options.foldableMode === 'flex' &&
    device.hinge?.supportsFlexMode
  ) {
    const hingePos = device.hinge.position;
    if (inHinge) {
      return { effort: 0.78, zone: 'hinge', inHinge: true };
    }
    if (yNorm < hingePos) {
      // Upper half = tilted viewing screen
      return { effort: 0.85, zone: 'view-only', inHinge: false };
    }
    // Lower half = horizontal control deck (very comfortable near front/center)
    const lowerY = (yNorm - hingePos) / (1 - hingePos); // 0 near hinge .. 1 at bottom edge
    const edgePenalty = Math.abs(xNorm - 0.5) * 0.16;
    const effort = clamp01(0.14 + (1 - lowerY) * 0.2 + edgePenalty);
    return { effort, zone: effortToZone(effort), inHinge: false };
  }

  let effort: number;
  switch (device.ergonomicModel) {
    case 'smartphone':
    case 'foldable-flip':
      effort = smartphoneEffort(xMm, yMm, phys.width, phys.height, options);
      break;
    case 'foldable-fold':
    case 'tablet':
      effort = tabletEffort(xMm, yMm, phys.width, phys.height, options);
      break;
    case 'kiosk':
      effort = kioskEffort(xMm, yMm, phys.width, phys.height, options);
      break;
    case 'smart-display':
      effort = smartDisplayEffort(xMm, yMm, phys.width, phys.height, options);
      break;
  }

  const zone: ZoneLevel = inHinge ? 'hinge' : effortToZone(effort);
  return { effort, zone, inHinge };
}

/**
 * Returns default HeatmapOptions tailored to a given device profile.
 */
export function createDefaultOptions(
  device: DeviceProfile,
  orientation?: Orientation
): HeatmapOptions {
  return {
    deviceId: device.id,
    orientation: orientation ?? device.defaultOrientation,
    smartphoneGrip: 'right',
    tabletGrip: 'two-hand',
    kioskProfile: 'universal',
    kioskMountHeightMm: device.defaultMountHeightMm ?? 900,
    kioskHasShelf: false,
    smartDisplayMount: device.defaultDisplayMount ?? 'countertop',
    foldableMode: 'flat',
    handSize: 'M',
    style: 'heatmap',
    opacity: 0.4,
    showLegend: true,
    showHinge: Boolean(device.hinge),
  };
}
