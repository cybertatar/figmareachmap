import { beforeEach, describe, expect, it, vi } from 'vitest';
import { getDeviceById } from '../../data/devices';
import { createDefaultOptions } from '../../engine/models';
import { auditFrame } from '../audit';
import {
  applyOverlayToFrame,
  findAllOverlaysOnPage,
  isSupportedTargetFrame,
  OVERLAY_PLUGIN_KEY,
  removeOverlays,
  TARGET_ID_PLUGIN_KEY,
  type SupportedTargetFrame,
} from '../overlay';

interface MockNode {
  id: string;
  type: string;
  name: string;
  visible: boolean;
  locked: boolean;
  removed: boolean;
  x: number;
  y: number;
  width: number;
  height: number;
  topLeftRadius?: number;
  topRightRadius?: number;
  bottomLeftRadius?: number;
  bottomRightRadius?: number;
  parent: MockNode | null;
  children: MockNode[];
  fills: unknown[];
  strokes: unknown[];
  strokeWeight?: number;
  clipsContent?: boolean;
  constraints?: unknown;
  reactions?: unknown[];
  pluginData: Record<string, string>;
  absoluteBoundingBox: { x: number; y: number; width: number; height: number };
  getPluginData: (key: string) => string;
  setPluginData: (key: string, value: string) => void;
  appendChild: (child: MockNode) => void;
  resize: (w: number, h: number) => void;
  resizeWithoutConstraints: (w: number, h: number) => void;
  remove: () => void;
}

let idCounter = 1;

function makeMockNode(
  type: string,
  overrides: Partial<MockNode> = {}
): MockNode {
  const id = overrides.id ?? `node-${idCounter++}`;
  const x = overrides.x ?? 0;
  const y = overrides.y ?? 0;
  const width = overrides.width ?? 100;
  const height = overrides.height ?? 100;

  const node: MockNode = {
    id,
    type,
    name: overrides.name ?? type,
    visible: overrides.visible ?? true,
    locked: overrides.locked ?? false,
    removed: false,
    x,
    y,
    width,
    height,
    topLeftRadius: overrides.topLeftRadius ?? 0,
    topRightRadius: overrides.topRightRadius ?? 0,
    bottomLeftRadius: overrides.bottomLeftRadius ?? 0,
    bottomRightRadius: overrides.bottomRightRadius ?? 0,
    parent: null,
    children: [],
    fills: [],
    strokes: [],
    reactions: overrides.reactions ?? [],
    pluginData: { ...(overrides.pluginData ?? {}) },
    absoluteBoundingBox: overrides.absoluteBoundingBox ?? {
      x,
      y,
      width,
      height,
    },
    getPluginData(key: string) {
      return this.pluginData[key] ?? '';
    },
    setPluginData(key: string, value: string) {
      this.pluginData[key] = value;
    },
    appendChild(child: MockNode) {
      if (child.parent) {
        child.parent.children = child.parent.children.filter((c) => c !== child);
      }
      child.parent = this;
      this.children.push(child);
    },
    resize(w: number, h: number) {
      this.width = w;
      this.height = h;
      this.absoluteBoundingBox = { ...this.absoluteBoundingBox, width: w, height: h };
    },
    resizeWithoutConstraints(w: number, h: number) {
      this.resize(w, h);
    },
    remove() {
      this.removed = true;
      if (this.parent) {
        this.parent.children = this.parent.children.filter((c) => c !== this);
        this.parent = null;
      }
    },
    ...overrides,
  };
  return node;
}

