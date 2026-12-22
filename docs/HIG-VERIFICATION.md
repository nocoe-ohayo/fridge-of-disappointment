# HIG implementation / verification
Candidate commit: `98c111d59fd2e50187129bcc30bf94d9ab7bf62b`. Baseline: `ac2f33bee0d35c4bf17cb9254da6c2ec727d2ff5`.

[CI run 51094144327](https://github.com/nocoe-ohayo/fridge-of-disappointment/actions/runs/51094144327) completed successfully on 2026-12-22 UTC. Engine/static suite: 11/11. Renderer smoke test: desktop selection, mobile tabs, modal, filtering, local pantry persistence and release link. HIG renderer matrix: 48 cases (six widths × two themes × two root font scales × two views), no reported contrast, target-size or horizontal-overflow failures. The artifact includes `hig-report.json` and actual browser-rendered screenshots.

| Check | Result | Evidence and limits |
|---|---|---|
| K1 | Partial pass | Static test rejects literal hex/rgb/colors and px dimensions in app.css outside media/feature queries; typography/spacing/material sizes are centralized in tokens.css; legacy relative percentages, unitless layout/line-height, SVG coordinates, selectors and shell colors are exceptions. Weight/line-height/percentage values not exhaustively audited. |
| K2 | Pass for tested palette | Contrast computations for label, secondary/tertiary text, red/green/accent across surface/side/chrome/selection, filled action labels and control/focus boundary. Actual composite pixels and every control state need manual review. |
| K3 | Partial pass | Visible buttons, inputs and selects measured at 44px mobile, 28px desktop. Primary buttons use 32px minimum. Adjacent spacing of all controls not exhaustively tested; grouped rows have separator rather than 8px gap. Links/actual touch and pointer hardware require manual review. |
| K4 | Pass for tested invariants | Static HTML ID set, data, ranking engine and Android manifest/Activity SHA-256 unchanged relative to workspace-layout baseline. Existing shell source changes only add local static file allowlist. No routes/API/telemetry/permissions changed. Tab/inspector behavior tested. Manual semantics comparison remains. |
| K5 | Pass for tested palette | Light and dark checks and screenshots; visual readability of all layers needs manual review. |
| K6 | Partial pass | 200% root font scaling, both views, six widths and both themes: no horizontal overflow, sampled controls meet targets. Clipping and OS text scaling on real devices not verified. |
| K7 | Partial pass | Reduced-motion dialog has animationName=none; modal initial scroll is 0 and first Tab stays inside; close works. Native modal focus containment used. Adjacent-frame absolute difference / frame timing not measured. |
| K8 | Partial pass | 320, 375, 430, 768, 1024, 1440 CSS px across themes and scales; no document horizontal overflow. Safe area CSS and Android insets exist; landscape, native keyboard and physical notch behavior unmeasured. |
| K9 | Partial pass | Real CSS backdrop-filter, @supports and solid background fallback, reduced transparency; SVG path icons; no raster effect. Actual optical appearance requires human review. |
| K10 | Partial pass | Existing button/segment/search/list/dialog states in CSS and native controls. No artificial loading, switch, alert or menu since these features do not exist. Exhaustive interactive state automation incomplete. |
| K11 | Recorded | CSS app 25,804 B + tokens 4,142 B; JS app 15,036 B + spec 3,856 B. Baseline CSS and JS were smaller; no UI runtime dependency added. Chromium render timing, WebView GPU, long tasks and power impact unmeasured. |
| K12 | Partial pass | Common DOM, token spec, data and ranking; cross-device smoke test and desktop keyboard search shortcut. Device TalkBack/VoiceOver reading order unmeasured. |
| K13 | Partial pass | Three desktop panes, selection inspector and keyboard focus, Ctrl/Cmd+F mapped to existing pantry search. Tablet stacked result/inspector; no new context-menu commands or routes. Native Windows keyboard and window scaling unmeasured. |
| K14 | Partial pass | Tabs, sheet, 44px target geometry, keyboard focus and safe area CSS; actual Android IME/safe area and gestures unmeasured. |
| K15 | Manual review | Screenshots from CI artifact for light/dark and mobile dialogs, not promotional artwork. Visual matching to HIG not certified. |

## Run
```sh
npm test
npm install --no-save --package-lock=false playwright@1.62.1
npx playwright install --with-deps chromium
node scripts/smoke-ui.cjs
node scripts/hig-ui.cjs
```

Load the local renderer with `?debug=1` and use `runSelfTests()` in developer tools to see actual dimensions, palette contrast ratios and overflow. No debug button or additional route is added.

## Assumptions and scope
The shipping target remains **Windows Electron + Android APK**, not a hosted site or iOS. One DOM and CSS codebase, system-local font stack, no Apple assets or proprietary material renderer; semantic blue accent and light/dark modes follow system by default, manual toggle retained. No large library added, no new permissions, no account or telemetry, same data and ranking. Existing local renderer supports mobile/tablet/desktop; tablet intermediate layout uses sidebar and stacked recipe/inspector. Existing SVG paths and application icon retained; new UI icons are vector paths. Existing interactions are mapped only. True platform screen reader, OS keyboard, GPU, device font scaling, high-contrast/RTL and installed Windows/Android package verification remain manual. No public release is overwritten by this candidate.
