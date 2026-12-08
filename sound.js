(() => {
  'use strict';
  const preference = 'refraction.score.enabled';
  const track = 'Half a coconut · The Muun Lofi';
  const button = document.querySelector('[data-sound-toggle]');
  const player = document.createElement('audio');
  player.id = 'folio-score';
  player.dataset.track = 'half-a-coconut';
  player.preload = 'none';
  player.loop = true;
  player.volume = 0.55;
  player.src = 'assets/half-a-coconut.m4a';
  document.body.append(player);

  // Only an explicit mute changes the saved preference. A browser autoplay
  // refusal can be cleared by the next normal interaction with the gallery.
  let wanted = true;
  try { wanted = localStorage.getItem(preference) !== '0'; } catch {}
  let state = 'paused', version = 0, suspended = false;
  function show(next) {
    state = next;
    const audible = state === 'playing';
    const label = state === 'blocked' ? '开启配乐' :
      state === 'error' ? '配乐未能加载，点击重试' :
      wanted ? '关闭配乐' : '开启配乐';
    button.dataset.soundState = state;
    button.setAttribute('aria-pressed', String(audible));
    button.setAttribute('aria-label', label + ' · ' + track);
    button.title = label + ' · ' + track;
    window.dispatchEvent(new Event('ref:sound-change'));
  }
  function play() {
    if (!wanted || suspended) return;
    const attempt = ++version;
    if (player.error) player.load();
    show('starting');
    player.play().catch(error => {
      if (version !== attempt || suspended) return;
      show(error.name === 'NotAllowedError' ? 'blocked' : 'error');
    });
  }
  function pause() {
    version++;
    player.pause();
    show('paused');
  }
  function toggle() {
    wanted = !wanted || state === 'blocked' || state === 'error';
    try { localStorage.setItem(preference, wanted ? '1' : '0'); } catch {}
    if (wanted) play(); else pause();
  }
  function unlock(event) {
    if (!event.isTrusted || !wanted || suspended || state !== 'blocked') return;
    if (event.target.closest?.('[data-sound-toggle],#ref-intro-music')) return;
    if (event.type === 'keydown' && (event.repeat || event.metaKey || event.ctrlKey || event.altKey)) return;
    play();
  }
  player.addEventListener('playing', () => { if (wanted && !suspended) show('playing'); });
  player.addEventListener('error', () => { if (wanted && !suspended) show('error'); });
  button.addEventListener('click', toggle);
  for (const type of ['pointerdown','pointerup','keydown','click']) {
    document.addEventListener(type, unlock, {capture:true, passive:true});
  }
  window.addEventListener('pagehide', () => { suspended = true; pause(); });
  window.addEventListener('pageshow', event => {
    if (!event.persisted) return;
    suspended = false;
    if (wanted) play();
  });
  window.FolioSound = Object.freeze({toggle, get enabled() { return state === 'playing'; }});
  if (wanted) play(); else show('paused');
})();

