import { AdditiveBlending, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { sceneSettings } from '../core/settings.js';
import vertexShader from '../shaders/star.vert.glsl?raw';
import fragmentShader from '../shaders/star.frag.glsl?raw';

export function createStar(uniforms) {
  const { star } = sceneSettings;
  const material = new ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uScale: { value: 1 },
      uOpacity: { value: 1 },
      uFlare: { value: 0 },
    },
    vertexShader,
    fragmentShader,
    transparent: true,
    blending: AdditiveBlending,
    depthWrite: false,
  });

  const mesh = new Mesh(new PlaneGeometry(star.size, star.size), material);
  mesh.name = 'Faceted star';
  mesh.position.y = star.height;
  return mesh;
}
