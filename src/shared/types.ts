export type DeviceCategory =
  | 'iphone'
  | 'android'
  | 'foldable'
  | 'tablet'
  | 'kiosk'
  | 'smart-display';

export type ErgonomicModelType =
  | 'smartphone'
  | 'foldable-flip'
  | 'foldable-fold'
  | 'tablet'
  | 'kiosk'
  | 'smart-display';

export type Orientation = 'portrait' | 'landscape';

export type SmartphoneGrip = 'right' | 'left' | 'two-thumb' | 'cradled';
export type TabletGrip = 'two-hand' | 'desk';
export type KioskProfile = 'standing' | 'ada' | 'universal' | 'child';
export type SmartDisplayMount = 'countertop' | 'wall';
export type FoldableMode = 'flat' | 'flex';

export type HandSize = 'S' | 'M' | 'L';
export type MapStyle = 'heatmap' | 'zones';

export interface Dimensions {
  width: number;
  height: number;
}

export interface HingeSpec {
  axis: 'horizontal' | 'vertical';
  /** Normalized position along the axis (0..1), typically 0.5 */
  position: number;
  /** Half-width of the reduced-accuracy hinge band in mm */
  deadZoneMm: number;
  supportsFlexMode?: boolean;
}

export interface SafeAreas {
  top?: number;
  bottom?: number;
}

export interface DeviceProfile {
  id: string;
  name: string;
  shortName: string;
  category: DeviceCategory;
  /** Logical viewport in px/pt/dp in default orientation */
  viewport: Dimensions;
  /** Physical active matrix size in mm in default orientation */
  physicalMm: Dimensions;
  defaultOrientation: Orientation;
  supportsRotation: boolean;
  ergonomicModel: ErgonomicModelType;
  /** Minimum recommended tap target size in logical px/pt/dp */
  minTargetPx: number;
  /** Minimum recommended spacing between adjacent targets in px */
  minSpacingPx: number;
  hinge?: HingeSpec;
  safeAreas?: SafeAreas;
  /** Default mount height from floor to bottom edge of screen in mm (kiosks only) */
  defaultMountHeightMm?: number;
  /** Default mount style (smart displays only) */
  defaultDisplayMount?: SmartDisplayMount;
  /** Short reference citation shown in legend */
  researchRef: string;
}

export interface HeatmapOptions {
  deviceId: string;
  orientation: Orientation;
  smartphoneGrip: SmartphoneGrip;
  tabletGrip: TabletGrip;
  kioskProfile: KioskProfile;
  kioskMountHeightMm: number;
  kioskHasShelf: boolean;
  smartDisplayMount: SmartDisplayMount;
  foldableMode: FoldableMode;
  handSize: HandSize;
  style: MapStyle;
  opacity: number; // 0.1 .. 0.8
  showLegend: boolean;
  showHinge: boolean;
}

export type ZoneLevel = 'natural' | 'stretch' | 'hard' | 'hinge' | 'view-only';

export interface EffortSample {
  /** Normalized effort 0 (easiest) .. 1 (hardest) */
  effort: number;
  zone: ZoneLevel;
  inHinge: boolean;
}

export interface SelectedFrameInfo {
  id: string;
  name: string;
  width: number;
  height: number;
  hasOverlay: boolean;
  detectedDeviceId: string;
  detectedOrientation: Orientation;
  exactMatch: boolean;
}

export type AuditSeverity = 'error' | 'warning' | 'ok';

export interface AuditIssue {
  nodeId: string;
  nodeName: string;
  frameId: string;
  frameName: string;
  width: number;
  height: number;
  zone: ZoneLevel;
  inHinge: boolean;
  tooSmall: boolean;
  minTargetPx: number;
  tooClose: boolean;
  nearestDistancePx?: number;
  severity: AuditSeverity;
  reasons: string[];
}

export interface AuditReport {
  frameId: string;
  frameName: string;
  deviceName: string;
  totalTargets: number;
  score: number; // 0..100
  counts: {
    natural: number;
    stretch: number;
    hard: number;
    hinge: number;
    tooSmall: number;
    tooClose: number;
  };
  issues: AuditIssue[];
}

// Messages from Plugin Sandbox -> UI
export type PluginToUIMessage =
  | {
      type: 'selection-changed';
      frames: SelectedFrameInfo[];
      totalOverlaysOnPage: number;
    }
  | {
      type: 'overlay-applied';
      count: number;
    }
  | {
      type: 'overlay-removed';
      count: number;
    }
  | {
      type: 'audit-result';
      reports: AuditReport[];
    }
  | {
      type: 'error';
      message: string;
    };

// Messages from UI -> Plugin Sandbox
export type UIToPluginMessage =
  | { type: 'ui-ready' }
  | {
      type: 'apply-overlay';
      options: HeatmapOptions;
      pngBytes: Uint8Array;
      legendTitle: string;
      legendSubtitle: string;
      legendRef: string;
    }
  | {
      type: 'remove-overlay';
      scope: 'selection' | 'page';
    }
  | {
      type: 'run-audit';
      options: HeatmapOptions;
    }
  | {
      type: 'focus-node';
      nodeId: string;
    };
