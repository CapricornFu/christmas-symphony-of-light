import { AUDIO_FORMATS, LOOP_SECONDS, selectAudioFormat } from './format-policy.js';

const defaults = {
  createContext: () => {
    const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext;
    if (!Context) throw new AudioFailure('unsupported', 'Web Audio is unavailable.');
    return new Context();
  },
  connection: () => globalThis.navigator?.connection,
  supportsFlac: () => Boolean(document.createElement('audio').canPlayType(AUDIO_FORMATS.flac.type)),
  fetch: (...args) => globalThis.fetch(...args),
  url: format => new URL(
    (import.meta.env?.BASE_URL ?? './') + 'assets/audio/when-the-stars-gather-96s.' + format,
    document.baseURI,
  ).href,
  activationMs: 1500,
  timeout: format => AUDIO_FORMATS[format].timeoutMs,
};
const FADE = 0.025;
const nowMs = () => performance.now();
class AudioFailure extends Error {
  constructor(code, message, format = null) {
    super(message);
    this.code = code;
    this.format = format;
  }
}
const failure = (error, code, format) => error instanceof AudioFailure
  ? error : new AudioFailure(code, String(error?.message ?? error), format);
const describe = error => ({ code: error.code, message: error.message, format: error.format });

export function createAudioManager(options = {}) {
  const env = { ...defaults, ...options };
  let status = 'IDLE', sceneReady = false, intent = false, muted = false, volume = 0.6983;
  let context = null, gain = null, buffer = null, source = null, retiring = null;
  let offset = 0, startedAt = 0, activated = false, activation = null;
  let epoch = 0, task = null, controller = null, disposed = false;
  let selected = null, format = null, flacFailed = false, fallback = null, error = null;
  let requestCount = 0, sourceCount = 0, loadMs = null, decodeMs = null;
  const listeners = new Set();

  function position() {
    const duration = buffer?.duration ?? LOOP_SECONDS;
    const elapsed = source ? Math.max(0, context.currentTime - startedAt) : 0;
    return ((offset + elapsed) % duration + duration) % duration;
  }
  function getState() {
    return {
      status, sceneReady, wantsPlayback: intent, muted, volume, format,
      selected: selected ? { ...selected } : null,
      fallback: fallback ? { ...fallback } : null, error: error ? { ...error } : null,
      contextState: context?.state ?? null, contextSampleRate: context?.sampleRate ?? null,
      decoded: buffer ? { sampleRate: buffer.sampleRate, frames: buffer.length,
        duration: buffer.duration, channels: buffer.numberOfChannels,
        pcmBytes: buffer.length * buffer.numberOfChannels * 4 } : null,
      position: position(), requestCount, sourceCount, loadMs, decodeMs,
      loopStart: buffer ? 0 : null, loopEnd: buffer?.duration ?? null,
      activeSource: Boolean(source),
    };
  }
  function publish(next = status) {
    if (disposed && next !== 'DISPOSED') return;
    status = next;
    for (const listener of [...listeners]) {
      try { listener(getState()); } catch (err) { console.error('Audio state listener failed.', err); }
    }
  }
  function subscribe(listener) {
    if (disposed) return () => {};
    listeners.add(listener);
    try { listener(getState()); } catch (err) { console.error('Audio state listener failed.', err); }
    return () => listeners.delete(listener);
  }
  function ensureContext() {
    if (context) return;
    context = env.createContext();
    gain = context.createGain();
    gain.gain.value = 0;
    gain.connect(context.destination);
    context.addEventListener('statechange', onContextState);
  }
  function onContextState() {
    if (disposed || !intent) return;
    if (context.state === 'running') {
      if (activated) drive();
    } else if (source || activated) {
      publish('INTERRUPTED');
    }
  }
  function changeGain(target, seconds = FADE) {
    if (!gain || !context) return;
    const t = context.currentTime;
    try {
      if (typeof gain.gain.cancelAndHoldAtTime === 'function') gain.gain.cancelAndHoldAtTime(t);
      else { const value = gain.gain.value; gain.gain.cancelScheduledValues(t); gain.gain.setValueAtTime(value, t); }
      gain.gain.linearRampToValueAtTime(target, t + seconds);
    } catch { gain.gain.value = target; }
  }
  function clearRetiring() {
    if (!retiring) return;
    const old = retiring;
    retiring = null;
    old.onended = null;
    try { old.stop(); } catch {}
    old.disconnect();
  }
  function haltSource(fade = true) {
    if (!source) return;
    offset = position();
    const old = source;
    source = null;
    clearRetiring();
    if (fade && context.state === 'running') {
      changeGain(0);
      retiring = old;
      old.onended = () => {
        old.disconnect();
        if (retiring === old) retiring = null;
      };
      old.stop(context.currentTime + FADE);
    } else {
      try { old.stop(); } catch {}
      old.disconnect();
    }
  }
  function startSource() {
    if (source || !buffer || !intent || context.state !== 'running') return;
    clearRetiring();
    const node = context.createBufferSource();
    node.buffer = buffer;
    node.loop = true;
    node.loopStart = 0;
    node.loopEnd = buffer.length / buffer.sampleRate;
    node.connect(gain);
    const t = context.currentTime;
    gain.gain.cancelScheduledValues(t);
    gain.gain.setValueAtTime(0, t);
    try { node.start(t, offset % buffer.duration); }
    catch (err) { node.disconnect(); throw err; }
    source = node;
    startedAt = t;
    sourceCount += 1;
    changeGain(muted ? 0 : volume);
    publish('PLAYING');
  }
  function valid(id) { return !disposed && intent && epoch === id && sceneReady; }
  function invalidate() {
    epoch += 1;
    controller?.abort();
  }
  function fail(err) {
    error = describe(err);
    intent = false;
    publish('ERROR');
  }
  async function download(kind, id) {
    const active = new AbortController();
    controller = active;
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; active.abort(); }, env.timeout(kind));
    const begin = nowMs();
    requestCount += 1;
    publish('LOADING');
    try {
      const response = await env.fetch(env.url(kind), { signal: active.signal, cache: 'default' });
      if (!response.ok) throw new AudioFailure('http', 'HTTP ' + response.status, kind);
      const bytes = await response.arrayBuffer();
      if (timedOut) throw new AudioFailure('timeout', 'Audio download timed out.', kind);
      if (!valid(id)) throw new AudioFailure('cancelled', 'Audio request cancelled.', kind);
      loadMs = nowMs() - begin;
      return bytes;
    } catch (err) {
      if (!valid(id)) throw new AudioFailure('cancelled', 'Audio request cancelled.', kind);
      if (timedOut) throw new AudioFailure('timeout', 'Audio download timed out.', kind);
      throw failure(err, 'network', kind);
    } finally {
      clearTimeout(timer);
      if (controller === active) controller = null;
    }
  }
  async function load(kind, id) {
    let bytes = await download(kind, id);
    if (!valid(id)) return null;
    publish('DECODING');
    const begin = nowMs();
    try {
      const decoding = context.decodeAudioData(bytes);
      bytes = null;
      const decoded = await decoding;
      if (!valid(id)) return null;
      decodeMs = nowMs() - begin;
      if (decoded.numberOfChannels !== 2 || !Number.isFinite(decoded.sampleRate) ||
          Math.abs(decoded.length - LOOP_SECONDS * decoded.sampleRate) > 1) {
        throw new AudioFailure('decode-length', 'Unexpected decoded channel count or loop length.', kind);
      }
      return decoded;
    } catch (err) {
      throw failure(err, 'decode', kind);
    } finally { bytes = null; }
  }
  async function run(id) {
    if (!valid(id)) return;
    selected = selectAudioFormat(env.connection(), env.supportsFlac(), flacFailed);
    let kind = selected.format;
    for (;;) {
      try {
        const decoded = await load(kind, id);
        if (!decoded || !valid(id)) return;
        buffer = decoded;
        format = kind;
        error = null;
        publish('READY');
        if (valid(id)) {
          if (context.state === 'running') {
            try { startSource(); } catch (err) { fail(failure(err, 'playback', kind)); }
          } else publish('INTERRUPTED');
        }
        return;
      } catch (err) {
        if (!valid(id)) return;
        const issue = failure(err, 'decode', kind);
        if (kind === 'flac' && !buffer) {
          flacFailed = true;
          fallback = describe(issue);
          kind = 'mp3';
        } else {
          fail(issue);
          return;
        }
      }
    }
  }
  function drive() {
    if (disposed || !intent || !activated) return;
    if (source) {
      publish(context.state === 'running' ? 'PLAYING' : 'INTERRUPTED');
      return;
    }
    if (!sceneReady) { publish('WAITING_FOR_SCENE'); return; }
    if (context.state !== 'running') { publish('INTERRUPTED'); return; }
    if (buffer) {
      try { startSource(); } catch (err) { fail(failure(err, 'playback', format)); }
      return;
    }
    if (task) return;
    const id = epoch;
    // One worker at a time, including uncancellable decodeAudioData.
    task = Promise.resolve().then(() => run(id)).catch(err => {
      if (valid(id)) fail(failure(err, 'audio', null));
    }).finally(() => {
      task = null;
      if (intent && !disposed) drive();
    });
  }
  function activate() {
    if (disposed) return Promise.resolve(getState());
    try {
      ensureContext();
      if (activation) {
        // A new explicit gesture may unlock an already pending resume.
        if (context.state !== 'running') void context.resume().catch(() => {});
        return activation;
      }
      if (context.state === 'running') {
        activated = true;
        drive();
        if (!intent) publish(status);
        return Promise.resolve(getState());
      }
      // resume() is invoked synchronously inside the explicit user gesture.
      const resume = context.resume();
      const activationEpoch = epoch;
      let timer;
      activation = Promise.race([
        resume.then(() => true),
        new Promise(resolve => { timer = setTimeout(() => resolve(false), env.activationMs); }),
      ]).then(ok => {
        if (disposed) return getState();
        activated = ok && context.state === 'running';
        if (!activated) {
          if (intent || activationEpoch === epoch) {
            error = { code: 'activation-required', message: 'Activate music with a user gesture.', format: null };
            publish('ACTIVATION_REQUIRED');
          }
        } else if (intent) { error = null; drive(); }
        else { error = null; publish(); }
        return getState();
      }).catch(err => {
        if (!disposed && (intent || activationEpoch === epoch)) {
          activated = false;
          error = describe(failure(err, 'activation-required', null));
          publish('ACTIVATION_REQUIRED');
        }
        return getState();
      }).finally(() => { clearTimeout(timer); activation = null; });
      return activation;
    } catch (err) {
      fail(failure(err, 'unsupported', null));
      return Promise.resolve(getState());
    }
  }
  function play() {
    if (disposed) return Promise.resolve(getState());
    intent = true;
    error = null;
    if (activated && context?.state === 'running') {
      drive();
      return Promise.resolve(getState());
    }
    publish('ACTIVATION_REQUIRED');
    return activate();
  }
  function pause() {
    if (disposed) return;
    intent = false;
    invalidate();
    haltSource();
    error = null;
    publish('PAUSED');
  }
  function stop() {
    if (disposed) return;
    intent = false;
    invalidate();
    haltSource();
    offset = 0;
    error = null;
    publish('IDLE');
  }
  function setSceneReady(value) {
    if (disposed || sceneReady === Boolean(value)) return;
    sceneReady = Boolean(value);
    if (!sceneReady && task && !buffer) invalidate();
    if (intent && !source) drive();
    else publish();
  }
  function setVolume(value) {
    if (disposed || !Number.isFinite(value)) return;
    volume = Math.min(1, Math.max(0, value));
    if (source) changeGain(muted ? 0 : volume);
    publish();
  }
  function setMuted(value) {
    if (disposed) return;
    muted = Boolean(value);
    if (source) changeGain(muted ? 0 : volume);
    publish();
  }
  async function dispose() {
    if (disposed) return;
    disposed = true;
    intent = false;
    invalidate();
    haltSource(false);
    clearRetiring();
    buffer = null;
    offset = 0;
    if (context) context.removeEventListener('statechange', onContextState);
    gain?.disconnect();
    const closing = context;
    gain = null;
    context = null;
    publish('DISPOSED');
    listeners.clear();
    if (closing && closing.state !== 'closed') {
      try { await closing.close(); } catch {}
    }
  }
  return { initialize: getState, activate, play, pause, resume: play, stop,
    setSceneReady, setVolume, setMuted, getState, subscribe, dispose };
}

export const audioManager = createAudioManager();
