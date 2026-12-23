export const SHARE_URL = 'https://capricornfu.github.io/christmas-symphony-of-light/';

export const SHARE_ASSETS = Object.freeze({
  qr: Object.freeze({ name: 'christmas-share-qr.png', width: 1122, height: 1402, bytes: 2049534, label: 'Christmas sharing card with QR code' }),
  desktop: Object.freeze({ name: 'christmas-greeting-poster-desktop.png', width: 1672, height: 941, bytes: 2611473, label: 'Christmas greeting poster — Desktop' }),
  mobile: Object.freeze({ name: 'christmas-greeting-poster-mobile.png', width: 916, height: 1717, bytes: 2743452, label: 'Christmas greeting poster — Mobile' }),
});

export function assetUrl(asset, base = import.meta.env?.BASE_URL ?? './', documentUrl = document.baseURI) {
  return new URL(base + 'assets/sharing/' + asset.name, documentUrl).href;
}

export function defaultPoster(width, height) {
  return width < 768 && height > width ? 'mobile' : 'desktop';
}

export function canShareFile(navigator, file) {
  try {
    return typeof navigator.share === 'function' && typeof navigator.canShare === 'function'
      && navigator.canShare({ files: [file] });
  } catch {
    return false;
  }
}

async function validatePng(blob, asset) {
  if (blob.size !== asset.bytes) throw new Error('Unexpected PNG size.');
  const h = new Uint8Array(await blob.slice(0, 24).arrayBuffer());
  const signature = [137, 80, 78, 71, 13, 10, 26, 10];
  const header = new DataView(h.buffer);
  if (h.length !== 24 || !signature.every((b, i) => h[i] === b)
    || header.getUint32(8) !== 13 || header.getUint32(12) !== 0x49484452
    || header.getUint32(16) !== asset.width || header.getUint32(20) !== asset.height) {
    throw new Error('Unexpected PNG header.');
  }
}

function abortable(promise, signal) {
  if (signal.aborted) return Promise.reject(new Error('Cancelled.'));
  return new Promise((resolve, reject) => {
    const abort = () => reject(new Error('Cancelled.'));
    signal.addEventListener('abort', abort, { once: true });
    Promise.resolve(promise).then(resolve, reject).finally(() => signal.removeEventListener('abort', abort));
  });
}

async function decodeImage(url, asset) {
  const image = new Image();
  image.src = url;
  try {
    await image.decode();
    if (image.naturalWidth !== asset.width || image.naturalHeight !== asset.height) {
      throw new Error('Unexpected PNG dimensions.');
    }
  } finally {
    image.removeAttribute('src');
  }
}

// Three bounded, single-flight entries. No fetch occurs before load(key).
export function createShareAssetCache(options = {}) {
  const env = {
    fetch: (...args) => globalThis.fetch(...args),
    url: asset => assetUrl(asset),
    makeFile: (blob, name) => new File([blob], name, { type: 'image/png' }),
    createUrl: blob => URL.createObjectURL(blob),
    revokeUrl: url => URL.revokeObjectURL(url),
    decode: decodeImage,
    timeoutMs: 30000,
    ...options,
  };
  const entries = new Map(Object.keys(SHARE_ASSETS).map(key => [key, { state: 'idle' }]));
  let disposed = false;

  function get(key) { return entries.get(key); }

  function load(key) {
    const asset = SHARE_ASSETS[key];
    const entry = entries.get(key);
    if (disposed || !asset) return Promise.resolve({ state: 'error' });
    if (entry.state === 'ready') return Promise.resolve(entry);
    if (entry.state === 'loading') return entry.promise;
    const controller = new AbortController();
    const next = { state: 'loading', controller, promise: null };
    entries.set(key, next);
    next.promise = (async () => {
      let url;
      const timer = setTimeout(() => controller.abort(), env.timeoutMs);
      try {
        const response = await env.fetch(env.url(asset), { signal: controller.signal, cache: 'default' });
        if (!response.ok) throw new Error('HTTP ' + response.status);
        const blob = await abortable(response.blob(), controller.signal);
        if (controller.signal.aborted || disposed) throw new Error('Cancelled.');
        await validatePng(blob, asset);
        const file = env.makeFile(blob, asset.name);
        url = env.createUrl(file);
        await abortable(env.decode(url, asset), controller.signal);
        if (controller.signal.aborted || disposed || entries.get(key) !== next) throw new Error('Cancelled.');
        const ready = { state: 'ready', file, url };
        entries.set(key, ready);
        url = null; // retained by this cache, reused by preview and download
        return ready;
      } catch {
        if (url) env.revokeUrl(url);
        const failed = { state: 'error' };
        if (!disposed && entries.get(key) === next) entries.set(key, failed);
        return failed;
      } finally {
        clearTimeout(timer);
      }
    })();
    return next.promise;
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    for (const entry of entries.values()) {
      if (entry.state === 'loading') entry.controller.abort();
      if (entry.state === 'ready') env.revokeUrl(entry.url);
    }
    entries.clear();
  }
  return { get, load, dispose };
}

export async function copyShareLink(navigator) {
  try {
    if (!navigator.clipboard?.writeText) return false;
    await navigator.clipboard.writeText(SHARE_URL);
    return true;
  } catch {
    return false;
  }
}

