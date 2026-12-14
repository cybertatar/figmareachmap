import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  CATEGORY_META,
  DEFAULT_DEVICE_ID,
  DEVICES,
  getDeviceById,
  getOrientedPhysicalMm,
} from '../data/devices';
import { createDefaultOptions } from '../engine/models';
import {
  formatScenarioSubtitle,
  renderHeatmapPngBytes,
  renderHeatmapToCanvas,
} from '../engine/renderer';
import type {
  AuditReport,
  DeviceCategory,
  HandSize,
  HeatmapOptions,
  KioskProfile,
  PluginToUIMessage,
  SelectedFrameInfo,
  SmartphoneGrip,
  UIToPluginMessage,
} from '../shared/types';

const CATEGORY_ORDER: DeviceCategory[] = [
  'iphone',
  'android',
  'foldable',
  'tablet',
  'kiosk',
  'smart-display',
];

function postToPlugin(msg: UIToPluginMessage): void {
  parent.postMessage({ pluginMessage: msg }, '*');
}

function sliderPercent(value: number, min: number, max: number): string {
  const pct = ((value - min) / Math.max(1, max - min)) * 100;
  return `${Math.max(0, Math.min(100, pct))}%`;
}

export const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'map' | 'audit'>('map');
  const [frames, setFrames] = useState<SelectedFrameInfo[]>([]);
  const [totalOverlaysOnPage, setTotalOverlaysOnPage] = useState(0);
  const [autoDetected, setAutoDetected] = useState(false);

  const [options, setOptions] = useState<HeatmapOptions>(() =>
    createDefaultOptions(getDeviceById(DEFAULT_DEVICE_ID))
  );

  const [pickerOpen, setPickerOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [busy, setBusy] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [auditReports, setAuditReports] = useState<AuditReport[]>([]);

  const previewCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const device = useMemo(() => getDeviceById(options.deviceId), [options.deviceId]);
  const physMm = useMemo(
    () => getOrientedPhysicalMm(device, options.orientation),
    [device, options.orientation]
  );

  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      const msg = event.data?.pluginMessage as PluginToUIMessage | undefined;
      if (!msg) return;

      switch (msg.type) {
        case 'selection-changed': {
          setFrames(msg.frames);
          setTotalOverlaysOnPage(msg.totalOverlaysOnPage);
          setErrorMsg(null);
          if (msg.frames.length > 0) {
            const first = msg.frames[0];
            const detDevice = getDeviceById(first.detectedDeviceId);
            setOptions((prev) => ({
              ...prev,
              deviceId: detDevice.id,
              orientation: first.detectedOrientation,
              kioskMountHeightMm:
                detDevice.defaultMountHeightMm ?? prev.kioskMountHeightMm,
              smartDisplayMount:
                detDevice.defaultDisplayMount ?? prev.smartDisplayMount,
              showHinge: Boolean(detDevice.hinge),
            }));
            setAutoDetected(true);
          } else {
            setAutoDetected(false);
          }
          break;
        }
        case 'overlay-applied':
        case 'overlay-removed': {
          setBusy(false);
          break;
        }
        case 'audit-result': {
          setAuditReports(msg.reports);
          setBusy(false);
          break;
        }
        case 'error': {
          setErrorMsg(msg.message);
          setBusy(false);
          break;
        }
      }
    };

    window.addEventListener('message', handleMessage);
    postToPlugin({ type: 'ui-ready' });
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  useEffect(() => {
    const canvas = previewCanvasRef.current;
    if (!canvas) return;
    const ratio = physMm.width / Math.max(1, physMm.height);
    const maxW = 48;
    const maxH = 70;
    let w = maxW;
    let h = Math.round(maxW / ratio);
    if (h > maxH) {
      h = maxH;
      w = Math.round(maxH * ratio);
    }
    renderHeatmapToCanvas(canvas, device, options, Math.max(20, w), Math.max(20, h));
  }, [device, options, physMm]);

  const filteredDevicesByCategory = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return CATEGORY_ORDER.map((cat) => ({
      category: cat,
      label: CATEGORY_META[cat].label,
      items: DEVICES.filter(
        (d) =>
          d.category === cat &&
          (!q ||
            d.name.toLowerCase().includes(q) ||
            d.shortName.toLowerCase().includes(q) ||
            CATEGORY_META[cat].label.toLowerCase().includes(q))
      ),
    })).filter((g) => g.items.length > 0);
  }, [searchQuery]);

  const selectDevice = (id: string) => {
    const next = getDeviceById(id);
    setOptions((prev) => ({
      ...prev,
      deviceId: next.id,
      orientation: next.defaultOrientation,
      kioskMountHeightMm: next.defaultMountHeightMm ?? prev.kioskMountHeightMm,
      smartDisplayMount: next.defaultDisplayMount ?? prev.smartDisplayMount,
      showHinge: Boolean(next.hinge),
      foldableMode: next.hinge?.supportsFlexMode ? prev.foldableMode : 'flat',
    }));
    setAutoDetected(false);
    setPickerOpen(false);
    setSearchQuery('');
  };

  const toggleOrientation = () => {
    if (!device.supportsRotation) return;
    setOptions((prev) => ({
      ...prev,
      orientation: prev.orientation === 'portrait' ? 'landscape' : 'portrait',
    }));
  };

  const handleApply = async () => {
    if (frames.length === 0) return;
    setBusy(true);
    setErrorMsg(null);
    try {
      const refFrame = frames[0];
      const pngBytes = await renderHeatmapPngBytes(
        device,
        options,
        refFrame.width,
        refFrame.height
      );
      postToPlugin({
        type: 'apply-overlay',
        options,
        pngBytes,
        legendTitle: device.shortName,
        legendSubtitle: formatScenarioSubtitle(device, options),
        legendRef: device.researchRef,
      });
    } catch (e) {
      setErrorMsg(e instanceof Error ? e.message : 'Failed to render heatmap');
      setBusy(false);
    }
  };

  const handleRemoveSelection = () => {
    setBusy(true);
    postToPlugin({ type: 'remove-overlay', scope: 'selection' });
  };

  const handleRemovePage = () => {
    setBusy(true);
    postToPlugin({ type: 'remove-overlay', scope: 'page' });
  };

  const handleRunAudit = () => {
    if (frames.length === 0) return;
    setBusy(true);
    setErrorMsg(null);
    postToPlugin({ type: 'run-audit', options });
  };

  const hasAnySelectedOverlay = frames.some((f) => f.hasOverlay);
  const totalIssues = auditReports.reduce((acc, r) => acc + r.issues.length, 0);
  const opacityPct = Math.round(options.opacity * 100);

  return (
    <div className="app">
      {/* Top Tabs */}
      <div className="tabs">
        <button
          className={`tab-btn ${activeTab === 'map' ? 'active' : ''}`}
          onClick={() => setActiveTab('map')}
        >
          Reach Map
        </button>
        <button
          className={`tab-btn ${activeTab === 'audit' ? 'active' : ''}`}
          onClick={() => setActiveTab('audit')}
        >
          Tap Audit
          {totalIssues > 0 && <span className="badge-count">{totalIssues}</span>}
        </button>
      </div>

      {/* Main Scrollable Content */}
      <div className="content">
        {/* SECTION 1: Target Frame & Device */}
        <div className="section-block">
          <div className="selection-bar">
            {frames.length === 0 ? (
              <div className="selection-left">
                <span className="selection-dot empty" />
                <span className="selection-empty">
                  Select a screen frame on canvas
                </span>
              </div>
            ) : frames.length === 1 ? (
              <>
                <div className="selection-left">
                  <span className="selection-dot" />
                  <span className="selection-title" title={frames[0].name}>
                    {frames[0].name}
                  </span>
                </div>
                <span className="selection-meta">
                  {frames[0].width} × {frames[0].height}
                </span>
              </>
            ) : (
              <>
                <div className="selection-left">
                  <span className="selection-dot" />
                  <span className="selection-title">
                    {frames.length} frames selected
                  </span>
                </div>
                <span className="selection-meta">Batch mode</span>
              </>
            )}
          </div>

          {errorMsg && <div className="error-banner">{errorMsg}</div>}

          <div className="field">
            <div className="field-header">
              <span className="field-label">Device</span>
              <span className="selection-meta">
                {CATEGORY_META[device.category].shortLabel}
              </span>
            </div>

            <div className="device-row">
              <button
                className="device-trigger"
                onClick={() => setPickerOpen((o) => !o)}
                title={device.name}
              >
                <span className="device-trigger-name">{device.name}</span>
                <span className="device-trigger-right">
                  {autoDetected && <span className="auto-pill">Auto</span>}
                  <span className="chevron">{pickerOpen ? '▴' : '▾'}</span>
                </span>
              </button>
              <button
                className="icon-btn"
                onClick={toggleOrientation}
                disabled={!device.supportsRotation}
                title={
                  options.orientation === 'portrait'
                    ? 'Portrait — click to rotate'
                    : 'Landscape — click to rotate'
                }
                aria-label="Rotate orientation"
              >
                <svg width="14" height="14" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M13.5 8A5.5 5.5 0 1 1 11.8 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M12 1.8V4.5H9.3"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>

            {pickerOpen && (
              <div
                className="device-dropdown"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setPickerOpen(false);
                    setSearchQuery('');
                  }
                }}
              >
                <input
                  className="search-input"
                  type="text"
                  placeholder="Search iPhone 18, Duo, Fold 8, Flip 8, Kiosk..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  autoFocus
                />
                <div className="device-list">
                  {filteredDevicesByCategory.map((group) => (
                    <React.Fragment key={group.category}>
                      <div className="device-group-header">{group.label}</div>
                      {group.items.map((item) => (
                        <button
                          key={item.id}
                          className={`device-option ${
                            item.id === device.id ? 'selected' : ''
                          }`}
                          onClick={() => selectDevice(item.id)}
                        >
                          <span>{item.name}</span>
                          <span className="device-option-dims">
                            {item.viewport.width}×{item.viewport.height}
                          </span>
                        </button>
                      ))}
                    </React.Fragment>
                  ))}
                </div>
              </div>
            )}
          </div>

          {activeTab === 'map' && (
            <div className="preview-card">
              <div className="preview-canvas-wrap">
                <canvas ref={previewCanvasRef} className="preview-canvas" />
              </div>
              <div className="preview-info">
                <div className="preview-specs">
                  {physMm.width} × {physMm.height} mm · Target ≥{' '}
                  {device.minTargetPx} px
                </div>
                <div className="preview-sub">
                  {formatScenarioSubtitle(device, options)}
                </div>
                <div className="legend-inline">
                  <span className="legend-dot-item">
                    <span className="dot" style={{ background: '#22c55e' }} />
                    Natural
                  </span>
                  <span className="legend-dot-item">
                    <span className="dot" style={{ background: '#eab308' }} />
                    Stretch
                  </span>
                  <span className="legend-dot-item">
                    <span className="dot" style={{ background: '#ef4444' }} />
                    Hard
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {activeTab === 'map' ? (
          <>
            {/* SECTION 2: Ergonomic Scenario */}
            <div className="section-block">
              {(device.ergonomicModel === 'smartphone' ||
                device.ergonomicModel === 'foldable-flip') && (
                <>
                  {device.hinge?.supportsFlexMode && (
                    <div className="field">
                      <span className="field-label">Posture</span>
                      <div className="segmented">
                        <button
                          className={`seg-btn ${
                            options.foldableMode === 'flat' ? 'active' : ''
                          }`}
                          onClick={() =>
                            setOptions((p) => ({ ...p, foldableMode: 'flat' }))
                          }
                        >
                          Flat (180°)
                        </button>
                        <button
                          className={`seg-btn ${
                            options.foldableMode === 'flex' ? 'active' : ''
                          }`}
                          onClick={() =>
                            setOptions((p) => ({ ...p, foldableMode: 'flex' }))
                          }
                        >
                          Flex Mode (90°)
                        </button>
                      </div>
                    </div>
                  )}

                  {options.foldableMode !== 'flex' && (
                    <>
                      <div className="field">
                        <span className="field-label">Grip</span>
                        <div className="segmented">
                          {(
                            [
                              ['right', 'Right'],
                              ['left', 'Left'],
                              ['two-thumb', 'Two-Thumb'],
                              ['cradled', 'Cradled'],
                            ] as Array<[SmartphoneGrip, string]>
                          ).map(([val, label]) => (
                            <button
                              key={val}
                              className={`seg-btn ${
                                options.smartphoneGrip === val ? 'active' : ''
                              }`}
                              onClick={() =>
                                setOptions((p) => ({
                                  ...p,
                                  smartphoneGrip: val,
                                }))
                              }
                            >
                              {label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="field">
                        <span className="field-label">Hand Size</span>
                        <div className="segmented">
                          {(['S', 'M', 'L'] as HandSize[]).map((sz) => (
                            <button
                              key={sz}
                              className={`seg-btn ${
                                options.handSize === sz ? 'active' : ''
                              }`}
                              onClick={() =>
                                setOptions((p) => ({ ...p, handSize: sz }))
                              }
                            >
                              {sz === 'S'
                                ? 'Small'
                                : sz === 'M'
                                  ? 'Medium'
                                  : 'Large'}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>
                  )}
                </>
              )}

              {(device.ergonomicModel === 'tablet' ||
                device.ergonomicModel === 'foldable-fold') && (
                <>
                  <div className="field">
                    <span className="field-label">Grip</span>
                    <div className="segmented">
                      <button
                        className={`seg-btn ${
                          options.tabletGrip === 'two-hand' ? 'active' : ''
                        }`}
                        onClick={() =>
                          setOptions((p) => ({ ...p, tabletGrip: 'two-hand' }))
                        }
                      >
                        Two-Hand Sides
                      </button>
                      <button
                        className={`seg-btn ${
                          options.tabletGrip === 'desk' ? 'active' : ''
                        }`}
                        onClick={() =>
                          setOptions((p) => ({ ...p, tabletGrip: 'desk' }))
                        }
                      >
                        Desk / Lap
                      </button>
                    </div>
                  </div>

                  {options.tabletGrip === 'two-hand' && (
                    <div className="field">
                      <span className="field-label">Hand Size</span>
                      <div className="segmented">
                        {(['S', 'M', 'L'] as HandSize[]).map((sz) => (
                          <button
                            key={sz}
                            className={`seg-btn ${
                              options.handSize === sz ? 'active' : ''
                            }`}
                            onClick={() =>
                              setOptions((p) => ({ ...p, handSize: sz }))
                            }
                          >
                            {sz === 'S'
                              ? 'Small'
                              : sz === 'M'
                                ? 'Medium'
                                : 'Large'}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </>
              )}

              {device.ergonomicModel === 'kiosk' && (
                <>
                  <div className="field">
                    <span className="field-label">User Profile (ADA / EN 301 549)</span>
                    <div className="segmented">
                      {(
                        [
                          ['universal', 'Universal'],
                          ['standing', 'Standing'],
                          ['ada', 'ADA'],
                          ['child', 'Child'],
                        ] as Array<[KioskProfile, string]>
                      ).map(([val, label]) => (
                        <button
                          key={val}
                          className={`seg-btn ${
                            options.kioskProfile === val ? 'active' : ''
                          }`}
                          onClick={() =>
                            setOptions((p) => ({ ...p, kioskProfile: val }))
                          }
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="field">
                    <div className="field-header">
                      <span className="field-label">Bottom Edge Height</span>
                      <span className="field-value">
                        {options.kioskMountHeightMm} mm
                      </span>
                    </div>
                    <input
                      className="range-slider"
                      type="range"
                      min={650}
                      max={1150}
                      step={10}
                      value={options.kioskMountHeightMm}
                      style={
                        {
                          '--slider-pct': sliderPercent(
                            options.kioskMountHeightMm,
                            650,
                            1150
                          ),
                        } as React.CSSProperties
                      }
                      onChange={(e) =>
                        setOptions((p) => ({
                          ...p,
                          kioskMountHeightMm: Number(e.target.value),
                        }))
                      }
                    />
                  </div>

                  <label className="toggle-row">
                    <span className="toggle-text">
                      <span className="toggle-title">Protruding shelf</span>
                      <span className="toggle-hint">
                        Lowers ADA reach ceiling to 1120 mm
                      </span>
                    </span>
                    <span className="switch">
                      <input
                        type="checkbox"
                        checked={options.kioskHasShelf}
                        onChange={(e) =>
                          setOptions((p) => ({
                            ...p,
                            kioskHasShelf: e.target.checked,
                          }))
                        }
                      />
                      <span className="switch-track" />
                    </span>
                  </label>
                </>
              )}

              {device.ergonomicModel === 'smart-display' && (
                <div className="field">
                  <span className="field-label">Placement</span>
                  <div className="segmented">
                    <button
                      className={`seg-btn ${
                        options.smartDisplayMount === 'countertop'
                          ? 'active'
                          : ''
                      }`}
                      onClick={() =>
                        setOptions((p) => ({
                          ...p,
                          smartDisplayMount: 'countertop',
                        }))
                      }
                    >
                      Countertop
                    </button>
                    <button
                      className={`seg-btn ${
                        options.smartDisplayMount === 'wall' ? 'active' : ''
                      }`}
                      onClick={() =>
                        setOptions((p) => ({ ...p, smartDisplayMount: 'wall' }))
                      }
                    >
                      Wall Mount
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 3: Overlay Appearance */}
            <div className="section-block">
              <div className="field">
                <span className="field-label">Overlay Style</span>
                <div className="segmented">
                  <button
                    className={`seg-btn ${
                      options.style === 'heatmap' ? 'active' : ''
                    }`}
                    onClick={() =>
                      setOptions((p) => ({ ...p, style: 'heatmap' }))
                    }
                  >
                    Smooth Heatmap
                  </button>
                  <button
                    className={`seg-btn ${
                      options.style === 'zones' ? 'active' : ''
                    }`}
                    onClick={() =>
                      setOptions((p) => ({ ...p, style: 'zones' }))
                    }
                  >
                    Contour Zones
                  </button>
                </div>
              </div>

              <div className="field">
                <div className="field-header">
                  <span className="field-label">Opacity</span>
                  <span className="field-value">{opacityPct}%</span>
                </div>
                <input
                  className="range-slider"
                  type="range"
                  min={10}
                  max={80}
                  step={5}
                  value={opacityPct}
                  style={
                    {
                      '--slider-pct': sliderPercent(opacityPct, 10, 80),
                    } as React.CSSProperties
                  }
                  onChange={(e) =>
                    setOptions((p) => ({
                      ...p,
                      opacity: Number(e.target.value) / 100,
                    }))
                  }
                />
              </div>

              <div className="toggle-list">
                <label className="toggle-row">
                  <span className="toggle-text">
                    <span className="toggle-title">Show legend below frame</span>
                    <span className="toggle-hint">
                      Adds device, grip & research source card
                    </span>
                  </span>
                  <span className="switch">
                    <input
                      type="checkbox"
                      checked={options.showLegend}
                      onChange={(e) =>
                        setOptions((p) => ({
                          ...p,
                          showLegend: e.target.checked,
                        }))
                      }
                    />
                    <span className="switch-track" />
                  </span>
                </label>

                {device.hinge && (
                  <label className="toggle-row">
                    <span className="toggle-text">
                      <span className="toggle-title">Highlight hinge zone</span>
                      <span className="toggle-hint">
                        Marks reduced-accuracy crease band
                      </span>
                    </span>
                    <span className="switch">
                      <input
                        type="checkbox"
                        checked={options.showHinge}
                        onChange={(e) =>
                          setOptions((p) => ({
                            ...p,
                            showHinge: e.target.checked,
                          }))
                        }
                      />
                      <span className="switch-track" />
                    </span>
                  </label>
                )}
              </div>
            </div>
          </>
        ) : (
          /* AUDIT TAB */
          <div className="section-block">
            <button
              className="btn-primary"
              onClick={handleRunAudit}
              disabled={frames.length === 0 || busy}
            >
              {busy
                ? 'Scanning frame...'
                : frames.length > 1
                  ? `Audit ${frames.length} Frames`
                  : 'Run Tap Target Audit'}
            </button>

            {auditReports.length === 0 ? (
              <div className="preview-sub">
                Scans interactive elements (prototype links & layers named
                Button, CTA, Tab, Icon, Nav) for reachability, hinge overlap,
                minimum size ({device.minTargetPx} px), and spacing (≥{' '}
                {device.minSpacingPx} px).
              </div>
            ) : (
              auditReports.map((report) => {
                const scoreClass =
                  report.score >= 80
                    ? 'score-good'
                    : report.score >= 55
                      ? 'score-mid'
                      : 'score-bad';
                return (
                  <div key={report.frameId} className="field">
                    <div className="audit-score-card">
                      <div>
                        <div className="selection-title">{report.frameName}</div>
                        <div className="audit-stats">
                          <span>Targets: {report.totalTargets}</span>
                          <span>·</span>
                          <span>Hard: {report.counts.hard}</span>
                          <span>·</span>
                          <span>Small: {report.counts.tooSmall}</span>
                        </div>
                      </div>
                      <div className={`score-number ${scoreClass}`}>
                        {report.score}
                      </div>
                    </div>

                    {report.issues.length === 0 ? (
                      <div className="preview-sub">
                        {report.totalTargets === 0
                          ? 'No interactive layers detected. Add prototype interactions or name controls Button / CTA / Tab.'
                          : 'Great ergonomics! All detected targets are comfortable and properly sized.'}
                      </div>
                    ) : (
                      <div className="issue-list">
                        {report.issues.map((issue) => (
                          <button
                            key={issue.nodeId}
                            className="issue-item"
                            onClick={() =>
                              postToPlugin({
                                type: 'focus-node',
                                nodeId: issue.nodeId,
                              })
                            }
                          >
                            <div className="issue-head">
                              <span className="issue-name">
                                {issue.nodeName}
                              </span>
                              <span
                                className={`severity-tag ${
                                  issue.severity === 'error'
                                    ? 'severity-error'
                                    : 'severity-warning'
                                }`}
                              >
                                {issue.severity === 'error'
                                  ? 'Critical'
                                  : 'Warning'}
                              </span>
                            </div>
                            {issue.reasons.map((reason, idx) => (
                              <span key={idx} className="issue-reason">
                                • {reason}
                              </span>
                            ))}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>
        )}
      </div>

      {/* Sticky Footer */}
      {activeTab === 'map' && (
        <div className="footer">
          <div className="footer-actions">
            <button
              className="btn-primary"
              onClick={handleApply}
              disabled={frames.length === 0 || busy}
            >
              {busy
                ? 'Rendering...'
                : frames.length > 1
                  ? `Apply to ${frames.length} Frames`
                  : hasAnySelectedOverlay
                    ? 'Update Heatmap'
                    : 'Apply Heatmap'}
            </button>
            <button
              className="btn-secondary"
              onClick={handleRemoveSelection}
              disabled={!hasAnySelectedOverlay || busy}
            >
              Remove
            </button>
          </div>
          {totalOverlaysOnPage > 0 && (
            <button
              className="link-btn"
              onClick={handleRemovePage}
              disabled={busy}
            >
              Clear all overlays on page ({totalOverlaysOnPage})
            </button>
          )}
        </div>
      )}
    </div>
  );
};
