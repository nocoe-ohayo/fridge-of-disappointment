# HIG adaptation — baseline audit

Baseline: `ac2f33bee0d35c4bf17cb9254da6c2ec727d2ff5` (workspace-layout). The desktop is Electron, the mobile app Android WebView; neither ships Apple frameworks. The material is CSS, not Apple's proprietary Liquid Glass renderer. No iOS build, website release, analytics, account or network permission is introduced.

| ID | Evidence / root cause | Change | Files | Risk / review |
|---|---|---|---|---|
| D1 | `app.css` :root palette, literal white/#34c759 in rules; no complete semantic scale | Semantic palette + contrast-tested roles | tokens.css, app.css | theme review |
| D2 | fixed px sizes, 9px score caption; desktop font selection inconsistent | system stack, rem typography, wrapping | tokens.css, app.css | 200% text fixture; device font review |
| D3 | working Pantry/Recipes mobile tabs, desktop inspector; same app state | retain responsive mapping, named modal | index.html, app.js | preserve behaviors |
| D4 | `.add` 25px desktop/30px mobile, removal small, no explicit active state | target sizes, focus, pressed, disabled | app.css | hit area tests |
| D5 | irregular padding/row heights, group labels | shared spacing/row tokens, inset separators | tokens.css, app.css | visual review |
| D6 | dark theme present; translucent small text not contrast-tested | opaque readable semantic label values, paired themes | tokens.css | automated contrast; visual check |
| D7 | reduced motion already present; dialog no defined entry | motion tokens, nonblocking transition/opacity; reduce motion | app.css | actual frame timing unmeasured |
| D8 | toolbar/tab blur present, modal backdrop blurred, weak fallback | blur only chrome/sheet, solid fallback, reduced transparency | app.css | WebView GPU performance unmeasured |
| D9 | +/×/›/check character used as icon | vector icons; decorative marks hidden from AT | app.js, index.html, app.css | visual review |
| D10 | synchronous local recipe computation; existing empty states, no asynchronous loader | retain empty and inline validation; no invented loading, retry or toast | app.js, app.css | no network states applicable |
| D11 | 760px compact breakpoint; fixed toolbar heights and no top/side safe areas | mobile <600, tablet intermediate, desktop ≥1024; safe areas, scroll, text resize | app.css, app.js | native keyboard/notch manual |
| D12 | baseline does not call APIs or collect analytics; existing IDs/engine/storage links | preserve ID inventory and data, engine, native manifests | tests, scripts | compare baseline |
| D13 | mobile taps show dialog, desktop selects inspector; hover not scoped | hover media, focus restoration, page mapping | app.css, app.js | screen reader manual |
| D14 | three panes and keyboard via HTML buttons; Ctrl+F not mapped | preserve panes; Ctrl/Cmd+F focuses existing search | app.js, app.css | actual Electron keyboard manual; no extra context-menu actions |
| D15 | mobile tabs and dialog, weak touch targets and safe inset | targets, anchored floating tab, sheet, safe areas | app.css | real Android inset/IME manual |

## Screen mapping

| Existing section | Mobile | Desktop | Preserved |
|---|---|---|---|
| Pantry | navigation title, grouped ingredients/search/filter, Tab | compact scrollable sidebar | add/remove, sample, clear, all filters, existing navigation |
| Recipes | title, ranking segment, grouped results | list column, selected recipe inspector | both ranking modes, show more, source and scores |
| Recipe details | native HTML dialog adapted as bottom sheet | inspector, existing details modal | ingredient lists, summary, Done, no new route |
| About | sheet | modal panel | version, dataset/license and release links |

All pages share CSS custom properties and native HTML semantics. Existing keyboard-visible focus and reduce-motion settings are strengthened, not replaced. No Apple font files or branding assets included. English app text is retained; README remains bilingual. RTL and forced-colors layout are best effort; real VoiceOver/TalkBack, device text scaling, IME, GPU and non-Chromium native runtime require manual tests. No dummy switches, alerts, menus or loaders are added to screens that do not have them.
