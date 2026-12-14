import { describe, expect, it } from 'vitest';
import {
  autoDetectDevice,
  DEVICES,
  getDeviceById,
} from '../../data/devices';
import {
  createDefaultOptions,
  evaluatePointNormalized,
} from '../models';

describe('Device catalog & auto-detection', () => {
  it('contains all 6 device categories', () => {
    const categories = new Set(DEVICES.map((d) => d.category));
    expect(categories).toEqual(
      new Set([
        'iphone',
        'android',
        'foldable',
        'tablet',
        'kiosk',
        'smart-display',
      ])
    );
  });

  it('detects exact iPhone 18/17/16 Pro viewport (402x874)', () => {
    const res = autoDetectDevice(402, 874);
    expect(res.device.id).toBe('iphone-18-pro');
    expect(res.orientation).toBe('portrait');
    expect(res.exactMatch).toBe(true);
  });

  it('detects exact iPhone Duo Open viewport (951x669)', () => {
    const res = autoDetectDevice(951, 669);
    expect(res.device.id).toBe('iphone-duo-open');
    expect(res.orientation).toBe('landscape');
    expect(res.exactMatch).toBe(true);
  });

  it('detects rotated landscape iPad Pro 13"', () => {
    const res = autoDetectDevice(1376, 1032);
    expect(res.device.id).toBe('ipad-pro-13');
    expect(res.orientation).toBe('landscape');
    expect(res.exactMatch).toBe(true);
  });

  it('detects long scrollable mobile frame by matching width', () => {
    const res = autoDetectDevice(393, 2400);
    expect(res.device.id).toBe('iphone-16-61');
    expect(res.orientation).toBe('portrait');
    expect(res.exactMatch).toBe(false);
  });

  it('detects portrait 1080x1920 kiosk', () => {
    const res = autoDetectDevice(1080, 1920);
    expect(res.device.category).toBe('kiosk');
    expect(res.orientation).toBe('portrait');
    expect(res.exactMatch).toBe(true);
  });
});

describe('Smartphone ergonomic model (Hoober + Hurff in mm)', () => {
  it('places lower-middle screen in natural zone and top-left in hard zone for right-hand grip', () => {
    const phone = getDeviceById('iphone-18-pro-max');
    const opts = createDefaultOptions(phone);
    opts.smartphoneGrip = 'right';

    const centerLower = evaluatePointNormalized(0.55, 0.72, phone, opts);
    const topLeft = evaluatePointNormalized(0.08, 0.06, phone, opts);

    expect(centerLower.zone).toBe('natural');
    expect(topLeft.zone).toBe('hard');
    expect(topLeft.effort).toBeGreaterThan(centerLower.effort);
  });

  it('is horizontally symmetric between right-hand and left-hand grips', () => {
    const phone = getDeviceById('iphone-18-pro');
    const rightOpts = { ...createDefaultOptions(phone), smartphoneGrip: 'right' as const };
    const leftOpts = { ...createDefaultOptions(phone), smartphoneGrip: 'left' as const };

    const a = evaluatePointNormalized(0.2, 0.35, phone, rightOpts);
    const b = evaluatePointNormalized(0.8, 0.35, phone, leftOpts);

    expect(a.effort).toBeCloseTo(b.effort, 5);
    expect(a.zone).toBe(b.zone);
  });

  it('shows larger relative natural coverage on compact iPhone SE vs iPhone 18 Pro Max', () => {
    const se = getDeviceById('iphone-se-3');
    const proMax = getDeviceById('iphone-18-pro-max');

    const countNatural = (dev: typeof se) => {
      const opts = createDefaultOptions(dev);
      let natural = 0;
      const steps = 20;
      for (let iy = 0; iy < steps; iy++) {
        for (let ix = 0; ix < steps; ix++) {
          const s = evaluatePointNormalized(
            (ix + 0.5) / steps,
            (iy + 0.5) / steps,
            dev,
            opts
          );
          if (s.zone === 'natural') natural++;
        }
      }
      return natural / (steps * steps);
    };

    expect(countNatural(se)).toBeGreaterThan(countNatural(proMax));
  });

  it('expands reachability monotonically from hand size S -> M -> L', () => {
    const phone = getDeviceById('iphone-18-pro');
    const sample = (handSize: 'S' | 'M' | 'L') =>
      evaluatePointNormalized(0.25, 0.4, phone, {
        ...createDefaultOptions(phone),
        handSize,
      }).effort;

    expect(sample('S')).toBeGreaterThan(sample('M'));
    expect(sample('M')).toBeGreaterThan(sample('L'));
  });
});

