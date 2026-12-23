import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from 'three';
import vertexShader from '../shaders/points.vert.glsl?raw';
import fragmentShader from '../shaders/points.frag.glsl?raw';

export function createPoints(count, uniforms, sample, revealSeconds = 0.42) {
  const position = new Float32Array(count * 3);
  const tint = new Float32Array(count * 3);
  const size = new Float32Array(count);
  const energy = new Float32Array(count);
  const phase = new Float32Array(count);
  const rate = new Float32Array(count);
  const spark = new Float32Array(count);
  const birth = new Float32Array(count);
  const lifetime = new Float32Array(count);

  for (let index = 0; index < count; index += 1) {
    const point = sample(index);
    const offset = index * 3;
    position.set([point.x, point.y, point.z], offset);
    tint.set([point.tint.r, point.tint.g, point.tint.b], offset);
    size[index] = point.size;
    energy[index] = point.energy;
    phase[index] = point.phase;
    rate[index] = point.rate;
    spark[index] = point.spark;
    birth[index] = point.birth ?? -2;
    lifetime[index] = point.lifetime ?? 0;
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('aTint', new BufferAttribute(tint, 3));
  geometry.setAttribute('aSize', new BufferAttribute(size, 1));
  geometry.setAttribute('aEnergy', new BufferAttribute(energy, 1));
  geometry.setAttribute('aPhase', new BufferAttribute(phase, 1));
  geometry.setAttribute('aRate', new BufferAttribute(rate, 1));
  geometry.setAttribute('aSpark', new BufferAttribute(spark, 1));
  geometry.setAttribute('aBirth', new BufferAttribute(birth, 1));
  geometry.setAttribute('aLifetime', new BufferAttribute(lifetime, 1));
  geometry.computeBoundingSphere();

  return new Points(geometry, new ShaderMaterial({
    uniforms: { ...uniforms, uRevealSeconds: { value: revealSeconds } },
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  }));
}
