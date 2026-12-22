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
  // Sample inward from each edge, as a convex lens would. The center is
  // neutral and refraction increases smoothly toward the rounded rim.
  const vectorMap = '<svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 100 100"><defs><linearGradient id="x"><stop stop-color="#f00"/><stop offset="1" stop-color="#000"/></linearGradient><linearGradient id="y" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#0f0"/><stop offset="1" stop-color="#000"/></linearGradient><radialGradient id="edge"><stop stop-color="#777"/><stop offset=".70" stop-color="#aaa"/><stop offset=".93" stop-color="#eee"/><stop offset="1" stop-color="#fff"/></radialGradient><mask id="mask"><rect width="100" height="100" fill="url(#edge)"/></mask></defs><rect width="100" height="100" fill="#808080"/><g mask="url(#mask)"><rect width="100" height="100" fill="url(#x)"/><rect width="100" height="100" fill="url(#y)" style="mix-blend-mode:screen"/></g></svg>';
  filter.append(node('feImage', { href:'data:image/svg+xml,'+encodeURIComponent(vectorMap), x:0,y:0,width:1,height:1,preserveAspectRatio:'none',result:'lens-vector' }));
  // Continuous neutral displacement keeps the surface transparent without
  // separating the color channels into visible digital fringes.
  filter.append(node('feDisplacementMap', {in:'SourceGraphic',in2:'lens-vector',scale:'.028',xChannelSelector:'R',yChannelSelector:'G'}));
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
  const position = value => {
    group.style.setProperty('--lens-position', String(value));
    if (!pointer?.geometry) return;
    const {width,height,rects} = pointer.geometry;
    const [first,last] = pointer.centers;
    const cx = first+(last-first)*value;
    for (let index=0;index<choices.length;index++) {
      const choice=choices[index], rect=rects[index];
      choice.style.setProperty('--lens-mask-width',width+'px');
      choice.style.setProperty('--lens-mask-height',height+'px');
      choice.style.setProperty('--lens-mask-x',(cx-rect.left-width/2)+'px');
      choice.style.setProperty('--lens-mask-y',((rect.height-height)/2)+'px');
    }
  };
  const sync = () => {
    group.dataset.lensIndex = String(index());
    if (!pointer?.dragging) position(index());
  };
  group.classList.add('glass-switch');
  if (group.classList.contains('tab-bar')) {
    const material = document.createElement('div');
    material.className = 'glass-dock-material';
    material.setAttribute('aria-hidden','true');
    group.prepend(material);
  }
  // Decorative ink is clipped by the moving lens. The original buttons alone
  // receive input and accessibility focus. No bitmap or duplicate controls.
  const inkLayer = document.createElement('div');
  inkLayer.className = 'glass-ink-layer';
  inkLayer.setAttribute('aria-hidden','true');
  const inkField = document.createElement('div');
  inkField.className = 'glass-ink-field';
  inkLayer.append(inkField);
  const ink = choices.map(() => {
    const item = document.createElement('div');
    item.className = 'glass-ink-item';
    inkField.append(item);
    return item;
  });
  group.append(inkLayer);
  const syncInk = () => {
    const bounds = group.getBoundingClientRect();
    choices.forEach((choice,i) => {
      const item = ink[i], rect = choice.getBoundingClientRect(), style = getComputedStyle(choice);
      Object.assign(item.style, {
        left: (rect.left-bounds.left-group.clientLeft)+'px',
        top: (rect.top-bounds.top-group.clientTop)+'px',
        width: rect.width+'px', height: rect.height+'px',
        font: style.font, lineHeight: style.lineHeight, letterSpacing: style.letterSpacing,
        padding: style.padding, gap: style.gap,
        flexDirection: style.flexDirection, textAlign: style.textAlign
      });
      item.replaceChildren(...[...choice.childNodes].map(child=>child.cloneNode(true)));
    });
  };
  sync();
  syncInk();
  const observer = new MutationObserver(()=>{sync();syncInk();});
  choices.forEach(choice => observer.observe(choice, {attributes:true,attributeFilter:['aria-pressed','aria-current'],childList:true,characterData:true,subtree:true}));
  if (typeof ResizeObserver === 'function') {
    const resize = new ResizeObserver(syncInk);
    resize.observe(group);
    choices.forEach(choice => resize.observe(choice));
  } else window.addEventListener('resize',syncInk);
  group.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.target.closest('button') || pointer) return;
    const centers = choices.map(choice => {
      const bounds = choice.getBoundingClientRect();
      return bounds.left + bounds.width / 2;
    });
    const lens=getComputedStyle(group,'::before'), groupStyle=getComputedStyle(group);
    const geometry={
      width:parseFloat(lens.width)*Number(groupStyle.getPropertyValue('--lens-press-scale-x')),
      height:parseFloat(lens.height)*Number(groupStyle.getPropertyValue('--lens-press-scale-y')),
      rects:choices.map(choice=>choice.getBoundingClientRect())
    };
    pointer = { id:event.pointerId, x:event.clientX, y:event.clientY, centers, geometry, dragging:false };
    group.dataset.lensActive = 'true';
    syncInk();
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
