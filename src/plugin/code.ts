import { autoDetectDevice } from '../data/devices';
import type {
  PluginToUIMessage,
  SelectedFrameInfo,
  UIToPluginMessage,
} from '../shared/types';
import { auditFrame } from './audit';
import {
  applyOverlayToFrame,
  findAllOverlaysOnPage,
  findOverlayForTarget,
  isSupportedTargetFrame,
  removeOverlays,
  type SupportedTargetFrame,
} from './overlay';

figma.showUI(__html__, {
  width: 328,
  height: 588,
  themeColors: true,
});

function postToUI(msg: PluginToUIMessage): void {
  figma.ui.postMessage(msg);
}

function getSelectedTargetFrames(): SupportedTargetFrame[] {
  const frames: SupportedTargetFrame[] = [];
  const seen = new Set<string>();

  for (const node of figma.currentPage.selection) {
    if (isSupportedTargetFrame(node) && !seen.has(node.id)) {
      seen.add(node.id);
      frames.push(node);
    }
  }
  return frames;
}

function emitSelectionState(): void {
  const targets = getSelectedTargetFrames();
  const frames: SelectedFrameInfo[] = targets.map((frame) => {
    const detected = autoDetectDevice(frame.width, frame.height);
    return {
      id: frame.id,
      name: frame.name,
      width: Math.round(frame.width),
      height: Math.round(frame.height),
      hasOverlay: findOverlayForTarget(frame.id) !== null,
      detectedDeviceId: detected.device.id,
      detectedOrientation: detected.orientation,
      exactMatch: detected.exactMatch,
    };
  });

  postToUI({
    type: 'selection-changed',
    frames,
    totalOverlaysOnPage: findAllOverlaysOnPage().length,
  });
}

figma.on('selectionchange', () => {
  emitSelectionState();
});

figma.on('currentpagechange', () => {
  emitSelectionState();
});

figma.ui.onmessage = async (msg: UIToPluginMessage) => {
  try {
    switch (msg.type) {
      case 'ui-ready': {
        emitSelectionState();
        break;
      }

      case 'apply-overlay': {
        const targets = getSelectedTargetFrames();
        if (targets.length === 0) {
          postToUI({
            type: 'error',
            message: 'Select one or more screen frames on the Figma canvas.',
          });
          return;
        }

        const bytes = new Uint8Array(msg.pngBytes);
        for (const frame of targets) {
          await applyOverlayToFrame(
            frame,
            bytes,
            msg.options,
            msg.legendTitle,
            msg.legendSubtitle,
            msg.legendRef
          );
        }

        figma.notify(
          targets.length === 1
            ? `ReachMap applied to "${targets[0].name}"`
            : `ReachMap applied to ${targets.length} frames`
        );
        postToUI({ type: 'overlay-applied', count: targets.length });
        emitSelectionState();
        break;
      }

      case 'remove-overlay': {
        let removed = 0;
        if (msg.scope === 'page') {
          removed = removeOverlays();
        } else {
          const targets = getSelectedTargetFrames();
          removed = removeOverlays(targets.map((f) => f.id));
        }

        figma.notify(
          removed > 0
            ? `Removed ${removed} ReachMap ${removed === 1 ? 'overlay' : 'overlays'}`
            : 'No ReachMap overlays found'
        );
        postToUI({ type: 'overlay-removed', count: removed });
        emitSelectionState();
        break;
      }

      case 'run-audit': {
        const targets = getSelectedTargetFrames();
        if (targets.length === 0) {
          postToUI({
            type: 'error',
            message: 'Select a screen frame to run the Tap Target Audit.',
          });
          return;
        }

        const reports = targets.map((frame) => auditFrame(frame, msg.options));
        postToUI({ type: 'audit-result', reports });
        break;
      }

      case 'focus-node': {
        const node = await figma.getNodeByIdAsync(msg.nodeId);
        if (node && 'visible' in node) {
          const sceneNode = node as SceneNode;
          figma.currentPage.selection = [sceneNode];
          figma.viewport.scrollAndZoomIntoView([sceneNode]);
        }
        break;
      }
    }
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unexpected plugin error';
    postToUI({ type: 'error', message });
  }
};
