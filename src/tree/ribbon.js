import { AdditiveBlending, Color, DoubleSide, Group, Mesh, ShaderMaterial, Vector3 } from 'three';
import { seededRandom } from '../core/random.js';
import { sceneSettings } from '../core/settings.js';
import vertexShader from '../shaders/ribbon.vert.glsl?raw';
import fragmentShader from '../shaders/ribbon.frag.glsl?raw';
import { createPoints } from '../effects/points.js';
import { createStripGeometry } from '../effects/strip.js';
import { sampleSpiral, turn } from './spiral.js';

const { ribbon, seed } = sceneSettings;

function createRibbonMesh(uniforms) {
  const geometry = createStripGeometry(ribbon.samples, ribbon.width, sampleSpiral);
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms: {
      uTime: uniforms.uTime,
      uWidth: { value: ribbon.width },
      uSpiralProgress: uniforms.uSpiralProgress,
      uDrawing: uniforms.uDrawing,
    },
    vertexShader,
    fragmentShader,
    side: DoubleSide,
    forceSinglePass: true,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  }));
  mesh.name = 'Spiral ribbon';
  return mesh;
}

function createRibbonDust(uniforms, formation) {
  const random = seededRandom(seed + 37);
  const silver = new Color(0xc4dfff);
  const blue = new Color(0x86b6f0);
  const center = new Vector3();

  return createPoints(ribbon.dust, uniforms, () => {
    const along = 0.014 + 0.961 * Math.pow(random(), 1.38);
    sampleSpiral(along, center);
    const spread = 0.07 + 0.16 * (1 - along);
    const drift = (random() + random() - 1) * spread;
    const bright = Math.pow(random(), 3.7);

    return {
      x: center.x + drift,
      y: center.y + (random() + random() - 1) * spread * 0.74,
      z: center.z + (random() + random() - 1) * spread,
      tint: bright > 0.42 ? silver : blue,
      size: 0.010 + bright * 0.036,
      energy: 0.09 + bright * 0.88,
      phase: random() * turn,
      rate: 0.39 + random() * 1.44,
      spark: bright * 0.37,
      birth: formation.timeAtSpiral(along) + 0.055,
    };
  });
}

export function createRibbon(uniforms, formation) {
  const group = new Group();
  const dust = createRibbonDust(uniforms, formation);
  dust.name = 'Spiral dust';
  group.name = 'Spiral and dust';
  group.add(createRibbonMesh(uniforms), dust);
  return group;
}
