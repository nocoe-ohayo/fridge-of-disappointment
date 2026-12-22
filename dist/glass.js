'use strict';

/* A movable optical surface, not an image of a control. SVG displacement is
   progressive enhancement; the translucent blurred capsule always works. */
function createLensOptics() {
  const ns = 'http://www.w3.org/2000/svg';
  const node = (name, attrs = {}) => {
    const el = document.createElementNS(ns, name);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, String(value));
    return el;
  };
  const svg = node('svg', { class: 'glass-definitions', width: 0, height: 0, 'aria-hidden': 'true', focusable: 'false' });
  const defs = node('defs');
  const filter = node('filter', { id:'glass-optics', x:0, y:0, width:1, height:1, filterUnits:'objectBoundingBox', primitiveUnits:'objectBoundingBox', 'color-interpolation-filters':'sRGB' });
  // Red and green channels encode opposite-edge offsets. The oval mask
  // neutralizes the center so text remains recognizable during the press.
  const vectorMap = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><defs><linearGradient id="x"><stop stop-color="#000"/><stop offset="1" stop-color="#f00"/></linearGradient><linearGradient id="y" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#000"/><stop offset="1" stop-color="#0f0"/></linearGradient><radialGradient id="edge"><stop offset=".58" stop-color="#000"/><stop offset="1" stop-color="#fff"/></radialGradient><mask id="mask"><rect width="100" height="100" fill="url(#edge)"/></mask></defs><rect width="100" height="100" fill="#808080"/><g mask="url(#mask)"><rect width="100" height="100" fill="url(#x)"/><rect width="100" height="100" fill="url(#y)" style="mix-blend-mode:screen"/></g></svg>';
  filter.append(node('feImage', { href:'data:image/svg+xml,'+encodeURIComponent(vectorMap), x:0,y:0,width:1,height:1,preserveAspectRatio:'none',result:'lens-vector' }));
  // The neutral optical displacement is the primary surface. A low-strength
  // spectral overlay adds only a slight rim tint, not three separated images.
  filter.append(node('feDisplacementMap', {in:'SourceGraphic',in2:'lens-vector',scale:'.044',xChannelSelector:'R',yChannelSelector:'G',result:'neutral-lens'}));
  const channels = [
    ['red', '.049', '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0'],
    ['green', '.044', '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0'],
    ['blue', '.039', '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0']
  ];
  for (const [channel, scale, values] of channels) {
    filter.append(node('feDisplacementMap', {in:'SourceGraphic',in2:'lens-vector',scale,xChannelSelector:'R',yChannelSelector:'G',result:channel+'-lens'}));
    filter.append(node('feColorMatrix', {in:channel+'-lens',type:'matrix',values,result:channel}));
  }
  filter.append(node('feBlend',{in:'red',in2:'green',mode:'screen',result:'rg'}));
  filter.append(node('feBlend',{in:'rg',in2:'blue',mode:'screen',result:'spectral-rim'}));
  filter.append(node('feComposite',{in:'spectral-rim',in2:'neutral-lens',operator:'arithmetic',k1:0,k2:'.12',k3:'.88',k4:0}));
  defs.append(filter);
  svg.append(defs);
  document.body.prepend(svg);
}

function bindGlassSwitch(group, selected) {
  const choices = [...group.querySelectorAll('button')];
  if (choices.length !== 2) return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const threshold = 6; // pointer movement threshold, physical CSS pixels
  let pointer = null;
  let ignoreClickUntil = 0;
  const index = () => Math.max(0, choices.findIndex(selected));
  const position = value => group.style.setProperty('--lens-position', String(value));
  const sync = () => {
    group.dataset.lensIndex = String(index());
    if (!pointer?.dragging) position(index());
  };
  group.classList.add('glass-switch');
  sync();
  const observer = new MutationObserver(sync);
  choices.forEach(choice => observer.observe(choice, {attributes:true,attributeFilter:['aria-pressed','aria-current']}));
  group.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.target.closest('button') || pointer) return;
    const centers = choices.map(choice => {
      const bounds = choice.getBoundingClientRect();
      return bounds.left + bounds.width / 2;
    });
    pointer = { id:event.pointerId, x:event.clientX, y:event.clientY, centers, dragging:false };
    group.dataset.lensActive = 'true';
  });
  group.addEventListener('pointermove', event => {
    if (!pointer || event.pointerId !== pointer.id) return;
    if (!pointer.dragging && Math.abs(event.clientX - pointer.x) < threshold) return;
    if (!pointer.dragging && Math.abs(event.clientY - pointer.y) > Math.abs(event.clientX - pointer.x)) return;
    if (!pointer.dragging) {
      pointer.dragging = true;
      group.setPointerCapture(event.pointerId);
      group.dataset.lensDragging = 'true';
    }
    const [first,last] = pointer.centers;
    if (first === last) return;
    const fraction = Math.max(0, Math.min(1, (event.clientX - first) / (last - first)));
    pointer.fraction = fraction;
    if (!reduce.matches) position(fraction);
  });
  const finish = (event, cancelled = false) => {
    if (!pointer || event.pointerId !== pointer.id) return;
    const state = pointer;
    pointer = null;
    delete group.dataset.lensActive;
    delete group.dataset.lensDragging;
    if (group.hasPointerCapture(event.pointerId)) group.releasePointerCapture(event.pointerId);
    if (state.dragging && !cancelled && Number.isFinite(state.fraction)) {
      ignoreClickUntil = performance.now() + 300;
      choices[Math.round(state.fraction)].click();
    }
    sync();
  };
  group.addEventListener('pointerup', event => finish(event));
  group.addEventListener('pointercancel', event => finish(event, true));
  group.addEventListener('lostpointercapture', event => finish(event, true));
  group.addEventListener('pointerleave', event => {
    if (pointer && !pointer.dragging) finish(event,true);
  });
  group.addEventListener('click', event => {
    if (event.isTrusted && performance.now() < ignoreClickUntil) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
  }, true);
  group.addEventListener('keydown', event => {
    if (!choices.includes(event.target) || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    const direction = getComputedStyle(group).direction === 'rtl' ? -1 : 1;
    const next = Math.max(0, Math.min(1, choices.indexOf(event.target) + (event.key === 'ArrowRight' ? 1 : -1) * direction));
    choices[next].focus();
    choices[next].click();
  });
}
function initializeGlassSwitches() {
  createLensOptics();
  bindGlassSwitch(document.querySelector('.seg'), choice => choice.getAttribute('aria-pressed') === 'true');
  bindGlassSwitch(document.querySelector('.tab-bar'), choice => choice.getAttribute('aria-current') === 'page');
}
