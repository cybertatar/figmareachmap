import type {
  DeviceCategory,
  DeviceProfile,
  Dimensions,
  Orientation,
} from '../shared/types';

export const CATEGORY_META: Record<
  DeviceCategory,
  { label: string; shortLabel: string }
> = {
  iphone: { label: 'iPhone', shortLabel: 'iPhone' },
  android: { label: 'Android', shortLabel: 'Android' },
  foldable: { label: 'Foldables', shortLabel: 'Foldable' },
  tablet: { label: 'Tablets', shortLabel: 'Tablet' },
  kiosk: { label: 'Self-Checkout & Kiosks', shortLabel: 'Kiosk' },
  'smart-display': { label: 'Smart Displays', shortLabel: 'Smart Display' },
};

export const DEVICES: DeviceProfile[] = [
  // =========================================================================
  // A. iPhone (SE through iPhone 18 Pro Max & Foldable iPhone Duo)
  // =========================================================================
  {
    id: 'iphone-18-pro',
    name: 'iPhone 18 Pro / 17 / 17 Pro / 16 Pro · 6.3"',
    shortName: 'iPhone 16–18 Pro',
    category: 'iphone',
    viewport: { width: 402, height: 874 },
    physicalMm: { width: 67, height: 145 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 44,
    minSpacingPx: 8,
    safeAreas: { top: 62, bottom: 34 },
    researchRef: 'Hoober (2013), Hurff (2014), Apple HIG (44 pt)',
  },
  {
    id: 'iphone-18-pro-max',
    name: 'iPhone 18 / 17 / 16 Pro Max · 6.9"',
    shortName: 'iPhone Pro Max 6.9"',
    category: 'iphone',
    viewport: { width: 440, height: 956 },
    physicalMm: { width: 74, height: 160 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 44,
    minSpacingPx: 8,
    safeAreas: { top: 62, bottom: 34 },
    researchRef: 'Hoober (2013), Hurff (2014), Apple HIG (44 pt)',
  },
  {
    id: 'iphone-air',
    name: 'iPhone Air (17 Air) · 6.5"',
    shortName: 'iPhone Air 6.5"',
    category: 'iphone',
    viewport: { width: 420, height: 912 },
    physicalMm: { width: 70, height: 152 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 44,
    minSpacingPx: 8,
    safeAreas: { top: 62, bottom: 34 },
    researchRef: 'Hoober (2013), Hurff (2014), Apple HIG (44 pt)',
  },
  {
    id: 'iphone-16-61',
    name: 'iPhone 16 / 16e / 15 · 6.1"',
    shortName: 'iPhone 15 / 16',
    category: 'iphone',
    viewport: { width: 393, height: 852 },
    physicalMm: { width: 65, height: 141 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 44,
    minSpacingPx: 8,
    safeAreas: { top: 59, bottom: 34 },
    researchRef: 'Hoober (2013), Hurff (2014), Apple HIG (44 pt)',
  },
  {
    id: 'iphone-16-plus',
    name: 'iPhone 16 Plus / 15 Plus / 15 Pro Max · 6.7"',
    shortName: 'iPhone 6.7"',
    category: 'iphone',
    viewport: { width: 430, height: 932 },
    physicalMm: { width: 71, height: 155 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 44,
    minSpacingPx: 8,
    safeAreas: { top: 59, bottom: 34 },
    researchRef: 'Hoober (2013), Hurff (2014), Apple HIG (44 pt)',
  },
  {
    id: 'iphone-14-61',
    name: 'iPhone 14 / 13 · 6.1"',
    shortName: 'iPhone 14',
    category: 'iphone',
    viewport: { width: 390, height: 844 },
    physicalMm: { width: 65, height: 141 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 44,
    minSpacingPx: 8,
    safeAreas: { top: 47, bottom: 34 },
    researchRef: 'Hoober (2013), Hurff (2014), Apple HIG (44 pt)',
  },
  {
    id: 'iphone-13-mini',
    name: 'iPhone 13 mini · 5.4"',
    shortName: 'iPhone 13 mini',
    category: 'iphone',
    viewport: { width: 375, height: 812 },
    physicalMm: { width: 58, height: 125 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 44,
    minSpacingPx: 8,
    safeAreas: { top: 50, bottom: 34 },
    researchRef: 'Hoober (2013), Hurff (2014), Apple HIG (44 pt)',
  },
  {
    id: 'iphone-se-3',
    name: 'iPhone SE · 4.7"',
    shortName: 'iPhone SE 4.7"',
    category: 'iphone',
    viewport: { width: 375, height: 667 },
    physicalMm: { width: 58, height: 104 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 44,
    minSpacingPx: 8,
    safeAreas: { top: 20, bottom: 0 },
    researchRef: 'Hoober (2013), Hurff (2014), Apple HIG (44 pt)',
  },

  // =========================================================================
  // B. Android Flagships & Mainstream
  // =========================================================================
  {
    id: 'galaxy-s25-s26',
    name: 'Galaxy S26 / S25 / S24 · 6.2"',
    shortName: 'Galaxy S25/S26',
    category: 'android',
    viewport: { width: 360, height: 780 },
    physicalMm: { width: 65, height: 140 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 48,
    minSpacingPx: 8,
    safeAreas: { top: 36, bottom: 24 },
    researchRef: 'Hoober (2013), Material 3 (48 dp), One UI Ergonomics',
  },
  {
    id: 'galaxy-s25-s26-plus',
    name: 'Galaxy S26+ / S25+ · 6.7"',
    shortName: 'Galaxy S25+/S26+',
    category: 'android',
    viewport: { width: 384, height: 832 },
    physicalMm: { width: 71, height: 154 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 48,
    minSpacingPx: 8,
    safeAreas: { top: 36, bottom: 24 },
    researchRef: 'Hoober (2013), Material 3 (48 dp), One UI Ergonomics',
  },
  {
    id: 'galaxy-s25-s26-ultra',
    name: 'Galaxy S26 / S25 Ultra · 6.9"',
    shortName: 'Galaxy Ultra 6.9"',
    category: 'android',
    viewport: { width: 412, height: 915 },
    physicalMm: { width: 75, height: 160 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 48,
    minSpacingPx: 8,
    safeAreas: { top: 38, bottom: 24 },
    researchRef: 'Hoober (2013), Material 3 (48 dp), One UI Ergonomics',
  },
  {
    id: 'pixel-10-pro',
    name: 'Google Pixel 10 / 10 Pro / 9 · 6.3"',
    shortName: 'Pixel 9/10 Pro',
    category: 'android',
    viewport: { width: 412, height: 915 },
    physicalMm: { width: 68, height: 150 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 48,
    minSpacingPx: 8,
    safeAreas: { top: 40, bottom: 24 },
    researchRef: 'Hoober (2013), Material 3 (48 dp)',
  },
  {
    id: 'pixel-10-pro-xl',
    name: 'Google Pixel 10 / 9 Pro XL · 6.8"',
    shortName: 'Pixel Pro XL',
    category: 'android',
    viewport: { width: 448, height: 998 },
    physicalMm: { width: 73, height: 158 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 48,
    minSpacingPx: 8,
    safeAreas: { top: 42, bottom: 24 },
    researchRef: 'Hoober (2013), Material 3 (48 dp)',
  },
  {
    id: 'android-budget-67',
    name: 'Android Mainstream · 6.6"–6.7"',
    shortName: 'Android 6.7"',
    category: 'android',
    viewport: { width: 360, height: 800 },
    physicalMm: { width: 70, height: 155 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 48,
    minSpacingPx: 8,
    safeAreas: { top: 36, bottom: 24 },
    researchRef: 'Hoober (2013), Material 3 (48 dp)',
  },

  // =========================================================================
  // C. Foldables (iPhone Duo, Galaxy Z Fold 7/8/Ultra, Z Flip 7/8, Pixel Fold)
  // =========================================================================
  {
    id: 'iphone-duo-closed',
    name: 'iPhone Duo (Closed) · 5.5"',
    shortName: 'iPhone Duo Closed',
    category: 'foldable',
    viewport: { width: 466, height: 678 },
    physicalMm: { width: 76, height: 111 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 44,
    minSpacingPx: 8,
    researchRef: 'Apple HIG (44 pt), Hoober (2013)',
  },
  {
    id: 'iphone-duo-open',
    name: 'iPhone Duo (Open) · 7.8"',
    shortName: 'iPhone Duo Open',
    category: 'foldable',
    viewport: { width: 951, height: 669 },
    physicalMm: { width: 156, height: 110 },
    defaultOrientation: 'landscape',
    supportsRotation: true,
    ergonomicModel: 'foldable-fold',
    minTargetPx: 44,
    minSpacingPx: 8,
    hinge: {
      axis: 'vertical',
      position: 0.5,
      deadZoneMm: 10,
      supportsFlexMode: false,
    },
    researchRef: 'Two-Handed Foldable Ergonomics, Apple HIG (44 pt)',
  },
  {
    id: 'galaxy-z-fold-8-cover',
    name: 'Galaxy Z Fold 8 (Cover, 4:3 Wide) · 5.5"',
    shortName: 'Z Fold 8 Cover',
    category: 'foldable',
    viewport: { width: 416, height: 657 },
    physicalMm: { width: 78, height: 118 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 48,
    minSpacingPx: 8,
    researchRef: 'Hoober (2013), Material 3 Adaptive',
  },
  {
    id: 'galaxy-z-fold-8-open',
    name: 'Galaxy Z Fold 8 (Open, 4:3) · 7.6"',
    shortName: 'Z Fold 8 Open',
    category: 'foldable',
    viewport: { width: 816, height: 616 },
    physicalMm: { width: 154, height: 116 },
    defaultOrientation: 'landscape',
    supportsRotation: true,
    ergonomicModel: 'foldable-fold',
    minTargetPx: 48,
    minSpacingPx: 8,
    hinge: {
      axis: 'vertical',
      position: 0.5,
      deadZoneMm: 11,
      supportsFlexMode: false,
    },
    researchRef: 'Android WindowManager, Material 3 Adaptive (Book Hinge)',
  },
  {
    id: 'galaxy-z-fold-8-ultra-cover',
    name: 'Galaxy Z Fold 8 Ultra / Fold 7 (Cover) · 6.5"',
    shortName: 'Z Fold 7/8U Cover',
    category: 'foldable',
    viewport: { width: 360, height: 840 },
    physicalMm: { width: 68, height: 152 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'smartphone',
    minTargetPx: 48,
    minSpacingPx: 8,
    researchRef: 'Hoober (2013), Material 3 Adaptive',
  },
  {
    id: 'galaxy-z-fold-8-ultra-open',
    name: 'Galaxy Z Fold 8 Ultra / Fold 7 (Open) · 8.0"',
    shortName: 'Z Fold 7/8U Open',
    category: 'foldable',
    viewport: { width: 728, height: 656 },
    physicalMm: { width: 138, height: 152 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'foldable-fold',
    minTargetPx: 48,
    minSpacingPx: 8,
    hinge: {
      axis: 'vertical',
      position: 0.5,
      deadZoneMm: 11,
      supportsFlexMode: false,
    },
    researchRef: 'Android WindowManager, Material 3 Adaptive (Book Hinge)',
  },
  {
    id: 'galaxy-z-flip-8-cover',
    name: 'Galaxy Z Flip 8 / Flip 7 (FlexWindow) · 4.1"',
    shortName: 'Z Flip 7/8 Cover',
    category: 'foldable',
    viewport: { width: 350, height: 316 },
    physicalMm: { width: 71, height: 64 },
    defaultOrientation: 'landscape',
    supportsRotation: false,
    ergonomicModel: 'smartphone',
    minTargetPx: 48,
    minSpacingPx: 8,
    researchRef: 'Material 3 Adaptive, Hoober (2013)',
  },
  {
    id: 'galaxy-z-flip-8-open',
    name: 'Galaxy Z Flip 8 / Flip 7 (Open) · 6.9"',
    shortName: 'Z Flip 7/8 Open',
    category: 'foldable',
    viewport: { width: 360, height: 840 },
    physicalMm: { width: 70, height: 162 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'foldable-flip',
    minTargetPx: 48,
    minSpacingPx: 8,
    hinge: {
      axis: 'horizontal',
      position: 0.5,
      deadZoneMm: 11,
      supportsFlexMode: true,
    },
    researchRef: 'Android WindowManager, Material 3 Adaptive (Hinge & Flex Mode)',
  },
  {
    id: 'pixel-10-pro-fold-open',
    name: 'Google Pixel 10 Pro Fold (Open) · 8.0"',
    shortName: 'Pixel Fold Open',
    category: 'foldable',
    viewport: { width: 770, height: 792 },
    physicalMm: { width: 146, height: 150 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'foldable-fold',
    minTargetPx: 48,
    minSpacingPx: 8,
    hinge: {
      axis: 'vertical',
      position: 0.5,
      deadZoneMm: 11,
      supportsFlexMode: false,
    },
    researchRef: 'Material 3 Adaptive (Book Hinge)',
  },

  // =========================================================================
  // D. Tablets
  // =========================================================================
  {
    id: 'ipad-mini-83',
    name: 'iPad mini · 8.3"',
    shortName: 'iPad mini',
    category: 'tablet',
    viewport: { width: 744, height: 1133 },
    physicalMm: { width: 117, height: 178 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'tablet',
    minTargetPx: 44,
    minSpacingPx: 8,
    researchRef: 'Two-Handed Tablet Ergonomics, Apple HIG (44 pt)',
  },
  {
    id: 'ipad-air-pro-11',
    name: 'iPad Air / Pro · 11"',
    shortName: 'iPad 11"',
    category: 'tablet',
    viewport: { width: 834, height: 1194 },
    physicalMm: { width: 160, height: 229 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'tablet',
    minTargetPx: 44,
    minSpacingPx: 8,
    researchRef: 'Two-Handed Tablet Ergonomics, Apple HIG (44 pt)',
  },
  {
    id: 'ipad-pro-13',
    name: 'iPad Pro · 13"',
    shortName: 'iPad Pro 13"',
    category: 'tablet',
    viewport: { width: 1032, height: 1376 },
    physicalMm: { width: 198, height: 264 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'tablet',
    minTargetPx: 44,
    minSpacingPx: 8,
    researchRef: 'Two-Handed Tablet Ergonomics, Apple HIG (44 pt)',
  },
  {
    id: 'galaxy-tab-s10',
    name: 'Galaxy Tab S10 / S11 · 11"–12.4"',
    shortName: 'Android Tablet',
    category: 'tablet',
    viewport: { width: 800, height: 1280 },
    physicalMm: { width: 150, height: 240 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'tablet',
    minTargetPx: 48,
    minSpacingPx: 8,
    researchRef: 'Two-Handed Tablet Ergonomics, Material 3 (48 dp)',
  },

  // =========================================================================
  // E. Self-Checkout & Kiosks (SCO)
  // =========================================================================
  {
    id: 'kiosk-pos-156',
    name: 'Countertop POS / SCO · 15.6"',
    shortName: 'POS 15.6"',
    category: 'kiosk',
    viewport: { width: 1920, height: 1080 },
    physicalMm: { width: 345, height: 194 },
    defaultOrientation: 'landscape',
    supportsRotation: true,
    ergonomicModel: 'kiosk',
    minTargetPx: 56,
    minSpacingPx: 12,
    defaultMountHeightMm: 880,
    researchRef: 'ADA 2010 (380–1220 mm), EN 301 549',
  },
  {
    id: 'kiosk-retail-24',
    name: 'Retail Self-Checkout · 21.5"–24"',
    shortName: 'Retail SCO 24"',
    category: 'kiosk',
    viewport: { width: 1080, height: 1920 },
    physicalMm: { width: 298, height: 530 },
    defaultOrientation: 'portrait',
    supportsRotation: true,
    ergonomicModel: 'kiosk',
    minTargetPx: 52,
    minSpacingPx: 12,
    defaultMountHeightMm: 900,
    researchRef: 'ADA 2010 (380–1220 mm), EN 301 549',
  },
  {
    id: 'kiosk-order-32',
    name: 'Order Kiosk (QSR / Retail) · 32"',
    shortName: 'Order Kiosk 32"',
    category: 'kiosk',
    viewport: { width: 1080, height: 1920 },
    physicalMm: { width: 398, height: 708 },
    defaultOrientation: 'portrait',
    supportsRotation: false,
    ergonomicModel: 'kiosk',
    minTargetPx: 56,
    minSpacingPx: 12,
    defaultMountHeightMm: 880,
    researchRef: 'ADA 2010 (380–1220 mm), EN 301 549',
  },
  {
    id: 'kiosk-tall-43',
    name: 'Tall Terminal · 43"',
    shortName: 'Terminal 43"',
    category: 'kiosk',
    viewport: { width: 1080, height: 1920 },
    physicalMm: { width: 530, height: 942 },
    defaultOrientation: 'portrait',
    supportsRotation: false,
    ergonomicModel: 'kiosk',
    minTargetPx: 56,
    minSpacingPx: 12,
    defaultMountHeightMm: 820,
    researchRef: 'ADA 2010 (380–1220 mm), EN 301 549',
  },

  // =========================================================================
  // F. Smart Displays
  // =========================================================================
  {
    id: 'smart-display-7',
    name: 'Echo Show 5 / Nest Hub · 7"',
    shortName: 'Nest Hub 7"',
    category: 'smart-display',
    viewport: { width: 1024, height: 600 },
    physicalMm: { width: 154, height: 90 },
    defaultOrientation: 'landscape',
    supportsRotation: false,
    ergonomicModel: 'smart-display',
    minTargetPx: 56,
    minSpacingPx: 12,
    defaultDisplayMount: 'countertop',
    researchRef: 'Nest Hub / Echo Show UX (lower 40% reach, 56–64 dp)',
  },
  {
    id: 'smart-display-10',
    name: 'Echo Show 8 / Nest Hub Max · 10"',
    shortName: 'Nest Hub Max 10"',
    category: 'smart-display',
    viewport: { width: 1280, height: 800 },
    physicalMm: { width: 216, height: 135 },
    defaultOrientation: 'landscape',
    supportsRotation: false,
    ergonomicModel: 'smart-display',
    minTargetPx: 60,
    minSpacingPx: 12,
    defaultDisplayMount: 'countertop',
    researchRef: 'Nest Hub / Echo Show UX (lower 40% reach, 56–64 dp)',
  },
  {
    id: 'yandex-duo-max-105',
    name: 'Yandex Station Duo Max · 10.5"',
    shortName: 'Station Duo Max',
    category: 'smart-display',
    viewport: { width: 1920, height: 1200 },
    physicalMm: { width: 226, height: 141 },
    defaultOrientation: 'landscape',
    supportsRotation: true,
    ergonomicModel: 'smart-display',
    minTargetPx: 64,
    minSpacingPx: 12,
    defaultDisplayMount: 'countertop',
    researchRef: 'Smart Display UX (lower 40% reach, 56–64 dp)',
  },
  {
    id: 'echo-show-15',
    name: 'Echo Show 15 (Wall Hub) · 15.6"',
    shortName: 'Echo Show 15',
    category: 'smart-display',
    viewport: { width: 1920, height: 1080 },
    physicalMm: { width: 345, height: 194 },
    defaultOrientation: 'landscape',
    supportsRotation: true,
    ergonomicModel: 'smart-display',
    minTargetPx: 64,
    minSpacingPx: 12,
    defaultDisplayMount: 'wall',
    researchRef: 'Echo Show 15 Wall-Mount UX (64 dp targets)',
  },
];

export const DEFAULT_DEVICE_ID = 'iphone-18-pro';

export function getDeviceById(id: string): DeviceProfile {
  return DEVICES.find((d) => d.id === id) ?? DEVICES[0];
}

export function getOrientedPhysicalMm(
  device: DeviceProfile,
  orientation: Orientation
): Dimensions {
  if (orientation === device.defaultOrientation) {
    return { ...device.physicalMm };
  }
  return {
    width: device.physicalMm.height,
    height: device.physicalMm.width,
  };
}

export function getOrientedViewport(
  device: DeviceProfile,
  orientation: Orientation
): Dimensions {
  if (orientation === device.defaultOrientation) {
    return { ...device.viewport };
  }
  return {
    width: device.viewport.height,
    height: device.viewport.width,
  };
}

export interface AutoDetectResult {
  device: DeviceProfile;
  orientation: Orientation;
  exactMatch: boolean;
}

export function autoDetectDevice(
  frameWidth: number,
  frameHeight: number
): AutoDetectResult {
  const w = Math.max(1, Math.round(frameWidth));
  const h = Math.max(1, Math.round(frameHeight));
  const frameRatio = w / h;

  let bestDevice = getDeviceById(DEFAULT_DEVICE_ID);
  let bestOrientation: Orientation = w > h ? 'landscape' : 'portrait';
  let bestScore = Number.POSITIVE_INFINITY;
  let exactMatch = false;

  for (const device of DEVICES) {
    const orientations: Orientation[] = device.supportsRotation
      ? ['portrait', 'landscape']
      : [device.defaultOrientation];

    for (const orientation of orientations) {
      const vp = getOrientedViewport(device, orientation);

      if (Math.abs(vp.width - w) <= 2 && Math.abs(vp.height - h) <= 2) {
        return { device, orientation, exactMatch: true };
      }

      const widthDiffRel = Math.abs(vp.width - w) / Math.max(vp.width, w);
      const heightDiffRel = Math.abs(vp.height - h) / Math.max(vp.height, h);
      const devRatio = vp.width / vp.height;
      const ratioDiff = Math.abs(Math.log(frameRatio / devRatio));

      let score: number;
      if (Math.abs(vp.width - w) <= 2 && h > vp.height && orientation === 'portrait') {
        score = 0.05 + heightDiffRel * 0.1;
      } else {
        score = widthDiffRel * 1.4 + heightDiffRel * 0.9 + ratioDiff * 1.2;
      }

      if (score < bestScore) {
        bestScore = score;
        bestDevice = device;
        bestOrientation = orientation;
      }
    }
  }

  return { device: bestDevice, orientation: bestOrientation, exactMatch };
}
