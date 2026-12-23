import { AdditiveBlending, DoubleSide, Group, Mesh, PlaneGeometry, ShaderMaterial, Vector3 } from 'three';
import { environmentSettings } from './settings.js';
import vertexShader from './aurora.vert.glsl?raw';
import fragmentShader from './aurora.frag.glsl?raw';

export function createAurora(uTime) {
  const group = new Group();
  group.name = 'Aurora curtains';
  const geometry = new PlaneGeometry(2, 2, 176, 1);

  for (const { center, spread, altitude, height, depth, phase, intensity, wind, lower, upper } of environmentSettings.aurora) {
    const mesh = new Mesh(geometry, new ShaderMaterial({
      uniforms: {
        uTime, uCenter: { value: center }, uSpread: { value: spread },
        uAltitude: { value: altitude }, uHeight: { value: height }, uDepth: { value: depth },
        uPhase: { value: phase }, uIntensity: { value: intensity }, uWind: { value: wind },
        uLower: { value: new Vector3(...lower) }, uUpper: { value: new Vector3(...upper) },
      },
      vertexShader,
      fragmentShader,
      side: DoubleSide,
      blending: AdditiveBlending,
      depthWrite: false,
      transparent: true,
      forceSinglePass: true,
    }));
    mesh.frustumCulled = false;
    mesh.renderOrder = -6;
    group.add(mesh);
  }
  return group;
}
