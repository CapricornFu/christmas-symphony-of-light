import { AdditiveBlending, Color, DoubleSide, Group, Mesh, ShaderMaterial, Vector3 } from 'three';
import { seededRandom } from '../core/random.js';
import { sceneSettings } from '../core/settings.js';
import { createPoints } from '../effects/points.js';
import { createStripGeometry } from '../effects/strip.js';
import vertexShader from '../shaders/ribbon.vert.glsl?raw';
import fragmentShader from '../shaders/flight-trail.frag.glsl?raw';

const { formation: cues, seed } = sceneSettings;

export function createFlightTrail(uniforms, formation) {
  const flightDuration = cues.spiralStart - cues.flightStart;
  const trace = new Mesh(
    createStripGeometry(300, cues.trailWidth, (along, target) => formation.guideAt(cues.flightStart + along * flightDuration, target)),
    new ShaderMaterial({
      uniforms: {
        uTime: uniforms.uTime,
        uWidth: { value: cues.trailWidth },
        uFlightStart: { value: cues.flightStart },
        uFlightDuration: { value: flightDuration },
      },
      vertexShader,
      fragmentShader,
      side: DoubleSide,
      forceSinglePass: true,
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
    }),
  );

  const random = seededRandom(seed + 131);
  const bright = new Color(0xcde5ff);
  const blue = new Color(0x79a8ed);
  const center = new Vector3();
  const motes = createPoints(cues.flightDust, uniforms, (index) => {
    const fraction = (index + random()) / cues.flightDust;
    // The approach draws a denser trail, while the spiral carries its own persistent dust.
    const along = 0.52 * fraction + 0.48 * fraction ** 2;
    const birth = cues.flightStart + along * (cues.crownEnd - cues.flightStart);
    formation.guideAt(birth, center);
    const spread = 0.05 + 0.095 * random();
    const energy = 0.16 + 0.64 * random() ** 2;

    return {
      x: center.x + (random() + random() - 1) * spread,
      y: center.y + (random() + random() - 1) * spread,
      z: center.z + (random() + random() - 1) * spread,
      tint: energy > 0.56 ? bright : blue,
      size: 0.010 + 0.029 * random() ** 1.6,
      energy,
      phase: random() * Math.PI * 2,
      rate: 0.65 + random(),
      spark: random() * 0.48,
      birth,
      lifetime: 0.39 + 0.60 * random(),
    };
  }, 0.10);

  const group = new Group();
  group.name = 'Guide trail';
  group.add(trace, motes);
  return group;
}