describe('Foldable ergonomic model (2025–2026 devices)', () => {
  it('flags horizontal hinge band on unfolded Galaxy Z Flip 8', () => {
    const flip = getDeviceById('galaxy-z-flip-8-open');
    const opts = createDefaultOptions(flip);

    const onHinge = evaluatePointNormalized(0.5, 0.5, flip, opts);
    const belowHinge = evaluatePointNormalized(0.5, 0.78, flip, opts);

    expect(onHinge.inHinge).toBe(true);
    expect(onHinge.zone).toBe('hinge');
    expect(belowHinge.inHinge).toBe(false);
  });

  it('splits Z Flip 8 into view-only top and control bottom in Flex Mode', () => {
    const flip = getDeviceById('galaxy-z-flip-8-open');
    const opts = { ...createDefaultOptions(flip), foldableMode: 'flex' as const };

    const top = evaluatePointNormalized(0.5, 0.25, flip, opts);
    const bottom = evaluatePointNormalized(0.5, 0.8, flip, opts);

    expect(top.zone).toBe('view-only');
    expect(bottom.zone).toBe('natural');
  });

  it('flags vertical hinge band on unfolded Galaxy Z Fold 8 and iPhone Duo', () => {
    const fold8 = getDeviceById('galaxy-z-fold-8-open');
    const duo = getDeviceById('iphone-duo-open');

    for (const dev of [fold8, duo]) {
      const opts = createDefaultOptions(dev);
      const centerCrease = evaluatePointNormalized(0.5, 0.65, dev, opts);
      const sideArea = evaluatePointNormalized(0.15, 0.65, dev, opts);

      expect(centerCrease.inHinge).toBe(true);
      expect(sideArea.inHinge).toBe(false);
      expect(sideArea.zone).toBe('natural');
    }
  });
});

describe('Tablet ergonomic model', () => {
  it('keeps outer sides natural and dead center hard in two-hand grip', () => {
    const ipad = getDeviceById('ipad-pro-13');
    const opts = { ...createDefaultOptions(ipad), tabletGrip: 'two-hand' as const };

    const leftEdge = evaluatePointNormalized(0.12, 0.65, ipad, opts);
    const rightEdge = evaluatePointNormalized(0.88, 0.65, ipad, opts);
    const deadCenter = evaluatePointNormalized(0.5, 0.35, ipad, opts);

    expect(leftEdge.zone).toBe('natural');
    expect(rightEdge.zone).toBe('natural');
    expect(deadCenter.zone).toBe('hard');
  });

  it('makes center comfortable in desk mode', () => {
    const ipad = getDeviceById('ipad-pro-13');
    const opts = { ...createDefaultOptions(ipad), tabletGrip: 'desk' as const };

    const center = evaluatePointNormalized(0.5, 0.55, ipad, opts);
    expect(center.zone).toBe('natural');
  });
});

describe('Kiosk (SCO) ergonomic model (ADA / EN 301 549)', () => {
  it('marks top of 32" portrait kiosk as hard for ADA wheelchair profile', () => {
    const kiosk = getDeviceById('kiosk-order-32');
    const opts = {
      ...createDefaultOptions(kiosk),
      kioskProfile: 'ada' as const,
      kioskMountHeightMm: 880,
      kioskHasShelf: false,
    };

    const lower = evaluatePointNormalized(0.5, 0.9, kiosk, opts);
    const upper = evaluatePointNormalized(0.5, 0.1, kiosk, opts);

    expect(lower.zone).toBe('natural');
    expect(upper.zone).toBe('hard');
  });

  it('lowers ADA reach ceiling when a protruding shelf is enabled', () => {
    const kiosk = getDeviceById('kiosk-order-32');
    const baseOpts = {
      ...createDefaultOptions(kiosk),
      kioskProfile: 'ada' as const,
      kioskMountHeightMm: 880,
    };

    const noShelf = evaluatePointNormalized(0.5, 0.62, kiosk, {
      ...baseOpts,
      kioskHasShelf: false,
    });
    const withShelf = evaluatePointNormalized(0.5, 0.62, kiosk, {
      ...baseOpts,
      kioskHasShelf: true,
    });

    expect(noShelf.zone).toBe('stretch');
    expect(withShelf.zone).toBe('hard');
  });
});

describe('Smart Display ergonomic model', () => {
  it('keeps lower 40% natural and upper 30% hard in countertop mode', () => {
    const display = getDeviceById('smart-display-10');
    const opts = {
      ...createDefaultOptions(display),
      smartDisplayMount: 'countertop' as const,
    };

    const bottom = evaluatePointNormalized(0.5, 0.8, display, opts);
    const middle = evaluatePointNormalized(0.5, 0.45, display, opts);
    const top = evaluatePointNormalized(0.5, 0.15, display, opts);

    expect(bottom.zone).toBe('natural');
    expect(middle.zone).toBe('stretch');
    expect(top.zone).toBe('hard');
  });
});
