(() => {
  'use strict';

  const mounted = new WeakMap();
  const pad = n => String(n).padStart(2, '0');
  const normalize = text => text.normalize('NFKC').toLocaleLowerCase().trim();

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  function createEntry(work, i) {
    const anchor = element('a', 'wi-card');
    anchor.href = work.href;
    anchor.dataset.work = work.slug;
    anchor.dataset.fromIndex = 'true';

    const print = element('div', 'wi-print');
    const cover = new Image();
    cover.alt = '';
    cover.loading = 'lazy';
    cover.decoding = 'async';
    cover.src = work.cover;
    const number = element('span', 'wi-number', pad(i + 1));
    number.setAttribute('aria-hidden', 'true');
    print.append(cover, number);

    const heading = element('div', 'wi-card-heading');
    const title = element('strong', '', work.title);
    const arrow = element('span', 'wi-arrow', '↗');
    arrow.setAttribute('aria-hidden', 'true');
    heading.append(title, arrow);
    const caption = element('div', 'wi-caption');
    if (work.name && work.name !== work.title) caption.append(element('span', '', work.name));
    if (work.category) caption.append(element('span', '', work.category));
    anchor.append(print, heading, caption);
    return {anchor, slug:work.slug, category:work.category,
      terms:normalize([work.title, work.name, work.category].filter(Boolean).join(' '))};
  }

  function mount(stage, works) {
    mounted.get(stage)?.dispose();
    const trigger = element('button', 'wi-launch');
    trigger.type = 'button';
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.innerHTML = '<i class="wi-mark" aria-hidden="true"></i><span>作品目录</span>';
    trigger.append(element('small', '', pad(works.length)));
    stage.append(trigger);

    const dialog = element('dialog', 'work-index');
    dialog.setAttribute('aria-label', '作品目录');
    dialog.innerHTML = `<div class="wi-inner">
      <header class="wi-head"><div class="wi-title"><h2>作品目录</h2><span lang="en" aria-hidden="true">Index.</span></div>
      <button type="button" class="wi-close" aria-label="关闭作品目录"><i aria-hidden="true"></i></button></header>
      <div class="wi-tools"><label class="wi-search"><i aria-hidden="true"></i>
        <input type="search" aria-label="搜索作品" placeholder="搜索作品名称或类别" autocomplete="off"></label>
        <label class="wi-filter"><select aria-label="筛选作品类别"></select></label>
        <span class="wi-total" role="status" aria-atomic="true"></span>
      </div>
      <div class="wi-scroll"><div class="wi-grid"></div>
        <div class="wi-empty" hidden><p>没有找到匹配的作品</p><button type="button">重置筛选</button></div>
      </div>
    </div>`;
    document.body.append(dialog);
    const find = selector => dialog.querySelector(selector);
    const close = find('.wi-close'), search = find('input'), filter = find('select');
    const grid = find('.wi-grid'), scroll = find('.wi-scroll'), empty = find('.wi-empty');
    const result = find('.wi-total');
    filter.add(new Option('全部类别', ''));
    for (const category of new Set(works.map(work => work.category).filter(Boolean))) {
      filter.add(new Option(category, category));
    }

    let entries, lastSlug = '';
    function apply(resetScroll = true) {
      if (!entries) {
        entries = works.map(createEntry);
        grid.append(...entries.map(item => item.anchor));
      }
      const words = normalize(search.value).split(/\s+/).filter(Boolean);
      let count = 0;
      for (const item of entries) {
        const show = (!filter.value || item.category === filter.value) && words.every(word => item.terms.includes(word));
        item.anchor.hidden = !show;
        if (show) count++;
      }
      result.textContent = count + ' 件作品';
      empty.hidden = count > 0;
      if (resetScroll) scroll.scrollTop = 0;
    }

    function show(state) {
      lastSlug = state?.focusSlug || '';
      if (state) {
        search.value = state.query || '';
        filter.value = state.category || '';
      }
      const previousScroll = state ? state.scrollTop || 0 : scroll.scrollTop;
      apply(false);
      if (!dialog.open) dialog.showModal();
      trigger.setAttribute('aria-expanded', 'true');
      document.documentElement.classList.add('work-index-open');
      if (lastSlug) {
        const item = entries.find(entry => entry.slug === lastSlug && !entry.anchor.hidden);
        (item?.anchor || close).focus({preventScroll:true});
      } else {
        (matchMedia('(pointer:fine)').matches ? search : close).focus({preventScroll:true});
      }
      scroll.scrollTop = previousScroll;
      return true;
    }

    function unlock() {
      document.documentElement.classList.remove('work-index-open');
      trigger.setAttribute('aria-expanded', 'false');
    }
    trigger.addEventListener('click', () => show());
    close.addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => {
      if (dialog.open) return;
      unlock();
      if (stage.isConnected) trigger.focus({preventScroll:true});
    });
    search.addEventListener('input', () => apply());
    filter.addEventListener('change', () => apply());
    empty.querySelector('button').addEventListener('click', () => {
      search.value = ''; filter.value = ''; apply(); search.focus({preventScroll:true});
    });
    dialog.addEventListener('keydown', event => event.stopPropagation());
    dialog.addEventListener('click', event => {
      const anchor = event.target.closest('.wi-card');
      if (anchor) lastSlug = anchor.dataset.work;
      else if (event.target === dialog) dialog.close();
    });

    function snapshot() {
      if (!dialog.open) return null;
      return {query:search.value, category:filter.value, scrollTop:scroll.scrollTop,
        focusSlug:document.activeElement?.closest('.wi-card')?.dataset.work || lastSlug};
    }
    function dispose() {
      if (dialog.open) { unlock(); dialog.close(); }
      dialog.remove(); trigger.remove(); mounted.delete(stage);
    }
    mounted.set(stage, {show,snapshot,dispose});
    return dispose;
  }

  window.FolioIndex = {
    mount,
    snapshot:stage => mounted.get(stage)?.snapshot() || null,
    restore:(stage,state) => !!(state && mounted.get(stage)?.show(state))
  };
})();
