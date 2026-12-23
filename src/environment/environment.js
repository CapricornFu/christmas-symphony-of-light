import { Group } from 'three';
import { createBackground } from '../effects/background.js';
import { sceneSettings } from '../core/settings.js';
import { createAurora } from './aurora.js';
import { createGroundDecorations } from './ground-decorations/ground-decorations.js';
import { createIce } from './ice.js';
import { createMountains } from './mountains.js';
import { createReflection } from './reflection.js';
import { createSnow } from './snow.js';

export function createEnvironment(uniforms, uAspect, tree, guide, {
  aurora = true, mountains = true, ice = true, snow = true, ground = {},
} = {}) {
  const group = new Group();
  group.name = 'Arctic environment';
  const continuous = { ...uniforms, uTime: uniforms.uEnvironmentTime };
  group.add(createBackground(continuous, uAspect));
  if (aurora) group.add(createAurora(continuous.uTime));
  if (mountains) group.add(createMountains());
  if (snow) group.add(createSnow(continuous));
  const reflection = ice ? createReflection(tree, sceneSettings.trunk.groundY, uniforms) : null;
  if (reflection) group.add(createIce(uniforms.uTime, guide, reflection, uAspect, uniforms.uReplayVisibility));
  const decorations = ground === false ? null : createGroundDecorations(uniforms.uTime, ground);
  if (decorations) group.add(decorations.group);
  return { group, reflection, decorations, reflectDecorations: ground?.reflection !== false };
}
