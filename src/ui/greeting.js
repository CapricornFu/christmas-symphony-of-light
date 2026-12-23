import { projectedGroundBottom } from '../core/portrait-framing.js';
import { createBlessings } from './blessings.js';

const revealDelay = 0.24;
const keyframes = [
  { opacity: 0, transform: 'translateY(var(--greeting-rise, 8px))' },
  { opacity: 1, transform: 'translateY(0)' },
];

export function createGreeting(element, sceneComplete) {
  const blessings = createBlessings(element);
  const cues = [
    [element.querySelector('.greeting-title'), 0, 1240],
    [element.querySelector('.greeting-date'), 430, 1130],
    ...blessings.paragraphs.map((paragraph, index) => [paragraph, 300 + index * 450, 1050]),
    [element.querySelector('.greeting-motto'), 1360, 960],
  ];
  const revealStarts = sceneComplete + revealDelay;
  const revealDuration = Math.max(...cues.map(([, delay, duration]) => delay + duration));
  const animations = cues.map(([target, delay, duration]) => {
    const animation = target.animate(keyframes, {
      delay, duration,
      easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'both',
    });
    animation.pause();
    animation.currentTime = 0;
    return animation;
  });
  let lastTime = 0;
  let lastSceneTime = 0;
  let shownWithoutMotion = false;

  function reset() {
    lastSceneTime = 0;
    shownWithoutMotion = false;
    element.hidden = true;
    element.inert = false;
    element.style.removeProperty('opacity');
    blessings.reset();
  }

  function resize(camera, height) {
    const lowest = projectedGroundBottom(camera, height);
    element.style.setProperty('--greeting-footroom', `${Math.max(0, height - lowest)}px`);
    blessings.resize();
  }

  function update(time, reduceMotion) {
    if (time < lastSceneTime) reset();
    lastSceneTime = time;
    if (reduceMotion && time >= sceneComplete) shownWithoutMotion = true;
    const starts = shownWithoutMotion ? sceneComplete : revealStarts;
    if (time < starts) {
      if (!element.hidden) element.hidden = true;
      return;
    }
    // A paused WAAPI animation can be sampled again after a seek, with the same scene clock as the canvas.
    const elapsed = shownWithoutMotion ? revealDuration : Math.min(revealDuration, (time - starts) * 1000);
    if (elapsed !== lastTime) {
      for (const animation of animations) animation.currentTime = elapsed;
      lastTime = elapsed;
    }
    if (element.hidden) element.hidden = false;
    blessings.update(time, elapsed === revealDuration, reduceMotion);
  }

  return {
    completeTime: revealStarts + revealDuration / 1000,
    resize, update, reset,
    fade(visibility) {
      element.inert = true;
      element.style.opacity = visibility;
    },
    hide: () => { element.hidden = true; },
  };
}
