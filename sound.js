(() => {
  'use strict';

  const preference = 'refraction.score.enabled';
  const button = document.querySelector('[data-sound-toggle]');
  const player = document.createElement('audio');
  player.id = 'folio-score';
  player.preload = 'none';
  document.body.append(player);
  const format = player.canPlayType('audio/ogg; codecs="opus"') ? 'ogg' : 'm4a';
  let enabled = false;
  try { enabled = localStorage.getItem(preference) === '1'; } catch {}
  let opening = false, request = 0, syncFrame = 0, pageActive = true;

  function indicate() {
    button.setAttribute('aria-pressed', String(enabled));
    button.title = enabled ? '关闭配乐' : '开启配乐';
    window.dispatchEvent(new Event('ref:sound-change'));
  }
  function syncOpening() {
    syncFrame = 0;
    if (!enabled || !opening || document.hidden || !pageActive) return;
    // Use the displayed film as the clock, including its Canvas fallback.
    const time = window.RefIntro?.time || 0;
    const mediaReady = player.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA;
    if (mediaReady && time > 0 && Math.abs(player.currentTime-time) > .085) {
      player.currentTime = time;
    }
    player.muted = time === 0 || !mediaReady;
    syncFrame = requestAnimationFrame(syncOpening);
  }
  function apply() {
    const attempt = ++request;
    cancelAnimationFrame(syncFrame);
    if (!enabled || document.hidden || !pageActive) {
      player.pause();
      return;
    }
    const track = opening ? 'opening' : 'gallery';
    if (player.dataset.track !== track) {
      player.pause();
      player.dataset.track = track;
      player.loop = !opening;
      player.src = 'assets/score-' + track + '.' + format;
    }
    player.muted = opening;
    if (opening) {
      player.currentTime = window.RefIntro?.time || 0;
      syncOpening();
    }
    player.play().catch(() => {
      if (attempt !== request) return;
      // A fresh browser session can require a click before a saved preference is audible.
      enabled = false;
      cancelAnimationFrame(syncFrame);
      indicate();
    });
  }
  function toggle() {
    enabled = !enabled;
    try { localStorage.setItem(preference, enabled ? '1' : '0'); } catch {}
    indicate();
    apply();
  }

  button.addEventListener('click', toggle);
  window.addEventListener('ref:intro-start', () => { opening = true; apply(); });
  window.addEventListener('ref:intro-end', () => { opening = false; apply(); });
  document.addEventListener('visibilitychange', apply);
  window.addEventListener('pagehide', () => { pageActive = false; apply(); });
  window.addEventListener('pageshow', event => {
    pageActive = true;
    if (event.persisted || !opening) apply();
  });
  window.FolioSound = Object.freeze({toggle, get enabled() { return enabled; }});
  indicate();
})();
