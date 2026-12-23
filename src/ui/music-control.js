// A view of the existing engine state, not a second playback controller.
const pendingStates = new Set(['WAITING_FOR_SCENE', 'LOADING', 'DECODING', 'READY']);

export function describeMusicControl(state) {
  if (state.status === 'PLAYING' && state.activeSource && state.contextState === 'running') {
    return { kind: 'playing', label: 'Pause music', busy: false, action: 'pause' };
  }
  if (state.status === 'ACTIVATION_REQUIRED' && state.error) {
    return { kind: 'error', label: 'Try music again', busy: false, action: 'play',
      notice: 'Music could not start. Try again.' };
  }
  if (state.status === 'ERROR') {
    return { kind: 'error', label: 'Try music again', busy: false, action: 'play',
      notice: 'Music could not load. Try again.' };
  }
  if (state.status === 'INTERRUPTED') {
    return { kind: 'interrupted', label: 'Resume music', busy: false, action: 'play',
      notice: 'Music was interrupted. Tap to resume.' };
  }
  if (state.wantsPlayback && (pendingStates.has(state.status) || state.status === 'ACTIVATION_REQUIRED')) {
    const preparing = state.status === 'WAITING_FOR_SCENE' || state.status === 'ACTIVATION_REQUIRED';
    return { kind: 'loading', label: preparing ? 'Preparing music… Cancel' : 'Loading music… Cancel',
      busy: true, action: 'pause' };
  }
  if (state.status === 'PAUSED' && state.decoded) {
    return { kind: 'paused', label: 'Resume music', busy: false, action: 'play' };
  }
  if (state.status === 'DISPOSED') {
    return { kind: 'unavailable', label: 'Music unavailable', busy: false, action: null };
  }
  return { kind: 'off', label: 'Enable music', busy: false, action: 'play' };
}

export function createMusicControl(experience, audio) {
  const button = experience.querySelector('[data-music]');
  const tooltip = button.querySelector('.control-tooltip');
  const notice = experience.querySelector('.music-status');
  let allowed = true;
  let state = audio.getState();
  let view;
  let lastNotice = '';
  let noticeTimer;

  function clearNotice() {
    clearTimeout(noticeTimer);
    notice.textContent = '';
    lastNotice = '';
  }

  function render() {
    view = allowed ? describeMusicControl(state)
      : { kind: 'unavailable', label: 'Music unavailable', busy: false, action: null };
    button.dataset.musicState = view.kind;
    button.setAttribute('aria-label', view.label);
    button.setAttribute('aria-busy', String(view.busy));
    if (view.action) button.removeAttribute('aria-disabled');
    else button.setAttribute('aria-disabled', 'true');
    tooltip.textContent = view.label;
    if (view.notice && view.notice !== lastNotice) {
      clearNotice();
      lastNotice = view.notice;
      notice.textContent = view.notice;
      noticeTimer = setTimeout(() => { notice.textContent = ''; }, 6500);
    } else if (!view.notice) clearNotice();
  }

  const unsubscribe = audio.subscribe(next => {
    state = next;
    render();
  });

  function click() {
    if (!view.action) return;
    clearNotice();
    if (view.action === 'pause') {
      audio.pause();
    } else {
      // Invoke play in the original click stack: the engine resumes AudioContext
      // before any network wait. The engine owns all async work and cancellation.
      void audio.play().catch(() => {
        // A defensive UI fallback for an unexpected rejected engine call.
        audio.pause();
        lastNotice = 'Music could not start. Try again.';
        notice.textContent = lastNotice;
        noticeTimer = setTimeout(() => { notice.textContent = ''; }, 6500);
      });
    }
  }
  button.addEventListener('click', click);

  return {
    allow(enabled) {
      allowed = Boolean(enabled);
      render();
    },
    dispose() {
      unsubscribe();
      clearNotice();
      button.removeEventListener('click', click);
    },
  };
}
