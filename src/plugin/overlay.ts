import type { HeatmapOptions } from '../shared/types';

export const OVERLAY_PLUGIN_KEY = 'reachmap_overlay';
export const TARGET_ID_PLUGIN_KEY = 'reachmap_target_id';
export const OVERLAY_PREFIX = '🔥 ReachMap';

export type SupportedTargetFrame = FrameNode | ComponentNode | InstanceNode;

export function isSupportedTargetFrame(
  node: SceneNode
): node is SupportedTargetFrame {
  return (
    (node.type === 'FRAME' ||
      node.type === 'COMPONENT' ||
      node.type === 'INSTANCE') &&
    node.getPluginData(OVERLAY_PLUGIN_KEY) !== 'true' &&
    node.width >= 1 &&
    node.height >= 1
  );
}

/**
 * Finds all ReachMap overlay nodes on the current page.
 */
export function findAllOverlaysOnPage(): FrameNode[] {
  const results: FrameNode[] = [];
  const visit = (parent: ChildrenMixin) => {
    for (const child of parent.children) {
      if (
        child.type === 'FRAME' &&
        child.getPluginData(OVERLAY_PLUGIN_KEY) === 'true'
      ) {
        results.push(child);
      } else if ('children' in child && child.type === 'SECTION') {
        visit(child);
      }
    }
  };
  visit(figma.currentPage);
  return results;
}

/**
 * Finds an existing ReachMap overlay attached to a specific target frame ID.
 */
export function findOverlayForTarget(targetId: string): FrameNode | null {
  const overlays = findAllOverlaysOnPage();
  return (
    overlays.find((o) => o.getPluginData(TARGET_ID_PLUGIN_KEY) === targetId) ??
    null
  );
}

async function loadLegendFonts(): Promise<{
  regular: FontName;
  bold: FontName;
}> {
  const candidates: Array<{ regular: FontName; bold: FontName }> = [
    {
      regular: { family: 'Inter', style: 'Regular' },
      bold: { family: 'Inter', style: 'Semi Bold' },
    },
    {
      regular: { family: 'Inter', style: 'Regular' },
      bold: { family: 'Inter', style: 'Bold' },
    },
    {
      regular: { family: 'Roboto', style: 'Regular' },
      bold: { family: 'Roboto', style: 'Bold' },
    },
  ];

  for (const pair of candidates) {
    try {
      await figma.loadFontAsync(pair.regular);
      await figma.loadFontAsync(pair.bold);
      return pair;
    } catch {
      // Try next font family
    }
  }
  throw new Error('Could not load Inter or Roboto font for legend');
}

function createLegendDot(r: number, g: number, b: number): EllipseNode {
  const dot = figma.createEllipse();
  dot.resize(8, 8);
  dot.fills = [{ type: 'SOLID', color: { r: r / 255, g: g / 255, b: b / 255 } }];
  return dot;
}

async function buildLegendNode(
  width: number,
  title: string,
  subtitle: string,
  researchRef: string
): Promise<FrameNode | null> {
  try {
    const fonts = await loadLegendFonts();
    const card = figma.createFrame();
    card.name = 'Legend';
    card.layoutMode = 'VERTICAL';
    card.primaryAxisSizingMode = 'AUTO';
    card.counterAxisSizingMode = 'FIXED';
    card.resize(Math.max(240, width), 10);
    card.paddingTop = 10;
    card.paddingBottom = 10;
    card.paddingLeft = 12;
    card.paddingRight = 12;
    card.itemSpacing = 6;
    card.cornerRadius = 10;
    card.fills = [{ type: 'SOLID', color: { r: 0.09, g: 0.095, b: 0.11 }, opacity: 0.94 }];
    card.strokes = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 }, opacity: 0.12 }];
    card.strokeWeight = 1;

    // Header row: Device + Scenario
    const headerText = figma.createText();
    headerText.fontName = fonts.bold;
    headerText.fontSize = 11;
    headerText.fills = [{ type: 'SOLID', color: { r: 1, g: 1, b: 1 } }];
    headerText.characters = `${title} — ${subtitle}`;
    headerText.layoutAlign = 'STRETCH';
    headerText.textAutoResize = 'HEIGHT';
    card.appendChild(headerText);

    // Swatches row
    const swatches = figma.createFrame();
    swatches.name = 'Zones';
    swatches.layoutMode = 'HORIZONTAL';
    swatches.primaryAxisSizingMode = 'AUTO';
    swatches.counterAxisSizingMode = 'AUTO';
    swatches.counterAxisAlignItems = 'CENTER';
    swatches.itemSpacing = 10;
    swatches.fills = [];

    const items: Array<{ label: string; rgb: [number, number, number] }> = [
      { label: 'Natural', rgb: [34, 197, 94] },
      { label: 'Stretch', rgb: [250, 204, 21] },
      { label: 'Hard', rgb: [239, 68, 68] },
    ];

    for (const item of items) {
      const chip = figma.createFrame();
      chip.layoutMode = 'HORIZONTAL';
      chip.primaryAxisSizingMode = 'AUTO';
      chip.counterAxisSizingMode = 'AUTO';
      chip.counterAxisAlignItems = 'CENTER';
      chip.itemSpacing = 4;
      chip.fills = [];
      chip.appendChild(createLegendDot(item.rgb[0], item.rgb[1], item.rgb[2]));

      const lbl = figma.createText();
      lbl.fontName = fonts.regular;
      lbl.fontSize = 10;
      lbl.fills = [{ type: 'SOLID', color: { r: 0.85, g: 0.87, b: 0.9 } }];
      lbl.characters = item.label;
      chip.appendChild(lbl);
      swatches.appendChild(chip);
    }
    card.appendChild(swatches);

    // Research reference footer
    const refText = figma.createText();
    refText.fontName = fonts.regular;
    refText.fontSize = 9;
    refText.fills = [{ type: 'SOLID', color: { r: 0.62, g: 0.65, b: 0.72 } }];
    refText.characters = `Source: ${researchRef}`;
    refText.layoutAlign = 'STRETCH';
    refText.textAutoResize = 'HEIGHT';
    card.appendChild(refText);

    return card;
  } catch {
    return null;
  }
}

