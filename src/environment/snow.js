import { AdditiveBlending, BufferAttribute, BufferGeometry, MathUtils, Points, ShaderMaterial } from 'three';
import { seededRandom } from '../core/random.js';
import { sceneSettings } from '../core/settings.js';
import { createSnowAtlas, snowShapeCount } from './snow-atlas.js';
import { environmentSettings } from './settings.js';
import vertexShader from './snow.vert.glsl?raw';
import fragmentShader from './snow.frag.glsl?raw';

export function createSnow({ uTime, uPointScale, uMaxPointSize }) {
  const populations = Object.entries(environmentSettings.snow);
  const count = populations.reduce((total, [, batch]) => total + batch.count, 0);
  const origin = new Float32Array(count * 3);
  const route = new Float32Array(count * 4);
  const flake = new Float32Array(count * 4);
  const clock = new Float32Array(count * 2);
  const random = seededRandom(sceneSettings.seed + 8203);
  const range = limits => MathUtils.lerp(...limits, random());
  let index = 0;

  for (const [type, batch] of populations) {
    for (let member = 0; member < batch.count; member += 1) {
      const height = range(batch.height);
      const phase = random() * 2 * Math.PI;
      let z = range(batch.z);
      let x, dx, dz, duration, rest;
      if (type === 'settle') {
        x = range(batch.x);
        if (Math.hypot(x, z) < 0.85) x += x < 0 ? -0.85 : 0.85;
        dx = range([-1.9, 1.9]);
        dz = range([-1.25, 1.25]);
        x -= dx;
        z -= dz;
        duration = height / range(batch.speed);
        rest = range(batch.rest);
      } else {
        x = (random() - 0.5) * batch.width;
        dx = range([-3, 3]);
        if (type === 'approach') dx -= x * 0.56;
        if (type === 'recede') dx += Math.sign(x) * 2.5;
        dz = batch.endZ ? range(batch.endZ) - z : range([-2.1, 2.1]);
        duration = range(batch.duration);
        rest = 0;
      }
      origin.set([x, height, z], 3 * index);
      route.set([dx, dz, duration, rest], 4 * index);
      flake.set([range(batch.size), range(batch.opacity), phase, Math.floor(random() * snowShapeCount)], 4 * index);
      clock.set([random() * (duration + rest), range([-0.48, 0.48])], 2 * index);
      index += 1;
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(origin, 3));
  geometry.setAttribute('aRoute', new BufferAttribute(route, 4));
  geometry.setAttribute('aFlake', new BufferAttribute(flake, 4));
  geometry.setAttribute('aClock', new BufferAttribute(clock, 2));

  const snow = new Points(geometry, new ShaderMaterial({
    uniforms: { uTime, uPointScale, uMaxPointSize, uGround: { value: sceneSettings.trunk.groundY },
      uSnowAtlas: { value: createSnowAtlas() } },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  }));
  snow.name = 'Airborne ice crystals';
  snow.frustumCulled = false;
  snow.renderOrder = 8;
  return snow;
}
