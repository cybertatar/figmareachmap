import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { autoDetectDevice, DEVICES } from '../../data/devices';
import { createDefaultOptions, evaluatePointNormalized } from '../../engine/models';

const ROOT = fileURLToPath(new URL('../../..', import.meta.url));

describe('Figma Community publishing compliance', () => {
  it('has a valid manifest.json meeting Figma review requirements', () => {
    const manifestPath = path.join(ROOT, 'manifest.json');
    expect(fs.existsSync(manifestPath)).toBe(true);

    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
    expect(typeof manifest.name).toBe('string');
    expect(manifest.name.length).toBeGreaterThan(2);
    expect(manifest.api).toBe('1.0.0');
    expect(manifest.main).toBe('dist/code.js');
    expect(manifest.ui).toBe('dist/ui.html');
    expect(manifest.editorType).toContain('figma');
    expect(manifest.documentAccess).toBe('dynamic-page');
    expect(manifest.networkAccess).toEqual({ allowedDomains: ['none'] });
  });

  it('uses only dynamic-page compatible async APIs in plugin sandbox code', () => {
    const pluginDir = path.join(ROOT, 'src/plugin');
    const files = fs
      .readdirSync(pluginDir)
      .filter((f: string) => f.endsWith('.ts') && !f.endsWith('.test.ts'));

    const forbiddenPatterns = [
      /figma\.getNodeById\s*\(/,
      /figma\.root\.findAll\s*\(/,
      /figma\.root\.findOne\s*\(/,
      /figma\.loadAllPagesAsync\s*\(/,
    ];

    for (const file of files) {
      const src = fs.readFileSync(path.join(pluginDir, file), 'utf8');
      for (const regex of forbiddenPatterns) {
        expect(src, `${file} contains forbidden sync API ${regex}`).not.toMatch(
          regex
        );
      }
    }
  });

  it('maintains valid catalog integrity across all 35 devices', () => {
    const ids = new Set<string>();
    for (const d of DEVICES) {
      expect(ids.has(d.id), `Duplicate device id: ${d.id}`).toBe(false);
      ids.add(d.id);

      expect(d.viewport.width).toBeGreaterThan(0);
      expect(d.viewport.height).toBeGreaterThan(0);
      expect(d.physicalMm.width).toBeGreaterThan(0);
      expect(d.physicalMm.height).toBeGreaterThan(0);
      expect(d.minTargetPx).toBeGreaterThanOrEqual(44);
      expect(d.minSpacingPx).toBeGreaterThanOrEqual(8);
      expect(d.researchRef.length).toBeGreaterThan(5);

      // Verify auto-detect returns exactMatch for every device's native viewport
      const detected = autoDetectDevice(d.viewport.width, d.viewport.height);
      expect(detected.exactMatch).toBe(true);
    }
  });

  it('never produces NaN or out-of-bounds effort across all devices and extreme coordinates', () => {
    const testCoords = [-0.5, 0, 0.25, 0.5, 0.75, 1, 1.5];
    for (const d of DEVICES) {
      const opts = createDefaultOptions(d);
      for (const x of testCoords) {
        for (const y of testCoords) {
          const sample = evaluatePointNormalized(x, y, d, opts);
          expect(Number.isFinite(sample.effort)).toBe(true);
          expect(sample.effort).toBeGreaterThanOrEqual(0);
          expect(sample.effort).toBeLessThanOrEqual(1);
        }
      }
    }
  });

  it('produces offline-safe dist/code.js and dist/ui.html with no external network requests', () => {
    const codePath = path.join(ROOT, 'dist/code.js');
    const uiPath = path.join(ROOT, 'dist/ui.html');

    expect(fs.existsSync(codePath)).toBe(true);
    expect(fs.existsSync(uiPath)).toBe(true);

    const codeBundle = fs.readFileSync(codePath, 'utf8');
    const uiBundle = fs.readFileSync(uiPath, 'utf8');

    expect(codeBundle.length).toBeGreaterThan(500);
    expect(uiBundle.length).toBeGreaterThan(5000);

    // Ensure no external CDN stylesheets, Google Fonts, or fetch calls exist
    expect(uiBundle).not.toMatch(/https?:\/\/fonts\.googleapis\.com/i);
    expect(uiBundle).not.toMatch(/<script[^>]+src=["']https?:/i);
    expect(uiBundle).not.toMatch(/<link[^>]+href=["']https?:/i);
    expect(codeBundle).not.toMatch(/\bfetch\s*\(/);
  });
});
