import { Color, Group, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { seededRandom } from '../core/random.js';
import { sceneSettings } from '../core/settings.js';
import { environmentSettings } from '../environment/settings.js';
import vertexShader from '../shaders/background.vert.glsl?raw';
import fragmentShader from '../shaders/background.frag.glsl?raw';
import { createPoints } from './points.js';

export function createBackground(uniforms, uAspect) {
  const group = new Group();
  const backdrop = new Mesh(new PlaneGeometry(2, 2), new ShaderMaterial({
    uniforms: { uAspect },
    vertexShader,
    fragmentShader,
    depthWrite: false,
  }));
  backdrop.frustumCulled = false;
  backdrop.renderOrder = 1;

  const random = seededRandom(sceneSettings.seed + 83);
  const blue = new Color(0x8eacdf);
  const white = new Color(0xd5e6fc);
  const stars = createPoints(environmentSettings.sky.stars, uniforms, () => {
    const brightness = Math.pow(random(), 6);
    const depth = 41 + random() * 62;

    return {
      x: (random() - 0.5) * depth * 1.65,
      y: 0.5 + random() * depth * 0.46,
      z: -depth,
      tint: brightness > 0.52 ? white : blue,
      size: 0.034 + brightness * 0.14,
      energy: 0.027 + brightness * 0.33,
      phase: random() * Math.PI * 2,
      rate: 0.08 + random() * 0.28,
      spark: brightness * 0.105,
    };
  });

  stars.renderOrder = -8;
  group.add(backdrop, stars);
  return group;
}
