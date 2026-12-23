import { sceneSettings } from '../core/settings.js';

const { tree, ribbon } = sceneSettings;
export const turn = 2 * Math.PI;

export function spiralAngle(along) {
  return 1.8 + turn * ribbon.turns * (along + 0.035 * Math.sin(Math.PI * along));
}

export function sampleSpiral(along, target) {
  const angle = spiralAngle(along);
  const radius = (tree.radius * 1.046 * Math.pow(1 - along, 0.91) + 0.025)
    * (1 + 0.023 * Math.sin(angle * 0.69) + 0.016 * Math.cos(angle * 2.0));
  const rise = along + 0.010 * Math.sin(along * 19.0) + 0.006 * Math.sin(angle + 0.45) * (1 - along);
  return target.set(radius * Math.cos(angle), 0.105 + (tree.height - 0.17) * rise, radius * Math.sin(angle));
}
