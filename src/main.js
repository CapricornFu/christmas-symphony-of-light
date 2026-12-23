import { createScene } from './core/scene.js';
import { portraitFrameBounds } from './core/portrait-framing.js';
import { Timeline } from './core/timeline.js';
import { createPipeline } from './effects/pipeline.js';
import { createGreeting } from './ui/greeting.js';
import { createControls } from './ui/controls.js';
import { createMusicControl } from './ui/music-control.js';
import { createShare } from './ui/share.js';
import { audioManager } from './audio/audio-manager.js';

const stage = document.querySelector('#stage');
const message = document.querySelector('#stage-message');
const replayDuration = 0.55;
let musicControl;
let shareControl;

function showMessage(text) {
  message.textContent = text;
  message.hidden = !text;
}

function reportFailure(error) {
  audioManager.setSceneReady(false);
  audioManager.stop();
  musicControl?.allow(false);
  console.error('Christmas scene could not start.', error);
  showMessage('The Christmas tree could not start. Please check your internet connection, try a more stable network, and reload the page.');
}

async function mount() {
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const context = canvas.getContext('webgl2', { alpha: false, antialias: false });

  if (!context) {
    showMessage('This scene needs WebGL 2. Open it in a browser with WebGL 2 and graphics acceleration enabled.');
    return;
  }

  const scene = createScene();
  const pipeline = createPipeline(canvas, context, scene.scene, scene.camera, scene.reflection);
  const timeline = new Timeline();
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const idleTime = scene.completeTime;
  const greeting = createGreeting(document.querySelector('#greeting'), idleTime);
  if (motion.matches) timeline.seek(idleTime);

  let frameRequest = null;
  let ready = false;
  let lost = false;
  let generation = 0;
  let viewportDirty = true;
  let devicePixelRatio = 0;
  let sequenceStart = 0;
  let replay = null;
  const experience = document.querySelector('#experience');
  const header = experience.querySelector('.experience-header');
  const portraitLayout = window.matchMedia('(max-aspect-ratio: 5/6)');
  const controls = createControls(experience, startReplay, resize);
  musicControl = createMusicControl(experience, audioManager);
  shareControl = createShare(experience);

  function startReplay() {
    if (!ready || lost || replay) return;
    replay = { start: null };
    controls.allowReplay(false);
    queueFrame();
  }

  function stop() {
    if (frameRequest !== null) cancelAnimationFrame(frameRequest);
    frameRequest = null;
    timeline.pause(performance.now());
  }

  function fitViewport() {
    const nextDevicePixelRatio = window.devicePixelRatio;
    if (viewportDirty || nextDevicePixelRatio !== devicePixelRatio) {
      const width = Math.max(1, stage.clientWidth);
      const height = Math.max(1, stage.clientHeight);
      viewportDirty = false;
      devicePixelRatio = nextDevicePixelRatio;
      const pixelRatio = pipeline.resize(width, height);
      let portraitBounds = null;
      if (portraitLayout.matches && document.fullscreenElement !== experience) {
        const headerBottom = header.getBoundingClientRect().bottom - stage.getBoundingClientRect().top;
        const safeBottom = parseFloat(getComputedStyle(experience).getPropertyValue('--portrait-safe-bottom')) || 0;
        portraitBounds = portraitFrameBounds(width, height, headerBottom, safeBottom, false);
      }
      const compactPortrait = scene.resize(width, height, pixelRatio, portraitBounds);
      experience.toggleAttribute('data-compact-portrait', compactPortrait);
      greeting.resize(scene.camera, height);
    }
  }

  function draw(timestamp) {
    frameRequest = null;
    if (lost || !ready || document.hidden) return;

    fitViewport();
    render(motion.matches ? timeline.elapsed : timeline.sample(timestamp));
    if (!motion.matches) queueFrame();
  }

  function render(time) {
    let visibility = 1;
    if (replay) {
      replay.start ??= time;
      const progress = motion.matches ? 1 : Math.min(1, (time - replay.start) / replayDuration);
      if (progress === 1) {
        sequenceStart = time - (motion.matches ? idleTime : 0);
        replay = null;
        greeting.reset();
      } else {
        visibility = 1 - progress * progress * (3 - 2 * progress);
        greeting.fade(visibility);
      }
    }

    const sequenceTime = time - sequenceStart;
    scene.update(sequenceTime, time, visibility);
    pipeline.render();
    if (!replay) greeting.update(sequenceTime, motion.matches);
    controls.allowReplay(ready && !replay && (motion.matches || sequenceTime >= greeting.completeTime));
  }

  function queueFrame() {
    if (frameRequest === null && ready && !lost && !document.hidden) frameRequest = requestAnimationFrame(draw);
  }

  function resize() {
    viewportDirty = true;
    queueFrame();
  }

  async function prepare() {
    const current = ++generation;
    fitViewport();
    const isCurrent = () => !lost && current === generation && !context.isContextLost();
    const textures = await scene.prepareDecorations();
    if (!isCurrent()) return;
    await pipeline.prepare(textures, isCurrent);
    if (!isCurrent()) return;

    fitViewport();
    render(timeline.elapsed);
    if (context.isContextLost()) return;

    ready = true;
    stage.setAttribute('data-ready', '');
    showMessage('');
    queueFrame();
    musicControl.allow(true);
    audioManager.setSceneReady(true);
  }

  canvas.addEventListener('webglcontextlost', (event) => {
    event.preventDefault();
    lost = true;
    ready = false;
    audioManager.setSceneReady(false);
    generation += 1;
    stop();
    controls.allowReplay(false);
    stage.removeAttribute('data-ready');
    greeting.hide();
    showMessage('The graphics connection was interrupted. Waiting for the browser to restore it.');
  });

  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    viewportDirty = true;
    prepare().catch(reportFailure);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop();
    else queueFrame();
  });
  motion.addEventListener('change', () => {
    if (motion.matches) {
      stop();
      timeline.seek(Math.max(timeline.elapsed, sequenceStart + idleTime));
    }
    queueFrame();
  });
  new ResizeObserver(resize).observe(stage);
  window.addEventListener('resize', resize);
  stage.append(canvas);
  await prepare();
}

window.addEventListener('pagehide', event => {
  if (!event.persisted) {
    musicControl?.dispose();
    shareControl?.dispose();
    void audioManager.dispose();
  }
});

mount().catch(reportFailure);
