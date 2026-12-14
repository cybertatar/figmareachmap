# ReachMap — Touch Ergonomics for Figma

![ReachMap Cover](assets/community/cover-1920x960.png)

**ReachMap** is a 100% local, non-destructive Figma plugin that overlays physically accurate ergonomic reachability heatmaps onto your designs and automatically audits interactive buttons for reachability, foldable hinge overlaps, minimum tap target size, and spacing.

Instead of stretching static PNG templates, ReachMap calculates reach zones dynamically in **real physical millimeters** using each device's actual screen dimensions and anatomical hand/arm reach models.

---

## Key Features

- **Parametric Millimeter Engine:** Generates reach maps on the fly from physical screen dimensions (mm) and hand size (`Small`, `Medium`, `Large`). As phones grow from 4.7" to 6.9", the green natural thumb zone stays anatomically accurate while the hard-to-reach red zone expands realistically.
- **35 Devices Across 6 Form Factors:**
  - **iPhone:** SE (4.7"), 13 mini, 14, 15/16/16e, 16 Plus, Air (6.5"), 16/17/18 Pro (6.3"), 16/17/18 Pro Max (6.9").
  - **Android:** Galaxy S24/S25/S26, S25+/S26+, S25/S26 Ultra, Google Pixel 9/10/10 Pro, Pixel Pro XL, mainstream 6.7".
  - **Foldables:** iPhone Duo (Closed & Open), Galaxy Z Fold 8 (4:3 Cover & Open), Galaxy Z Fold 8 Ultra / Fold 7, Galaxy Z Flip 8 / Flip 7 (4.1" FlexWindow & 6.9" Open with **Flex Mode**), Pixel 10 Pro Fold.
  - **Tablets:** iPad mini 8.3", iPad Air/Pro 11", iPad Pro 13", Galaxy Tab S10/S11 (Two-Hand Sides & Desk/Lap modes).
  - **Self-Checkout & Kiosks (SCO):** Countertop POS 15.6", Retail SCO 24", QSR Order Kiosk 32", Tall Terminal 43" with mounting height from floor (`650–1150 mm`), protruding shelf toggle, and **Universal / Standing / ADA Wheelchair / Child** profiles.
  - **Smart Displays:** Echo Show 5 / Nest Hub 7", Echo Show 8 / Nest Hub Max 10", Yandex Station Duo Max 10.5", Echo Show 15 Wall Hub (Countertop & Wall-Mount modes).
- **Auto-Detection & Batch Mode:** Select one frame or an entire user flow. ReachMap automatically detects the closest device and orientation (including long scrollable frames) and applies or updates overlays in one click.
- **Non-Destructive Overlays:** Overlays are created as locked sibling frames (`🔥 ReachMap`) directly over your screens. Your Auto Layout, constraints, and internal layers are never touched.
- **Two Visual Styles:** **Smooth Heatmap** (gradient) for quick UX checks and **Contour Zones** (sharp sector outlines) for client and stakeholder presentations, plus an optional vector **Legend card** below the frame.
- **Automated Tap Target Audit:** Scans prototype-linked layers and common control names (`Button`, `CTA`, `Tab`, `Icon`, `Nav`, etc.), checks reach zone, hinge overlap, minimum target size (`44–64 px`), and neighbor spacing (`≥ 8–12 px`), calculates an **Ergonomics Score (0–100)**, and jumps straight to any flagged layer on click.
- **100% Private & Offline:** `networkAccess: { allowedDomains: ["none"] }`. Your designs never leave Figma.

---

## Research Foundation

Every zone boundary and audit threshold is grounded in published ergonomics research and accessibility standards:

- **Smartphones:** Steven Hoober (*How Do Users Really Hold Mobile Devices?*, UXmatters, 2013), Scott Hurff (*Thumb Zone*, 2014), Apple Human Interface Guidelines (`44×44 pt`), Material Design 3 (`48×48 dp`, `≥ 8 dp` spacing), Samsung One UI Ergonomics.
- **Foldables:** Android `WindowManager` & Material 3 Adaptive guidelines (reduced tap accuracy over hinge creases, Flex/Tabletop split posture).
- **Tablets:** Two-handed side-grip ergonomics (outer 20–25% thumb arcs vs. central viewing area).
- **Self-Checkout Kiosks:** 2010 ADA Standards for Accessible Design (`380–1220 mm` unobstructed reach, `1120 mm` ceiling with protruding shelf) and EN 301 549.
- **Smart Displays:** Google Nest Hub & Amazon Echo Show UX guidelines (natural touch concentrated in the lower 40%, upper 60% glanceable, `56–64 dp` targets at 0.5–1.2 m distance).

---

## How to Use

### 1. Generate a Reach Map
1. Select one or more screen frames on your Figma canvas.
2. Open **ReachMap — Touch Ergonomics**. The plugin automatically detects the closest device and orientation (marked with a green **Auto** badge).
3. Adjust the ergonomic scenario if needed:
   - **Phones:** choose Grip (`Right`, `Left`, `Two-Thumb`, `Cradled`) and Hand Size (`Small`, `Medium`, `Large`).
   - **Foldables:** toggle between `Flat (180°)` and `Flex Mode (90°)` on flip devices, and toggle **Highlight hinge zone**.
   - **Tablets:** switch between `Two-Hand Sides` and `Desk / Lap`.
   - **Kiosks (SCO):** choose `Universal`, `Standing`, `ADA`, or `Child`, set the screen's **Bottom Edge Height** from the floor, and toggle **Protruding shelf** if applicable.
   - **Smart Displays:** switch between `Countertop` and `Wall Mount`.
4. Choose **Smooth Heatmap** or **Contour Zones**, adjust **Opacity** (`10%–80%`), and toggle **Show legend below frame**.
5. Click **Apply Heatmap**. Changing settings and clicking **Update Heatmap** refreshes the existing overlay in place without creating duplicates.
6. Click **Remove** to remove overlays from selected frames, or **Clear all overlays on page** to clean the entire page.

### 2. Run a Tap Target Audit
1. Select your screen frame(s) and switch to the **Tap Audit** tab.
2. Confirm the target device and grip/profile match your use case.
3. Click **Run Tap Target Audit**.
4. Review the **Ergonomics Score (0–100)** and click any flagged issue (`Critical` or `Warning`) to zoom directly to that layer on the Figma canvas.

---

## Local Development

### Prerequisites
- Node.js 20+
- Figma Desktop app

### Setup & Build
```bash
git clone https://github.com/cybertatar/figmareachmap.git
cd figmareachmap
npm install
npm run build
```

### Load in Figma Desktop
1. Open **Figma Desktop** -> **Plugins** -> **Development** -> **Import plugin from manifest...**
2. Select `manifest.json` from the cloned repository.
3. Run **ReachMap — Touch Ergonomics** on any design file.

### Tests & Typecheck
```bash
npm run typecheck
npm test
```

The test suite verifies:
- All 35 device profiles and exact viewport auto-detection
- Physical millimeter math across all 6 ergonomic models
- Mocked Figma Plugin API behavior (non-destructive overlays, nested Auto Layout frames, audit scoring)
- Figma Community publishing compliance (`dynamic-page`, `allowedDomains: ["none"]`, zero external URLs)

---

## Support & Feedback

Found a bug, want a new device added, or have feedback on ergonomic calibration?
Open an issue on GitHub: **[github.com/cybertatar/figmareachmap/issues](https://github.com/cybertatar/figmareachmap/issues)**

---

## License

[MIT](LICENSE)
