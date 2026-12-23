import { Curve, MathUtils, Vector3 } from 'three';
import { seededRandom } from '../core/random.js';
import { sceneSettings } from '../core/settings.js';
import { ornamentArt, uvBleedPixels } from './ornament-assets.js';
import { sampleSpiral } from './spiral.js';

const { decorations, formation: cues, seed, trunk } = sceneSettings;
// Skip the ribbon's faint leading tip, then divide the lower turns, middle and upper crown.
const bandEdges = [0.024, 0.120, 0.242, 0.366, 0.700, 0.867];
const minY = trunk.groundY + 0.045;

export function createOrnamentLayout(formation) {
  const random = seededRandom(seed + 211);
  const styles = { ...ornamentArt, ruby: decorations.ruby, champagne: decorations.champagne };
  const placed = [];

  function propose(kind, along, sizeVariation) {
    const style = styles[kind];
    const anchor = sampleSpiral(along, new Vector3());
    const scale = MathUtils.lerp(...decorations.scale, sizeVariation);
    const height = style.height * scale;
    const earliest = Math.max(cues.decorationStart, formation.timeAtSpiral(along));
    const birth = earliest + (cues.idle - earliest - decorations.reveal) * (0.20 * along + 0.80 * random());
    const tilt = (2 * random() - 1) * decorations.tilt;
    const phase = random() * 2 * Math.PI;
    const sourceHeight = style.bounds ? style.bounds[3] - style.bounds[1] : 1;
    const sourceWidth = style.bounds ? style.bounds[2] - style.bounds[0] : 1;
    let above = height * 0.17;
    let below = height * 0.94;
    let reach = height * 0.5;
    if (style.hook) {
      const [left, top, right, bottom] = style.bounds;
      const [hookX, hookY] = style.hook;
      const unitsPerPixel = height / sourceHeight;
      const side = (Math.max(hookX - left, right - hookX) + uvBleedPixels) * unitsPerPixel;
      const swing = Math.sin(Math.abs(tilt) + decorations.sway);
      above = (hookY - top + uvBleedPixels) * unitsPerPixel;
      below = (bottom - hookY + uvBleedPixels) * unitsPerPixel;
      reach = side + Math.max(above, below) * swing;
      above += side * swing;
      below += side * swing;
    }
    return {
      kind, along, anchor, height, width: height * sourceWidth / sourceHeight, birth, reach,
      top: anchor.y + above, bottom: anchor.y - below, tilt, phase,
    };
  }

  for (const [kind, style] of Object.entries(styles)) {
    if (style.skirtAlong === undefined) continue;
    const item = propose(kind, style.skirtAlong, 0.72);
    if (item.bottom >= minY) placed.push(item);
  }

  for (let band = 0; band < bandEdges.length - 1; band += 1) {
    const start = bandEdges[band];
    const end = bandEdges[band + 1];
    const curve = new Curve();
    curve.getPoint = (fraction, target = new Vector3()) => sampleSpiral(MathUtils.lerp(start, end, fraction), target);
    const atLength = (fraction) => MathUtils.lerp(start, end, curve.getUtoTmapping(fraction));
    const reserved = placed.filter(({ along }) => along >= start && along < end);
    const queue = [];
    for (const [kind, style] of Object.entries(styles)) {
      const count = style.counts[band] - reserved.filter(item => item.kind === kind).length;
      for (let index = 0; index < count; index += 1) queue.push(kind);
    }
    for (let index = queue.length - 1; index > 0; index -= 1) {
      const swap = Math.floor(random() * (index + 1));
      [queue[index], queue[swap]] = [queue[swap], queue[index]];
    }

    const count = queue.length + reserved.length;
    const slots = Array.from({ length: count }, (_, index) => (index + 0.5) / count);
    for (const { along } of reserved) {
      const nearest = slots.reduce((best, slot, index) => (
        Math.abs(atLength(slot) - along) < Math.abs(atLength(slots[best]) - along) ? index : best
      ), 0);
      slots.splice(nearest, 1);
    }

    queue.forEach((kind, index) => {
      for (let attempt = 0; attempt < 120; attempt += 1) {
        const fraction = attempt < 60
          ? slots[index] + (random() - 0.5) * (0.82 + 0.024 * attempt) / count
          : random();
        const along = atLength(MathUtils.clamp(fraction, 0.003, 0.997));
        const item = propose(kind, along, 0.76 * random() + 0.24 * (1 - along));
        if (item.bottom < minY) continue;
        const clearance = placed.every(other => {
          if (other.kind === kind && Math.abs(other.along - along) < 0.035) return false;
          if (item.bottom > other.top + 0.05 || item.top < other.bottom - 0.05) return true;
          return Math.hypot(item.anchor.x - other.anchor.x, item.anchor.z - other.anchor.z) > item.reach + other.reach + 0.092;
        });
        if (clearance) {
          placed.push(item);
          return;
        }
      }
      console.warn(`No clear space for ${kind} in ornament band ${band + 1}.`);
    });
  }

  return placed;
}
