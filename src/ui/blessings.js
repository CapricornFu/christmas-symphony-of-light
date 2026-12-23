const copy = [
  'May your days be merry and bright.',
  'May love and laughter warm your heart.',
  'May every star bring a little hope.',
];

const hold = 5000;
const slideDuration = 800;
const hintDuration = 3200;

export function createBlessings(greeting) {
  const { ownerDocument } = greeting;
  const support = greeting.querySelector('.greeting-support');
  const list = support.querySelector('.greeting-wishes');
  const previous = support.querySelector('.greeting-previous');
  const next = support.querySelector('.greeting-next');
  const pause = support.querySelector('.greeting-pause');
  const hint = support.querySelector('.greeting-hint');
  const title = greeting.querySelector('.greeting-title');
  const main = title.parentElement;
  const wishes = copy.map(text => {
    const paragraph = ownerDocument.createElement('p');
    const words = ownerDocument.createElement('span');
    paragraph.className = 'greeting-wish';
    words.textContent = text;
    paragraph.append(words);
    return { paragraph, words };
  });
  const paragraphs = wishes.map(wish => wish.paragraph);
  list.append(...paragraphs);

  let layoutDirty = true;
  let mode;
  let metrics;
  let current = 0;
  let readable = -1;
  let painted = -1;
  let transition = null;
  let queued = 0;
  let dwell = 0;
  let lastTime = null;
  let paused = false;
  let reduced = false;
  let hintAge = 0;

  function alignInk() {
    metrics ??= ownerDocument.createElement('canvas').getContext('2d');
    if (!metrics) return;
    // Use each line's font box and painted ascent, independent of its entrance transform.
    function inkInset(element, words) {
      const style = getComputedStyle(element);
      metrics.font = `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
      const ink = metrics.measureText(words);
      return (parseFloat(style.lineHeight) + ink.fontBoundingBoxAscent - ink.fontBoundingBoxDescent) / 2 - ink.actualBoundingBoxAscent;
    }
    const top = main.getBoundingClientRect().top - greeting.getBoundingClientRect().top + title.offsetTop
      + inkInset(title, title.firstElementChild.textContent) - inkInset(paragraphs[0], copy[0].split(' ')[0]);
    if (Number.isFinite(top)) support.style.setProperty('--blessing-ink-top', `${top}px`);
  }

  function hide(element, hidden) {
    if (element.hidden !== hidden) element.hidden = hidden;
  }

  function paint() {
    if (!transition && painted === current) return;
    painted = transition ? -1 : current;
    const fraction = transition ? Math.min(1, transition.elapsed / slideDuration) : 0;
    const progress = fraction * fraction * (3 - 2 * fraction);
    const active = fraction >= 0.5 ? transition.to : current;
    for (const [index, { paragraph, words }] of wishes.entries()) {
      if (index === current) {
        words.style.transform = transition ? `translateX(${-transition.direction * progress * 100}%)` : '';
        words.style.opacity = 1 - 0.8 * progress;
      } else if (index === transition?.to) {
        words.style.transform = `translateX(${transition.direction * (1 - progress) * 100}%)`;
        words.style.opacity = 0.2 + 0.8 * progress;
      } else {
        words.style.transform = '';
        words.style.opacity = 0;
      }
      if (readable !== active) {
        if (index === active) paragraph.removeAttribute('aria-hidden');
        else paragraph.setAttribute('aria-hidden', 'true');
      }
    }
    readable = active;
  }

  function step(direction) {
    const to = (current + direction + wishes.length) % wishes.length;
    dwell = 0;
    if (reduced) current = to;
    else transition = { to, direction, elapsed: 0 };
    paint();
  }

  function navigate(direction) {
    if (transition) queued = direction;
    else {
      lastTime = null;
      step(direction);
    }
  }

  function settle() {
    if (transition) {
      current = readable;
      dwell = 0;
    }
    transition = null;
    queued = 0;
    lastTime = null;
  }

  function updatePause() {
    pause.setAttribute('aria-pressed', String(paused));
    hint.textContent = paused ? 'Tap the blessing to resume' : 'Tap the blessing to pause';
  }

  previous.addEventListener('click', () => navigate(-1));
  next.addEventListener('click', () => navigate(1));
  list.parentElement.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.ctrlKey || event.altKey || event.metaKey || event.shiftKey
      || ![previous, pause, next].includes(event.target)) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    navigate(event.key === 'ArrowLeft' ? -1 : 1);
  });
  pause.addEventListener('click', () => {
    paused = !paused;
    settle();
    paint();
    hintAge = hintDuration;
    updatePause();
    hide(hint, !paused);
  });
  updatePause();

  function update(time, introductionDone, reduceMotion) {
    if (layoutDirty) {
      layoutDirty = false;
      const style = getComputedStyle(support);
      const newMode = style.display === 'none' ? 'hidden' : style.getPropertyValue('--blessing-mode').trim();
      if (newMode !== mode) {
        settle();
        mode = newMode;
        if (mode === 'stack') {
          readable = painted = -1;
          for (const { paragraph, words } of wishes) {
            paragraph.removeAttribute('aria-hidden');
            words.style.removeProperty('opacity');
            words.style.removeProperty('transform');
          }
        }
      }
      if (mode === 'stack') alignInk();
    }

    if (reduced !== reduceMotion) {
      reduced = reduceMotion;
      settle();
      if (reduced) current = 0;
    }

    const enabled = mode === 'carousel' && introductionDone;
    hide(previous, !enabled);
    hide(next, !enabled);
    hide(pause, !enabled || reduced);
    hide(hint, !enabled || reduced || (!paused && hintAge >= hintDuration));
    if (mode !== 'carousel') return;
    if (!enabled || reduced) {
      paint();
      return;
    }

    const elapsed = lastTime === null ? 0 : (time - lastTime) * 1000;
    lastTime = time;
    hintAge = Math.min(hintDuration, hintAge + elapsed);
    if (transition) {
      transition.elapsed += elapsed;
      if (transition.elapsed >= slideDuration) {
        current = transition.to;
        transition = null;
        if (queued) {
          const direction = queued;
          queued = 0;
          step(direction);
        }
      }
    } else if (!paused) {
      dwell += elapsed;
      if (dwell >= hold) step(1);
    }
    paint();
  }

  function reset() {
    settle();
    current = dwell = hintAge = 0;
    paused = false;
    updatePause();
    if (mode === 'carousel') paint();
  }

  return { paragraphs, update, reset, resize: () => { layoutDirty = true; } };
}