describe('Figma overlay & audit engine (mocked Figma API)', () => {
  let page: MockNode;

  beforeEach(() => {
    idCounter = 1;
    page = makeMockNode('PAGE', { id: 'page-1', name: 'Page 1' });

    const mockFigma = {
      currentPage: page,
      createFrame: () => makeMockNode('FRAME'),
      createRectangle: () => makeMockNode('RECTANGLE'),
      createEllipse: () => makeMockNode('ELLIPSE'),
      createText: () => makeMockNode('TEXT'),
      createImage: () => ({ hash: 'mock-image-hash' }),
      loadFontAsync: vi.fn().mockResolvedValue(undefined),
    };

    (globalThis as unknown as { figma: unknown }).figma = mockFigma;
  });

  it('filters supported target frames and rejects collapsed or overlay nodes', () => {
    const validFrame = makeMockNode('FRAME', { width: 402, height: 874 });
    const zeroFrame = makeMockNode('FRAME', { width: 0, height: 874 });
    const rect = makeMockNode('RECTANGLE', { width: 402, height: 874 });
    const overlay = makeMockNode('FRAME', {
      width: 402,
      height: 874,
      pluginData: { [OVERLAY_PLUGIN_KEY]: 'true' },
    });

    expect(isSupportedTargetFrame(validFrame as unknown as SceneNode)).toBe(true);
    expect(isSupportedTargetFrame(zeroFrame as unknown as SceneNode)).toBe(false);
    expect(isSupportedTargetFrame(rect as unknown as SceneNode)).toBe(false);
    expect(isSupportedTargetFrame(overlay as unknown as SceneNode)).toBe(false);
  });

  it('creates a locked sibling overlay without mutating target frame children and updates without duplicating', async () => {
    const target = makeMockNode('FRAME', {
      id: 'screen-1',
      name: 'Home Screen',
      x: 120,
      y: 80,
      width: 402,
      height: 874,
      topLeftRadius: 44,
      topRightRadius: 44,
      bottomLeftRadius: 44,
      bottomRightRadius: 44,
    });
    page.appendChild(target);

    const device = getDeviceById('iphone-18-pro');
    const opts = createDefaultOptions(device);
    const bytes = new Uint8Array([137, 80, 78, 71]);

    const first = await applyOverlayToFrame(
      target as unknown as SupportedTargetFrame,
      bytes,
      opts,
      device.shortName,
      'Right hand · Hand M',
      device.researchRef
    );

    expect(target.children.length).toBe(0); // Never mutates target Auto Layout
    expect(page.children.length).toBe(2);
    expect(first.locked).toBe(true);
    expect(first.x).toBe(120);
    expect(first.y).toBe(80);
    expect(first.getPluginData(TARGET_ID_PLUGIN_KEY)).toBe('screen-1');
    expect(first.children.length).toBe(2); // Heatmap Layer + Legend

    // Apply again -> updates existing overlay instead of duplicating
    const updated = await applyOverlayToFrame(
      target as unknown as SupportedTargetFrame,
      bytes,
      { ...opts, showLegend: false },
      device.shortName,
      'Left hand · Hand S',
      device.researchRef
    );

    expect(updated.id).toBe(first.id);
    expect(findAllOverlaysOnPage().length).toBe(1);
    expect(updated.children.length).toBe(1); // Only Heatmap Layer
  });

  it('places overlay on currentPage using absoluteBoundingBox when target is nested inside another frame', async () => {
    const autoLayoutWrapper = makeMockNode('FRAME', {
      name: 'Flow Container',
      x: 500,
      y: 200,
      width: 1000,
      height: 1000,
    });
    const nestedScreen = makeMockNode('FRAME', {
      id: 'nested-1',
      name: 'Nested Screen',
      x: 40,
      y: 20,
      width: 402,
      height: 874,
      absoluteBoundingBox: { x: 540, y: 220, width: 402, height: 874 },
    });
    page.appendChild(autoLayoutWrapper);
    autoLayoutWrapper.appendChild(nestedScreen);

    const device = getDeviceById('iphone-18-pro');
    const opts = { ...createDefaultOptions(device), showLegend: false };
    const overlay = await applyOverlayToFrame(
      nestedScreen as unknown as SupportedTargetFrame,
      new Uint8Array([1, 2, 3]),
      opts,
      device.shortName,
      'Right hand',
      device.researchRef
    );

    expect(overlay.parent).toBe(page);
    expect(overlay.x).toBe(540);
    expect(overlay.y).toBe(220);
  });

  it('removes overlays selectively or across the entire page including sections', async () => {
    const section = makeMockNode('SECTION', { name: 'Auth Flow' });
    const screenA = makeMockNode('FRAME', { id: 'a', width: 402, height: 874 });
    const screenB = makeMockNode('FRAME', { id: 'b', width: 402, height: 874 });
    page.appendChild(screenA);
    page.appendChild(section);
    section.appendChild(screenB);

    const opts = { ...createDefaultOptions(getDeviceById('iphone-18-pro')), showLegend: false };
    await applyOverlayToFrame(screenA as unknown as SupportedTargetFrame, new Uint8Array([1]), opts, 'A', 'R', 'ref');
    await applyOverlayToFrame(screenB as unknown as SupportedTargetFrame, new Uint8Array([1]), opts, 'B', 'R', 'ref');

    expect(findAllOverlaysOnPage().length).toBe(2);

    const removedOne = removeOverlays(['a']);
    expect(removedOne).toBe(1);
    expect(findAllOverlaysOnPage().length).toBe(1);

    const removedRest = removeOverlays();
    expect(removedRest).toBe(1);
    expect(findAllOverlaysOnPage().length).toBe(0);
  });

  it('audits tap targets for reach zone, hinge overlap, min size, and spacing', () => {
    const frame = makeMockNode('FRAME', {
      id: 'audit-screen',
      name: 'Checkout',
      width: 402,
      height: 874,
      absoluteBoundingBox: { x: 0, y: 0, width: 402, height: 874 },
    });

    // 1. Hard-to-reach tiny top-left back button (28x28)
    const tinyTopLeft = makeMockNode('INSTANCE', {
      id: 'btn-back',
      name: 'Icon Back',
      width: 28,
      height: 28,
      absoluteBoundingBox: { x: 16, y: 56, width: 28, height: 28 },
    });

    // 2. Comfortable bottom CTA (360x52)
    const primaryCta = makeMockNode('INSTANCE', {
      id: 'btn-pay',
      name: 'Primary CTA',
      width: 360,
      height: 52,
      reactions: [{ action: { type: 'NODE' } }],
      absoluteBoundingBox: { x: 21, y: 740, width: 360, height: 52 },
    });

    // 3. Another button placed only 2px away from CTA -> spacing warning
    const tightSibling = makeMockNode('INSTANCE', {
      id: 'btn-cancel',
      name: 'Secondary Button',
      width: 360,
      height: 48,
      absoluteBoundingBox: { x: 21, y: 794, width: 360, height: 48 },
    });

    // 4. Hidden button -> must be ignored
    const hiddenBtn = makeMockNode('INSTANCE', {
      id: 'btn-hidden',
      name: 'Button Hidden',
      visible: false,
      width: 20,
      height: 20,
      absoluteBoundingBox: { x: 10, y: 10, width: 20, height: 20 },
    });

    frame.appendChild(tinyTopLeft);
    frame.appendChild(primaryCta);
    frame.appendChild(tightSibling);
    frame.appendChild(hiddenBtn);

    const device = getDeviceById('iphone-18-pro');
    const report = auditFrame(
      frame as unknown as SupportedTargetFrame,
      createDefaultOptions(device)
    );

    expect(report.totalTargets).toBe(3);
    expect(report.counts.hard).toBe(1);
    expect(report.counts.tooSmall).toBe(1);
    expect(report.counts.tooClose).toBe(2);
    expect(report.score).toBeGreaterThanOrEqual(0);
    expect(report.score).toBeLessThan(100);
    expect(report.issues[0].nodeId).toBe('btn-back');
    expect(report.issues[0].severity).toBe('error');
  });
});
