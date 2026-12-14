# Figma Community Publishing Kit — ReachMap

Ready-to-paste copy and asset checklist for submitting **ReachMap — Touch Ergonomics** to the Figma Community.

---

## 1. Basic Metadata

- **Plugin Name:** `ReachMap — Touch Ergonomics`
- **Tagline (short summary):**
  `Physically accurate reachability heatmaps & tap target audits for phones, foldables, tablets, kiosks, and smart displays.`
- **Category:** `Accessibility` (or `Design tools` / `UX`)
- **Tags (up to 12):**
  `ergonomics`, `heatmap`, `thumb-zone`, `accessibility`, `ada`, `mobile`, `foldable`, `kiosk`, `tablet`, `ux-audit`, `tap-target`, `reachability`
- **Support Contact:**
  `https://github.com/cybertatar/figmareachmap/issues`
- **Privacy Policy:**
  Not required (`networkAccess.allowedDomains: ["none"]` — 100% local offline execution).

---

## 2. Community Description (Copy & Paste)

```markdown
Overlay physically accurate ergonomic reachability heatmaps onto any screen in Figma — and automatically audit your buttons for hard-to-reach zones, foldable hinge overlaps, minimum tap target sizes, and tight spacing.

Unlike static PNG overlays from 2015, ReachMap calculates every zone dynamically in real physical millimeters using each device's actual screen dimensions and anatomical reach models.

WHAT IT COVERS (35 DEVICES · 6 FORM FACTORS)
• iPhone: SE (4.7") through iPhone 16 / 17 / Air / 18 Pro & Pro Max (6.9")
• Android: Galaxy S24–S26 & Ultra, Pixel 9–10 Pro & Pro XL, mainstream 6.7"
• Foldables: iPhone Duo (Closed & Open), Galaxy Z Fold 7/8 & Ultra, Galaxy Z Flip 7/8 (with hinge dead zone & Flex Mode), Pixel 10 Pro Fold
• Tablets: iPad mini, iPad 11", iPad Pro 13", Galaxy Tab (Two-Hand Sides & Desk/Lap)
• Self-Checkout & Kiosks (SCO): 15.6" POS, 24" Retail SCO, 32" Order Kiosk, 43" Terminal with floor mounting height, protruding shelf toggle, and ADA Wheelchair / Standing / Universal / Child profiles
• Smart Displays: Nest Hub 7"/10", Echo Show 5/8/15, Station Duo Max (Countertop & Wall Mount)

KEY FEATURES
• 1-Click Auto-Detect: Select any frame (or batch-select an entire flow) and ReachMap detects the device and orientation automatically.
• Non-Destructive Overlays: Created as locked sibling layers that never break Auto Layout or touch your design layers. Update or remove in one click.
• Smooth Heatmap & Contour Zones: Switch between smooth gradients and crisp presentation-ready zone outlines, with an optional vector legend card below the screen.
• Built-In Tap Target Audit: Scans interactive elements, scores your screen 0–100, and lets you click any issue to zoom directly to the layer.
• 100% Private & Local: Zero network requests. Your designs never leave Figma.

RESEARCH-BACKED
Grounded in Steven Hoober (2013), Scott Hurff (2014), Apple HIG (44 pt), Material Design 3 & Adaptive (48 dp + hinge guidelines), 2010 ADA Standards / EN 301 549, and Smart Display UX guidelines.

SUPPORT & FEEDBACK
Report bugs or request new devices via GitHub Issues:
https://github.com/cybertatar/figmareachmap/issues
```

---

## 3. Release Notes (`v1.0.0`)

```markdown
Initial release of ReachMap — Touch Ergonomics:
• Parametric millimeter reachability engine for 6 form factors (35 devices, including 2025–2026 iPhone 17/18/Duo & Galaxy Z Fold/Flip 7–8)
• Smooth Heatmap and Contour Zones styles + vector Legend card
• Non-destructive locked overlays with batch mode
• Automated Tap Target Audit with Ergonomics Score (0–100) and click-to-focus
• Full Light & Dark Figma theme support, 100% offline
```

---

## 4. Assets Checklist (in `assets/community/`)

- [x] `icon-128.png` — Plugin Icon (`128 × 128 px`)
- [x] `cover-1920x960.png` — Cover Art (`1920 × 960 px`)
- [x] `slide-1-1920x960.png` — Carousel Slide 1: Parametric Millimeter Model (`1920 × 960 px`)
- [x] `slide-2-1920x960.png` — Carousel Slide 2: 35+ Devices & 6 Form Factors (`1920 × 960 px`)
- [x] `slide-3-1920x960.png` — Carousel Slide 3: Automated Tap Target Audit (`1920 × 960 px`)

---

## 5. Final Step in Figma Desktop

1. Open **Figma Desktop** -> **Plugins** -> **Development** -> **Manage plugins in development**.
2. Click **Publish** next to **ReachMap — Touch Ergonomics**.
3. Copy the official numeric `id` Figma assigns into `manifest.json` (replacing `"reachmap-touch-ergonomics"`).
4. Upload the icon, cover, and 3 carousel slides from `assets/community/`, paste the metadata above, and submit for review.
