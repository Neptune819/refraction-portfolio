(() => {
  'use strict';
  const allowed = matchMedia('(hover:hover) and (pointer:fine) and (prefers-reduced-motion:no-preference)');
  const selector = 'img[data-print-lens],.rv-cover img,.rv-matimg img,.rv-note-image img,.rf-record-image img,.rv-index-preview img';
  const ring = document.createElement('div');
  ring.className = 'print-loupe';
  ring.setAttribute('aria-hidden', 'true');
  const sample = new Image();
  sample.alt = '';
  const reticle = document.createElement('i');
  const scaleLabel = document.createElement('b');
  ring.append(sample, reticle, scaleLabel);
  document.body.append(ring);

  let plate, source, frame = 0, lastDraw = 0;
  let x = 0, y = 0, px = 0, py = 0, size = 0, width = 0, height = 0, left = 0, top = 0;

  function hide() {
    cancelAnimationFrame(frame);
    frame = 0;
    plate = null;
    ring.classList.remove('visible');
  }
  function positionOffset(token, free) {
    if (token.endsWith('%')) return free * parseFloat(token) / 100;
    if (token.endsWith('px')) return parseFloat(token);
    return free * ({left:0, right:1, top:0, bottom:1, center:.5}[token] ?? .5);
  }
  function attach(image, event) {
    plate = image;
    source = image.currentSrc || image.src;
    sample.src = source;
    const rect = image.getBoundingClientRect();
    const css = getComputedStyle(image);
    const [ox, oy = '50%'] = css.objectPosition.split(/\s+/);
    const sx = rect.width / image.naturalWidth, sy = rect.height / image.naturalHeight;
    const fit = css.objectFit;
    const factor = fit === 'contain' ? Math.min(sx, sy) : fit === 'none' ? 1 :
      fit === 'scale-down' ? Math.min(1, sx, sy) : Math.max(sx, sy);
    width = fit === 'fill' ? rect.width : image.naturalWidth * factor;
    height = fit === 'fill' ? rect.height : image.naturalHeight * factor;
    left = rect.left + positionOffset(ox, rect.width - width);
    top = rect.top + positionOffset(oy, rect.height - height);
    px = event.clientX;
    py = event.clientY;
    size = Math.min(184, Math.max(124, innerWidth * .124), Math.max(80, rect.width * .78));
    ring.style.width = ring.style.height = size + 'px';
    lastDraw = 0;
    ring.classList.add('visible');
  }
  function draw(now) {
    frame = 0;
    if (!plate?.isConnected) { hide(); return; }
    const dt = Math.min(50, now - lastDraw);
    lastDraw = now;
    const ease = 1 - Math.exp(-dt / 27);
    px += (x-px)*ease;
    py += (y-py)*ease;
    const distance = Math.hypot(x-px, y-py);
    const zoom = 2.25 + Math.min(distance / 135, .35);
    const rx = Math.max(3, Math.min(innerWidth-size-3, px-size/2));
    const ry = Math.max(3, Math.min(innerHeight-size-3, py-size/2));
    sample.style.width = width * zoom + 'px';
    sample.style.height = height * zoom + 'px';
    sample.style.transform = 'translate3d('+(px-rx-(px-left)*zoom)+'px,'+(py-ry-(py-top)*zoom)+'px,0)';
    ring.style.transform = 'translate3d('+rx+'px,'+ry+'px,0)';
    scaleLabel.textContent = '×' + zoom.toFixed(1);
    if (distance > .15) frame = requestAnimationFrame(draw);
  }
  function within(image, event) {
    if (!image?.naturalWidth) return false;
    const r = image.getBoundingClientRect();
    return event.clientX >= r.left && event.clientX < r.right && event.clientY >= r.top && event.clientY < r.bottom;
  }
  document.addEventListener('pointermove', event => {
    if (!allowed.matches || event.pointerType === 'touch' || event.buttons || event.target.closest?.('button,input,.site-head')) {
      if (plate) hide();
      return;
    }
    const image = event.target.closest?.(selector) || event.target.closest?.('figure')?.querySelector(selector);
    if (!within(image, event)) { if (plate) hide(); return; }
    if (plate !== image || source !== (image.currentSrc || image.src)) attach(image, event);
    x = event.clientX;
    y = event.clientY;
    if (!frame) frame = requestAnimationFrame(draw);
  }, {passive:true});
  document.addEventListener('pointerout', event => { if (!event.relatedTarget && plate) hide(); });
  for (const name of ['pointerdown','keydown','scroll','resize','blur','popstate','hashchange']) {
    window.addEventListener(name, hide, {passive:true});
  }
  allowed.addEventListener('change', hide);
})();
