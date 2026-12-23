export function createControls(experience, onReplay, onResize) {
  const doc = experience.ownerDocument;
  const group = experience.querySelector('.experience-controls');
  const replay = group.querySelector('[data-replay]');
  const fullscreen = group.querySelector('[data-fullscreen]');
  const tooltip = fullscreen.querySelector('.control-tooltip');
  const status = experience.querySelector('.controls-status');
  let active = false;
  let pending = false;

  function synchronizeFullscreen() {
    const next = doc.fullscreenElement === experience;
    if (active && !next && (doc.activeElement === doc.body || doc.activeElement === experience)) {
      fullscreen.focus({ preventScroll: true });
    }
    active = next;
    fullscreen.hidden = !active && (doc.fullscreenEnabled !== true
      || typeof experience.requestFullscreen !== 'function' || typeof doc.exitFullscreen !== 'function');
    fullscreen.toggleAttribute('data-active', active);
    fullscreen.setAttribute('aria-label', active ? 'Exit fullscreen' : 'Enter fullscreen');
    tooltip.textContent = active ? 'Exit fullscreen' : 'Fullscreen';
  }

  function reportFullscreenError() {
    synchronizeFullscreen();
    if (!status.textContent) status.textContent = 'Fullscreen could not be changed here.';
  }

  replay.addEventListener('click', () => {
    if (replay.getAttribute('aria-disabled') === 'true') return;
    status.textContent = '';
    onReplay();
  });
  fullscreen.addEventListener('click', async () => {
    if (pending || fullscreen.hidden) return;
    pending = true;
    fullscreen.setAttribute('aria-disabled', 'true');
    status.textContent = '';
    try {
      if (doc.fullscreenElement === experience) await doc.exitFullscreen();
      else await experience.requestFullscreen();
    } catch {
      reportFullscreenError();
    } finally {
      pending = false;
      fullscreen.removeAttribute('aria-disabled');
      synchronizeFullscreen();
    }
  });
  doc.addEventListener('fullscreenchange', () => {
    status.textContent = '';
    synchronizeFullscreen();
    onResize();
  });
  experience.addEventListener('fullscreenerror', reportFullscreenError);

  group.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.repeat || event.ctrlKey || event.altKey || event.metaKey
      || event.shiftKey || (event.target !== replay && event.target !== fullscreen)) return;
    const key = event.key.toLowerCase();
    if (key === 'r' || (key === 'f' && !fullscreen.hidden)) {
      event.preventDefault();
      (key === 'r' ? replay : fullscreen).click();
    }
  });

  synchronizeFullscreen();
  group.hidden = false;
  return {
    allowReplay(enabled) {
      const disabled = String(!enabled);
      if (replay.getAttribute('aria-disabled') !== disabled) replay.setAttribute('aria-disabled', disabled);
    },
  };
}
