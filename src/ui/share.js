import { SHARE_URL, SHARE_ASSETS, defaultPoster, createShareAssetCache, canShareFile, copyShareLink } from './share-assets.js';

// This controller does not access the scene, timeline, renderer, or audio engine.
export function createShare(experience) {
  const doc = experience.ownerDocument;
  const win = doc.defaultView;
  const nav = win.navigator;
  const trigger = experience.querySelector('[data-share]');
  const dialog = experience.querySelector('#share-dialog');
  const close = dialog.querySelector('[data-share-close]');
  const modes = [...dialog.querySelectorAll('[data-share-mode]')];
  const formats = [...dialog.querySelectorAll('[data-share-format]')];
  const choices = dialog.querySelector('.share-formats');
  const preview = dialog.querySelector('.share-preview');
  const image = dialog.querySelector('.share-image');
  const loadStatus = dialog.querySelector('.share-load-status');
  const retry = dialog.querySelector('[data-share-retry]');
  const download = dialog.querySelector('[data-share-download]');
  const original = dialog.querySelector('[data-share-original]');
  const native = dialog.querySelector('[data-share-native]');
  const copy = dialog.querySelector('[data-share-copy]');
  const feedback = dialog.querySelector('.share-feedback');
  const feedbackText = feedback.querySelector('[data-share-feedback-text]');
  const feedbackIcons = [...feedback.querySelectorAll('[data-share-feedback-icon]')];
  const linkBox = dialog.querySelector('.share-link-fallback');
  const link = linkBox.querySelector('input');
  link.value = SHARE_URL;

  const cache = createShareAssetCache();
  const listeners = new AbortController();
  const observed = new Map();
  const on = (element, event, callback) => element.addEventListener(event, callback, { signal: listeners.signal });
  let mode = 'qr', poster = null, disposed = false, shareBusy = false;
  let operation = 0, closeTimer, backdropStarted = false;
  const selected = () => mode === 'qr' ? 'qr' : poster;

  function clearFeedback() {
    operation += 1;
    feedbackText.textContent = '';
    feedback.removeAttribute('data-kind');
    for (const icon of feedbackIcons) icon.toggleAttribute('hidden', true);
    linkBox.hidden = true;
    return operation;
  }

  // A result belongs to the current real action and selection, not just the open dialog.
  function isCurrent(token) {
    return !disposed && dialog.open && !dialog.hasAttribute('data-closing') && operation === token;
  }

  function notify(token, text, kind) {
    if (!isCurrent(token)) return;
    feedback.setAttribute('data-kind', kind);
    for (const icon of feedbackIcons) icon.toggleAttribute('hidden', icon.dataset.shareFeedbackIcon !== kind);
    feedbackText.textContent = text;
  }

  function render() {
    if (disposed || !dialog.open) return;
    const key = selected();
    const asset = SHARE_ASSETS[key];
    const entry = cache.get(key);
    const ready = entry.state === 'ready';
    dialog.dataset.mode = mode;
    dialog.dataset.asset = key;
    for (const button of modes) button.setAttribute('aria-pressed', String(button.dataset.shareMode === mode));
    for (const button of formats) button.setAttribute('aria-pressed', String(button.dataset.shareFormat === poster));
    choices.hidden = mode !== 'poster';
    preview.setAttribute('aria-busy', String(entry.state === 'loading'));
    image.hidden = !ready;
    if (ready) {
      if (image.getAttribute('src') !== entry.url) image.src = entry.url;
      image.alt = asset.label;
      image.width = asset.width;
      image.height = asset.height;
      download.href = entry.url;
      download.download = asset.name;
      download.setAttribute('aria-label', 'Download ' + asset.label);
      original.href = entry.url;
      original.setAttribute('aria-label', 'Open original ' + asset.label);
    } else {
      image.removeAttribute('src');
      image.alt = '';
      download.removeAttribute('href');
      original.removeAttribute('href');
    }
    download.hidden = !ready;
    original.hidden = !ready;
    native.hidden = !ready || !canShareFile(nav, entry.file);
    native.disabled = shareBusy;
    native.setAttribute('aria-label', 'Share image: ' + asset.label);
    loadStatus.hidden = ready;
    loadStatus.textContent = entry.state === 'error' ? 'Image could not load. Please try again.' : 'Loading image…';
    retry.hidden = entry.state !== 'error';
  }

  function showSelected() {
    clearFeedback();
    const key = selected();
    const pending = cache.load(key);
    render();
    // A result for an unselected asset is cached, never shown over the current one.
    if (observed.get(key) === pending) return;
    observed.set(key, pending);
    void pending.then(() => {
      if (observed.get(key) !== pending) return;
      observed.delete(key);
      if (dialog.open && selected() === key) render();
    });
  }

  function open() {
    if (disposed || dialog.open) return;
    mode = 'qr';
    dialog.showModal();
    trigger.setAttribute('aria-expanded', 'true');
    close.focus({ preventScroll: true });
    showSelected();
  }

  function closeDialog() {
    if (!dialog.open || dialog.hasAttribute('data-closing')) return;
    clearFeedback();
    if (win.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      dialog.close();
      return;
    }
    dialog.setAttribute('data-closing', '');
    closeTimer = setTimeout(() => {
      if (dialog.open) dialog.close();
    }, 150);
  }

  on(dialog, 'close', () => {
    if (dialog.open) return;
    clearTimeout(closeTimer);
    dialog.removeAttribute('data-closing');
    trigger.setAttribute('aria-expanded', 'false');
    clearFeedback();
    image.removeAttribute('src');
    download.removeAttribute('href');
    original.removeAttribute('href');
    trigger.focus({ preventScroll: true });
  });
  on(trigger, 'click', open);
  on(close, 'click', closeDialog);
  on(dialog, 'keydown', event => {
    if (event.key !== 'Tab') return;
    const focusable = [...dialog.querySelectorAll('button:not(:disabled), a[href], input')]
      .filter(element => !element.hidden && element.getClientRects().length);
    if (!focusable.length) return;
    const first = focusable[0], last = focusable[focusable.length - 1];
    if (event.shiftKey && doc.activeElement === first) {
      event.preventDefault(); last.focus();
    } else if (!event.shiftKey && doc.activeElement === last) {
      event.preventDefault(); first.focus();
    }
  });
  // An actual backdrop press AND release, never a drag from the content.
  const outside = event => {
    const b = dialog.getBoundingClientRect();
    return event.target === dialog && (event.clientX < b.left || event.clientX > b.right || event.clientY < b.top || event.clientY > b.bottom);
  };
  on(dialog, 'pointerdown', event => { backdropStarted = outside(event); });
  on(dialog, 'click', event => {
    if (backdropStarted && outside(event)) closeDialog();
    backdropStarted = false;
  });
  for (const button of modes) on(button, 'click', () => {
    if (mode === button.dataset.shareMode) return;
    mode = button.dataset.shareMode;
    if (mode === 'poster' && !poster) poster = defaultPoster(win.innerWidth, win.innerHeight);
    showSelected();
  });
  for (const button of formats) on(button, 'click', () => {
    if (poster === button.dataset.shareFormat) return;
    poster = button.dataset.shareFormat;
    showSelected();
  });
  on(retry, 'click', showSelected);

  on(copy, 'click', async () => {
    if (!dialog.open || dialog.hasAttribute('data-closing')) return;
    const current = clearFeedback();
    const ok = await copyShareLink(nav);
    if (!isCurrent(current)) return;
    if (ok) {
      notify(current, 'Link copied', 'check');
    } else {
      linkBox.hidden = false;
      link.focus();
      link.select();
      notify(current, 'Copy the link manually.', 'info');
    }
  });

  // Keep the existing native anchors/default actions; we can confirm initiation,
  // not whether a save dialog completes or the new tab successfully renders.
  for (const [anchor, message, kind] of [
    [download, 'Download started', 'download'],
    [original, 'Opening original', 'external'],
  ]) on(anchor, 'click', event => {
    if (event.defaultPrevented || !dialog.open || dialog.hasAttribute('data-closing') || !anchor.hasAttribute('href')) return;
    notify(clearFeedback(), message, kind);
  });

  on(native, 'click', async () => {
    const entry = cache.get(selected());
    if (!dialog.open || dialog.hasAttribute('data-closing') || shareBusy || entry.state !== 'ready' || !canShareFile(nav, entry.file)) return;
    const current = clearFeedback();
    shareBusy = true;
    native.disabled = true;
    notify(current, 'Sharing…', 'share');
    try {
      // No asynchronous fetch precedes this call: it retains the click's user activation.
      await nav.share({ files: [entry.file], title: 'Christmas — A Symphony of Light' });
      notify(current, 'Share completed', 'check');
    } catch (error) {
      if (isCurrent(current)) {
        if (error?.name === 'AbortError') clearFeedback();
        else notify(current, 'Sharing was unavailable. Download the image or copy the link.', 'warning');
      }
    } finally {
      shareBusy = false;
      render();
    }
  });

  return {
    dispose() {
      if (disposed) return;
      disposed = true;
      listeners.abort();
      clearTimeout(closeTimer);
      clearFeedback();
      if (dialog.open) dialog.close();
      image.removeAttribute('src');
      download.removeAttribute('href');
      original.removeAttribute('href');
      cache.dispose();
    },
  };
}

