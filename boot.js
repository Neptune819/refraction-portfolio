(() => {
  'use strict';
  if (!['', '#home', '#/'].includes(location.hash)) return;

  const page = document.documentElement;
  page.classList.add('folio-boot');
  const loaded = new WeakSet();
  const fractions = { fonts:0, scene:0, film:0, artwork:0 };
  const covered = [];
  let showing = true, skipped = false, failed = false, skipResolve;
  const skipRequest = new Promise(resolve => { skipResolve = resolve; });
  function draw() {
    const loader = document.getElementById('site-loader');
    if (!loader || !showing) return;
    const files = Array.from(document.querySelectorAll('[data-startup]'));
    const scripts = files.length ? files.filter(file => loaded.has(file)).length / files.length : 0;
    // Each part reports completed work. Film buffering and artwork decoding advance independently.
    const value = Math.floor(35*scripts + 10*fractions.fonts + 15*fractions.scene + 20*fractions.film + 20*fractions.artwork);
    const bar = loader.querySelector('[role=progressbar]');
    bar.setAttribute('aria-valuenow', String(value));
    loader.style.setProperty('--loaded', value/100);
    loader.querySelector('output').textContent = value+'%';
    if (failed) {
      loader.querySelector('.load-line>span').textContent = '页面未能载入';
      document.getElementById('load-skip').textContent = '重新加载 ↗';
    }
  }
  function update(part, value) {
    fractions[part] = Math.min(1, Math.max(fractions[part], value));
    draw();
  }
  function settle(event) {
    const file = event.target;
    if (!file.matches?.('[data-startup]')) return;
    loaded.add(file);
    if (event.type === 'error' && file.src && /\/(poster|router|pages)\.js/.test(file.src)) failed = true;
    draw();
  }
  document.addEventListener('load', settle, true);
  document.addEventListener('error', settle, true);
  document.addEventListener('DOMContentLoaded', () => {
    if (!showing) return;
    for (const el of document.querySelectorAll('.site-head,main,.site-foot,.skip-main')) {
      if (!el.inert) { el.inert = true; covered.push(el); }
    }
    draw();
  }, {once:true});
  function skip(event) {
    if (!showing || (event.type === 'click' ? !event.target.closest?.('#load-skip') : event.key !== 'Escape')) return;
    if (failed) { location.reload(); return; }
    skipped = true;
    window.RefIntro?.dismissAuto();
    document.querySelector('#site-loader .load-line>span').textContent = '正在进入展场';
    skipResolve();
  }
  document.addEventListener('click', skip);
  document.addEventListener('keydown', skip);
  function close() {
    showing = false;
    page.classList.remove('folio-boot');
    for (const el of covered) el.inert = false;
    if (document.activeElement?.id === 'load-skip') document.getElementById('main')?.focus({preventScroll:true});
    document.removeEventListener('load', settle, true);
    document.removeEventListener('error', settle, true);
    document.removeEventListener('click', skip);
    document.removeEventListener('keydown', skip);
  }
  async function finish(playFilm) {
    if (!showing) return false;
    if (!playFilm) { update('film',1); update('artwork',1); }
    const stage = document.querySelector('.folio-stage');
    // Layout the actual sculpture fallback and its heading before measuring font completion.
    stage?.getBoundingClientRect();
    const scene = new Promise(resolve => requestAnimationFrame(() => {
      update('scene',1); resolve();
    }));
    const fonts = document.fonts.ready.then(() => update('fonts',1));
    const film = playFilm && !skipped ? window.RefIntro.prepare(update) : Promise.resolve();
    let timer;
    // Slow or failed media must leave a working gallery; never fabricate a completed percentage.
    const deadline = new Promise(resolve => { timer = setTimeout(() => { skipped = true; resolve(); }, 15000); });
    await Promise.race([Promise.all([scene, fonts, film]), skipRequest, deadline]);
    clearTimeout(timer);
    if (failed) return false;
    close();
    return playFilm && !skipped;
  }
  window.FolioBoot = {finish, close};
})();
