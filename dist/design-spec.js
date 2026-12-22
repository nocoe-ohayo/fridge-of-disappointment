'use strict';

/* Shared semantic contract. Rendered values live in tokens.css.
   CSS media-query thresholds are the only duplicated literal dimensions,
   because custom properties cannot substitute into standard media queries. */
const BREAKPOINTS = Object.freeze({ mobileMax: 599, tabletMin: 600, desktopMin: 1024, wideMin: 1440 });
const DESIGN_TOKENS = Object.freeze({
  typography: [11, 12, 13, 15, 17, 20, 22, 28, 34],
  spacing: [4, 8, 12, 16, 20, 24, 32, 40],
  semanticColors: ['window', 'surface', 'text', 'secondary', 'tertiary', 'accent', 'red', 'green-text', 'control-border', 'button-fill', 'button-label']
});
const MATERIALS = Object.freeze({ filter: '--glass-filter', blur: '--material-blur', fallback: '--chrome-solid', targets: ['.toolbar', '.tab-bar', 'dialog'] });
const COMPONENT_SPECS = Object.freeze({ toolbar: '.toolbar', tabs: '.tab-bar', search: '.search', group: '.settings-group', segment: '.seg', row: '.recipe-card', sheet: '#dialog' });
const MOTION_SPECS = Object.freeze({ standard: '--motion-standard', sheet: '--motion-sheet', reduced: 'prefers-reduced-motion: reduce' });
const LAYOUT_SPECS = Object.freeze({ mobile: 'single column and tabs', tablet: 'sidebar and stacked results', desktop: 'sidebar, results and inspector' });
const A11Y_SPECS = Object.freeze({ bodyContrast: 4.5, bigTextContrast: 3, boundaryContrast: 3, fontScale: 2, touch: 44, pointer: 28 });
const DENSITY_SPECS = Object.freeze({ touch: '--target-touch', pointer: '--target-pointer', primary: '--target-primary', toolbar: '--toolbar-height' });

function colorComponents(hex) {
  return hex.trim().replace(/^#/, '').match(/.{2}/g).map(value => parseInt(value, 16) / 255);
}

function luminance(hex) {
  const rgb = colorComponents(hex).map(value => value <= 0.04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4);
  return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
}

function contrast(a, b) {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + .05) / (values[1] + .05);
}

function runSelfTests() {
  const css = getComputedStyle(document.documentElement);
  const token = key => css.getPropertyValue('--' + key).trim();
  const pairs = ['text', 'secondary', 'tertiary', 'accent', 'red', 'green-text'].flatMap(fg =>
    ['surface', 'side', 'chrome-solid', 'selected'].map(bg => [fg, bg, 4.5]));
  pairs.push(['button-label', 'button-fill', 4.5], ['button-label', 'button-pressed', 4.5],
    ['control-border', 'surface', 3], ['focus', 'surface', 3]);
  const contrastChecks = pairs.map(([fg, bg, threshold]) => ({
    fg, bg, threshold, ratio: Number(contrast(token(fg), token(bg)).toFixed(2))
  }));
  const target = innerWidth <= BREAKPOINTS.mobileMax ? A11Y_SPECS.touch : A11Y_SPECS.pointer;
  const controls = Array.from(document.querySelectorAll('button, input, select'))
    .filter(node => node.getClientRects().length && !node.hidden);
  const undersized = controls.map(node => {
    const r = node.getBoundingClientRect();
    return { target: node.id || node.getAttribute('aria-label') || node.textContent.trim(), width: r.width, height: r.height };
  }).filter(r => r.width + .5 < target || r.height + .5 < target);
  return {
    width: innerWidth, theme: document.documentElement.dataset.theme, fontSize: css.fontSize,
    tokenCoverage: DESIGN_TOKENS.semanticColors.every(name => token(name)),
    contrastChecks, contrastPassed: contrastChecks.every(item => item.ratio >= item.threshold),
    undersized, horizontalOverflow: Math.max(0, document.documentElement.scrollWidth - innerWidth),
    reducedMotion: matchMedia('(' + MOTION_SPECS.reduced + ')').matches,
    geometry: 'viewport CSS pixels; native accessibility and optical appearance need manual review'
  };
}
if (new URLSearchParams(location.search).get('debug') === '1') {
  globalThis.runSelfTests = runSelfTests;
}
