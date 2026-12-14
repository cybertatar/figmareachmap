import { getDeviceById } from '../data/devices';
import { evaluatePointNormalized } from '../engine/models';
import type {
  AuditIssue,
  AuditReport,
  AuditSeverity,
  HeatmapOptions,
} from '../shared/types';
import {
  OVERLAY_PLUGIN_KEY,
  type SupportedTargetFrame,
} from './overlay';

const INTERACTIVE_NAME_REGEX =
  /\b(btn|button|cta|tab|fab|icon|chip|toggle|switch|checkbox|radio|link|action|submit|back|close|menu|nav|primary|secondary|card-action|input|field)\b|(кнопк|таб|иконк|действ|назад|закрыт|меню|поиск)/i;

interface DetectedTarget {
  node: SceneNode;
  x: number; // relative to frame
  y: number;
  width: number;
  height: number;
}

function hasPrototypeReactions(node: SceneNode): boolean {
  if ('reactions' in node && Array.isArray(node.reactions)) {
    return node.reactions.length > 0;
  }
  return false;
}

function isLikelyInteractive(
  node: SceneNode,
  frameWidth: number,
  frameHeight: number
): boolean {
  if (!node.visible) return false;
  if (node.getPluginData(OVERLAY_PLUGIN_KEY) === 'true') return false;
  if (!('absoluteBoundingBox' in node) || !node.absoluteBoundingBox) return false;

  const { width, height } = node.absoluteBoundingBox;
  // Filter out tiny decorative dots or giant full-screen containers
  if (width < 12 || height < 12) return false;
  if (width > frameWidth * 0.96 && height > frameHeight * 0.45) return false;
  if (height > 220) return false;

  if (hasPrototypeReactions(node)) return true;

  if (
    node.type === 'INSTANCE' ||
    node.type === 'FRAME' ||
    node.type === 'COMPONENT' ||
    node.type === 'GROUP'
  ) {
    return INTERACTIVE_NAME_REGEX.test(node.name);
  }

  return false;
}

function collectInteractiveTargets(frame: SupportedTargetFrame): DetectedTarget[] {
  const frameBox = frame.absoluteBoundingBox;
  if (!frameBox) return [];

  const targets: DetectedTarget[] = [];

  const traverse = (node: SceneNode, depth: number) => {
    if (!node.visible || depth > 12) return;
    if (node.getPluginData(OVERLAY_PLUGIN_KEY) === 'true') return;

    if (node.id !== frame.id && isLikelyInteractive(node, frameBox.width, frameBox.height)) {
      const box = node.absoluteBoundingBox;
      if (box) {
        targets.push({
          node,
          x: box.x - frameBox.x,
          y: box.y - frameBox.y,
          width: box.width,
          height: box.height,
        });
        // Do not descend into an already-matched button/control to avoid duplicate nested hits
        return;
      }
    }

    if ('children' in node) {
      for (const child of node.children) {
        traverse(child, depth + 1);
      }
    }
  };

  traverse(frame, 0);
  return targets;
}

/**
 * Edge-to-edge Euclidean distance between two axis-aligned bounding boxes.
 * Returns 0 if boxes touch or overlap.
 */
function boxGapDistance(a: DetectedTarget, b: DetectedTarget): number {
  const dx = Math.max(0, a.x - (b.x + b.width), b.x - (a.x + a.width));
  const dy = Math.max(0, a.y - (b.y + b.height), b.y - (a.y + a.height));
  return Math.hypot(dx, dy);
}

/**
 * Runs a tap-target & reachability audit on a single Figma screen frame.
 */
export function auditFrame(
  frame: SupportedTargetFrame,
  options: HeatmapOptions
): AuditReport {
  const device = getDeviceById(options.deviceId);
  const targets = collectInteractiveTargets(frame);

  const counts = {
    natural: 0,
    stretch: 0,
    hard: 0,
    hinge: 0,
    tooSmall: 0,
    tooClose: 0,
  };

  const issues: AuditIssue[] = [];
  let penaltyTotal = 0;

  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const cxNorm = (t.x + t.width / 2) / Math.max(1, frame.width);
    const cyNorm = (t.y + t.height / 2) / Math.max(1, frame.height);

    const sample = evaluatePointNormalized(cxNorm, cyNorm, device, options);

    if (sample.zone === 'natural') counts.natural++;
    else if (sample.zone === 'stretch') counts.stretch++;
    else if (sample.zone === 'hinge') counts.hinge++;
    else counts.hard++;

    const minDim = Math.min(t.width, t.height);
    const tooSmall = minDim < device.minTargetPx - 0.5;
    if (tooSmall) counts.tooSmall++;

    // Find nearest neighbor spacing
    let nearestDist = Number.POSITIVE_INFINITY;
    for (let j = 0; j < targets.length; j++) {
      if (i === j) continue;
      const d = boxGapDistance(t, targets[j]);
      if (d < nearestDist) nearestDist = d;
    }
    const tooClose =
      targets.length > 1 && nearestDist < device.minSpacingPx - 0.5;
    if (tooClose) counts.tooClose++;

    const reasons: string[] = [];
    let severity: AuditSeverity = 'ok';

    if (sample.inHinge) {
      reasons.push('Falls inside the foldable hinge dead zone');
      severity = 'error';
      penaltyTotal += 16;
    } else if (sample.zone === 'hard') {
      reasons.push('Located in the hard-to-reach (red) zone');
      severity = 'error';
      penaltyTotal += 12;
    } else if (sample.zone === 'view-only') {
      reasons.push('Inside the upper viewing area (Flex Mode)');
      severity = 'warning';
      penaltyTotal += 8;
    } else if (sample.zone === 'stretch') {
      reasons.push('Located in the stretch (yellow) zone');
      if (severity === 'ok') severity = 'warning';
      penaltyTotal += 3;
    }

    if (tooSmall) {
      reasons.push(
        `Size ${Math.round(t.width)}×${Math.round(t.height)} px is below ${device.minTargetPx} px minimum`
      );
      severity = minDim < device.minTargetPx * 0.78 ? 'error' : severity === 'error' ? 'error' : 'warning';
      penaltyTotal += 10;
    }

    if (tooClose) {
      reasons.push(
        `Only ${Math.round(nearestDist)} px gap to nearest target (< ${device.minSpacingPx} px)`
      );
      if (severity === 'ok') severity = 'warning';
      penaltyTotal += 5;
    }

    if (reasons.length > 0) {
      issues.push({
        nodeId: t.node.id,
        nodeName: t.node.name,
        frameId: frame.id,
        frameName: frame.name,
        width: Math.round(t.width),
        height: Math.round(t.height),
        zone: sample.zone,
        inHinge: sample.inHinge,
        tooSmall,
        minTargetPx: device.minTargetPx,
        tooClose,
        nearestDistancePx:
          nearestDist < Number.POSITIVE_INFINITY
            ? Math.round(nearestDist)
            : undefined,
        severity,
        reasons,
      });
    }
  }

  // Sort errors before warnings
  issues.sort((a, b) => {
    if (a.severity === b.severity) return 0;
    return a.severity === 'error' ? -1 : 1;
  });

  // Normalize score nicely even when a screen has many buttons
  const normalizedPenalty =
    targets.length > 0
      ? Math.round((penaltyTotal / Math.max(4, targets.length)) * 4.5)
      : 0;
  const score = Math.max(0, Math.min(100, 100 - normalizedPenalty));

  return {
    frameId: frame.id,
    frameName: frame.name,
    deviceName: device.shortName,
    totalTargets: targets.length,
    score,
    counts,
    issues,
  };
}
