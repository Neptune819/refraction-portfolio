(() => {
  'use strict';
  const main = document.querySelector('#main');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const pieces=[...window.PortfolioParts.catalogue,...window.RefPages.catalogue];
  const isPortfolio=slug=>window.PortfolioParts.catalogue.some(work=>work.slug===slug);
  const titles = {home:'Selected Works', notes:'创作手记', about:'关于', contact:'联系我',
    ...Object.fromEntries(pieces.map(work=>['work/'+work.slug,[work.title,work.name].filter(Boolean).join(' · ')]))};
  const normalize = hash => Object.hasOwn(titles, hash) ? hash : 'home';
  const route = () => normalize(location.hash.slice(1));
  let current, dispose, overlay, stopSplice, scrollFrame = 0, spliceScript;

  history.scrollRestoration = 'manual';

  function remember(focusSlug) {
    if (route() !== current) return;
    const record = {...history.state, r:current, y:window.scrollY};
    if (current==='home') {
      const scene=main.querySelector('.folio-stage');
      const menu=window.FolioIndex.snapshot(scene);
      if(menu) record.indexState=menu;
      else delete record.indexState;
    }
    if (focusSlug) record.focusSlug = focusSlug;
    history.replaceState(record, '');
  }
  window.addEventListener('scroll', () => {
    if (scrollFrame) return;
    const entry = current;
    scrollFrame = requestAnimationFrame(() => {
      scrollFrame = 0;
      if (entry === current) remember();
    });
  }, {passive:true});

  function show(r, state = {}) {
    dispose?.();
    current = r;
    document.body.dataset.route = r;
    document.title = titles[r] + ' — Liu Minghao';
    main.replaceChildren();
    if (r === 'home') {
      const stopGallery = window.RefPoster.mount(main);
      const stopEmulsion = window.FolioEmulsion.mount(main.querySelector('.folio-stage'));
      dispose = () => { stopEmulsion(); stopGallery(); };
    } else {
      dispose = r.startsWith('work/') && isPortfolio(r.slice(5)) ? window.PortfolioParts.render(main,r.slice(5)) : window.RefPages.render(main,r);
      if(state?.fromIndex && r.startsWith('work/')){
        const back=main.querySelector('[data-gallery-return]');
        if(back)back.textContent='←　返回作品目录';
      }
    }
    const group = r==='work/articles' ? r : r.startsWith('work/') ? 'home' : r;
    document.querySelectorAll('.site-nav a').forEach(a => {
      if (a.hash === '#' + group) a.setAttribute('aria-current', group === r ? 'page' : 'location');
      else a.removeAttribute('aria-current');
    });
    if (r === 'home' && state?.station && !Number.isFinite(state.y)) {
      window.RefPoster.scrollToWork(state.station, {behavior:'instant'});
    } else {
      window.scrollTo({top:state?.r === r ? Number(state.y) || 0 : 0, behavior:'instant'});
    }
    main.focus({preventScroll:true});
    if (r === 'home' && state?.indexState) {
      window.FolioIndex.restore(main.querySelector('.folio-stage'),state.indexState);
    } else if (r === 'home' && state?.focusSlug) {
      requestAnimationFrame(() => {
        if (current !== r) return;
        const scene=main.querySelector('.folio-stage');
        if(window.WorkShelf.focusWork(scene,state.focusSlug))return;
        const target=scene.dataset.slug===state.focusSlug?scene.querySelector('.folio-open'):
          Array.from(scene.querySelectorAll('.folio-neighbour:not([hidden])')).find(link=>link.dataset.work===state.focusSlug);
        (target||scene.querySelector('.folio-open'))?.focus({preventScroll:true});
      });
    }
  }

  // The optical pass only needs a GPU after the reader approaches a work.
  function warmSplice() {
    if (reduced.matches || !navigator.gpu || location.protocol === 'file:') return;
    if (window.FolioSplice) { window.FolioSplice.warm(); return; }
    if (spliceScript) return;
    spliceScript = document.createElement('script');
    spliceScript.src = 'splice.js?v=folio';
    spliceScript.onload = () => window.FolioSplice?.warm();
    document.head.append(spliceScript);
  }
  function prepareOnIntent(event) {
    if (event.target.closest?.('a[data-work]')) warmSplice();
  }
  main.addEventListener('pointerover', prepareOnIntent, {passive:true});
  main.addEventListener('focusin', prepareOnIntent);
  function discardOverlay() {
    if (!overlay) return;
    const old = overlay;
    overlay = null;
    stopSplice?.();
    stopSplice = undefined;
    old.getAnimations({subtree:true}).forEach(animation => animation.cancel());
    old.remove();
  }
  function projectOverlay(slug) {
    const piece = document.createElement('div');
    piece.className = 'route-image folio-route-image';
    piece.setAttribute('aria-hidden', 'true');
    const img = new Image();
    img.alt = '';
    img.src = pieces.find(work=>work.slug===slug).cover;
    const canvas = document.createElement('canvas');
    piece.append(img, canvas);
    document.body.append(piece);
    overlay = piece;
    if (window.FolioSplice) stopSplice = window.FolioSplice.attach(canvas, img);
    return piece;
  }
  const full = 'polygon(0% 0%,100% 0%,100% 100%,0% 100%)';
  function originPolygon(anchor) {
    const workQuad=anchor?.dataset.sceneWork && window.WorkShelf.quad(main.querySelector('.folio-stage'),anchor.dataset.sceneWork);
    if(workQuad)return 'polygon('+workQuad.map(([x,y])=>x+'% '+y+'%').join(',')+')';
    if (anchor?.matches('.folio-neighbour')) return anchor.style.clipPath;
    const quad = current === 'home' && window.RefPoster.activeQuad?.();
    if (Array.isArray(quad) && quad.length === 4 && quad.every(p => p.length === 2 && p.every(Number.isFinite))) {
      return 'polygon(' + quad.map(p => p[0] + '% ' + p[1] + '%').join(',') + ')';
    }
    return 'polygon(96% 0%,100% 0%,82% 100%,78% 100%)';
  }
  async function enterWork(r, state, anchor) {
    const origin = originPolygon(anchor);
    const piece = projectOverlay(r.slice(5));
    try {
      await piece.animate([
        {clipPath:origin,opacity:.01}, {clipPath:origin,opacity:1,offset:.17},
        {clipPath:full,opacity:1}
      ], {duration:370,easing:'cubic-bezier(.34,.02,.2,1)',fill:'forwards'}).finished;
      if (overlay !== piece || route() !== r) return;
      show(r, state);
      // The projection becomes the detail cover; left-to-right slits uncover its type.
      await piece.animate([
        {clipPath:full,opacity:1},
        {clipPath:'polygon(19% 0%,100% 0%,100% 100%,0% 100%)',opacity:.86,offset:.36},
        {clipPath:'polygon(100% 0%,100% 0%,100% 100%,100% 100%)',opacity:0}
      ], {duration:300,easing:'cubic-bezier(.5,.01,.16,1)',fill:'forwards'}).finished;
    } catch (error) {
      if (error.name !== 'AbortError') throw error;
    } finally {
      if (overlay === piece) discardOverlay();
    }
  }

  async function turnSheet(r, state) {
    const sheet = document.createElement('div');
    sheet.className = 'route-turn';
    sheet.setAttribute('aria-hidden', 'true');
    const station = current.startsWith('work/') ? current.slice(5) : main.querySelector('.folio-stage')?.dataset.slug;
    const slug = ['lunaria','phase','strata'].includes(station) ? station : (r === 'about' ? 'phase' : 'lunaria');
    sheet.style.setProperty('--imprint', 'url("assets/etch-' + slug + '.webp")');
    for (let i = 0; i < 3; i++) sheet.append(document.createElement('i'));
    const leaves = [...sheet.children];
    document.body.append(sheet);
    overlay = sheet;
    const move = (leaf, i, entering) => leaf.animate(entering ?
      [{transform:'translateY(104%)'}, {transform:'translateY(0)'}] :
      [{transform:'translateY(0)'}, {transform:'translateY(-104%)'}],
      {duration:entering ? 155 : 181, delay:(entering ? i : 2-i)*19, fill:'both', easing:'cubic-bezier(.35,.02,.18,1)'}).finished;
    try {
      await Promise.all(leaves.map((leaf, i) => move(leaf, i, true)));
      if (overlay !== sheet || route() !== r) return;
      show(r, state);
      await Promise.all(leaves.map((leaf, i) => move(leaf, i, false)));
    } catch (error) {
      if (error.name !== 'AbortError') throw error;
    } finally {
      if (overlay === sheet) discardOverlay();
    }
  }

  function commit(r, state, anchor) {
    discardOverlay();
    window.RefIntro?.stop();
    if (anchor?.hasAttribute('data-from-index')) {
      show(r,state);
    } else if (!reduced.matches && anchor?.dataset.work && r.startsWith('work/')) {
      enterWork(r, state, anchor);
    } else if (!reduced.matches && anchor && !anchor.dataset.galleryReturn && ['home','notes','about','contact'].includes(r)) {
      turnSheet(r, state);
    } else {
      show(r, state);
    }
  }
  function go(r, anchor) {
    if (r === route()) {
      if (r === 'home') window.scrollTo({top:0,behavior:reduced.matches?'instant':'smooth'});
      return;
    }
    const fromStage = current === 'home' && !!anchor?.dataset.work;
    const returning = anchor?.dataset.galleryReturn;
    if (r === 'home' && returning && history.state?.fromStage) {
      history.back();
      return;
    }
    remember(anchor?.dataset.work);
    const state = returning ? {r,station:returning,focusSlug:returning} : {r,y:0};
    if (returning && !window.RefPoster.hasStation(returning)) {
      state.indexState={focusSlug:returning};
    }
    if (fromStage) {
      state.fromStage = true;
      if(anchor.hasAttribute('data-from-index')) state.fromIndex=true;
    }
    history.pushState(state, '', '#' + r);
    commit(r, state, anchor);
  }
  document.addEventListener('click', event => {
    const a = event.target.closest?.('a[href^="#"]');
    if (!a || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const hash = a.hash.slice(1);
    if (hash === 'main') { event.preventDefault(); main.focus({preventScroll:true}); return; }
    if (hash !== 'works' && !Object.hasOwn(titles, hash)) return;
    event.preventDefault();
    go(normalize(hash), a);
  });
  function followHistory() {
    if (route() !== current) commit(route(), history.state);
    else if (overlay) discardOverlay();
  }
  window.addEventListener('popstate', followHistory);
  window.addEventListener('hashchange', followHistory);
  document.querySelector('.replay').addEventListener('click', () => {
    if (current !== 'home') go('home');
    window.scrollTo({top:0,behavior:'instant'});
    window.RefIntro?.play({force:true});
  });
  async function start() {
    const first = route();
    const initial = history.state?.r === first ? history.state : {r:first,y:0};
    history.replaceState(initial, '');
    show(first, initial);
    const wantsFilm = first === 'home' && window.RefIntro?.canAutoPlay();
    const playFilm = window.FolioBoot ? await window.FolioBoot.finish(wantsFilm) : wantsFilm;
    if (playFilm && route() === 'home' && main.querySelector('.folio-stage')) window.RefIntro.play();
  }
  if (window.folioOfflineReady) window.folioOfflineReady.then(start);
  else start();
})();