/**
 * Applies or updates a non-destructive ReachMap overlay positioned directly over `target`.
 * Uses a locked sibling frame on the target's parent (PAGE or SECTION) so Auto Layout
 * inside the target screen is never disturbed.
 */
export async function applyOverlayToFrame(
  target: SupportedTargetFrame,
  pngBytes: Uint8Array,
  options: HeatmapOptions,
  legendTitle: string,
  legendSubtitle: string,
  legendRef: string
): Promise<FrameNode> {
  const existing = findOverlayForTarget(target.id);
  const overlay = existing ?? figma.createFrame();

  // Clear previous children when updating
  overlay.locked = false;
  for (const child of [...overlay.children]) {
    child.remove();
  }

  overlay.name = `${OVERLAY_PREFIX} (${target.name})`;
  overlay.setPluginData(OVERLAY_PLUGIN_KEY, 'true');
  overlay.setPluginData(TARGET_ID_PLUGIN_KEY, target.id);
  overlay.fills = [];
  overlay.clipsContent = false;

  // Position overlay safely in PAGE or SECTION container without breaking Auto Layout
  const parent = target.parent;
  const canUseDirectParent =
    parent !== null &&
    (parent.type === 'PAGE' || parent.type === 'SECTION');

  if (canUseDirectParent) {
    if (overlay.parent !== parent) {
      parent.appendChild(overlay);
    }
    overlay.x = target.x;
    overlay.y = target.y;
  } else {
    // Target is nested inside another frame/auto-layout: place on currentPage using absolute bounds
    if (overlay.parent !== figma.currentPage) {
      figma.currentPage.appendChild(overlay);
    }
    const bounds = target.absoluteBoundingBox;
    if (bounds) {
      overlay.x = bounds.x;
      overlay.y = bounds.y;
    } else {
      overlay.x = target.x;
      overlay.y = target.y;
    }
  }

  overlay.resizeWithoutConstraints(target.width, target.height);

  // Create heatmap image rectangle
  const image = figma.createImage(pngBytes);
  const rect = figma.createRectangle();
  rect.name = 'Heatmap Layer';
  rect.resize(target.width, target.height);
  rect.x = 0;
  rect.y = 0;
  rect.fills = [
    {
      type: 'IMAGE',
      scaleMode: 'FILL',
      imageHash: image.hash,
      opacity: options.opacity,
    },
  ];
  rect.constraints = { horizontal: 'SCALE', vertical: 'SCALE' };

  // Match target frame corner radii for clean visual fit
  if ('topLeftRadius' in target) {
    rect.topLeftRadius = target.topLeftRadius;
    rect.topRightRadius = target.topRightRadius;
    rect.bottomLeftRadius = target.bottomLeftRadius;
    rect.bottomRightRadius = target.bottomRightRadius;
  }
  overlay.appendChild(rect);

  // Optional vector legend positioned neatly below the screen
  if (options.showLegend) {
    const legend = await buildLegendNode(
      Math.min(target.width, 460),
      legendTitle,
      legendSubtitle,
      legendRef
    );
    if (legend) {
      if (overlay.removed) {
        legend.remove();
        return overlay;
      }
      legend.x = 0;
      legend.y = target.height + 12;
      overlay.appendChild(legend);
    }
  }

  if (!overlay.removed) {
    overlay.locked = true;
  }
  return overlay;
}

/**
 * Removes ReachMap overlays either for specific target IDs or across the entire current page.
 */
export function removeOverlays(targetIds?: string[]): number {
  const overlays = findAllOverlaysOnPage();
  let removed = 0;

  for (const overlay of overlays) {
    if (!targetIds || targetIds.includes(overlay.getPluginData(TARGET_ID_PLUGIN_KEY))) {
      overlay.locked = false;
      overlay.remove();
      removed++;
    }
  }
  return removed;
}
