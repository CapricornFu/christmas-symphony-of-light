import { BufferAttribute, BufferGeometry, Color, Group, MathUtils, Mesh, ShaderMaterial, Vector3 } from 'three';
import { seededRandom } from '../core/random.js';
import { sceneSettings } from '../core/settings.js';
import { createPoints } from '../effects/points.js';
import { turn } from './spiral.js';
import vertexShader from '../shaders/tree-surface.vert.glsl?raw';
import fragmentShader from '../shaders/trunk.frag.glsl?raw';

const { trunk, seed } = sceneSettings;
const height = trunk.tipY - trunk.groundY;

function organicGeometry() {
  const sides = 32;
  const rings = 22;
  const stride = sides + 1;
  const vertices = new Float32Array((rings + 1) * stride * 3);
  const uv = new Float32Array((rings + 1) * stride * 2);
  const indices = [];

  for (let row = 0; row <= rings; row += 1) {
    const up = row / rings;
    const y = height * (up - 1);
    const leanX = 0.020 * Math.sin(up * 4.5) - 0.011 * up;
    const leanZ = 0.015 * Math.sin(up * 5.1 + 0.4) - 0.006;
    const taper = MathUtils.lerp(trunk.tipRadius, trunk.baseRadius, (1 - up) ** 0.69);
    const foot = (0.84 + 0.16 * MathUtils.smoothstep(up, 0.0, 0.084));
    const roots = 1 - MathUtils.smoothstep(up, 0.025, 0.27);

    for (let side = 0; side <= sides; side += 1) {
      const angle = turn * (side % sides) / sides;
      const ridges = 1 + 0.11 * Math.cos(3 * angle + 2.6 * up)
        + 0.059 * Math.sin(5 * angle - 3.2 * up) + 0.037 * Math.cos(7 * angle + 5.2 * up);
      const flare = 0.013 * roots * (0.4 + 0.6 * Math.cos(3 * angle - 0.53));
      const radius = (taper * ridges + flare) * foot;
      const index = row * stride + side;
      vertices.set([leanX + radius * Math.cos(angle), y, leanZ + radius * Math.sin(angle)], index * 3);
      uv.set([side / sides, up], index * 2);
      if (row < rings && side < sides) {
        indices.push(index, index + stride, index + 1, index + 1, index + stride, index + stride + 1);
      }
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(vertices, 3));
  geometry.setAttribute('uv', new BufferAttribute(uv, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  // Smooth the normal at the UV wrap without closing the taper with a visible cap.
  const normals = geometry.attributes.normal;
  const seam = new Vector3();
  const neighbor = new Vector3();
  for (let row = 0; row <= rings; row += 1) {
    const start = row * stride;
    const end = start + sides;
    seam.fromBufferAttribute(normals, start).add(neighbor.fromBufferAttribute(normals, end)).normalize();
    normals.setXYZ(start, seam.x, seam.y, seam.z);
    normals.setXYZ(end, seam.x, seam.y, seam.z);
  }
  return geometry;
}

function makeSeamDust(uniforms) {
  const random = seededRandom(seed + 322);
  const blue = new Color(0x83abd9);
  const silver = new Color(0xb5d4ee);
  const dust = createPoints(trunk.seamDust, uniforms, () => {
    const up = random() ** 0.78;
    const angle = random() * turn;
    const spread = 0.065 + 0.27 * up;
    const radius = spread * Math.sqrt(random()) * (0.79 + 0.23 * Math.cos(3 * angle + up * 7));
    return {
      x: radius * Math.cos(angle) - 0.027 * up,
      y: -0.32 + 0.37 * up + 0.027 * (random() - 0.5),
      z: radius * Math.sin(angle) + 0.015 * up,
      tint: random() > 0.72 ? silver : blue,
      size: 0.010 + 0.014 * random(),
      energy: 0.065 + 0.23 * random() ** 2,
      phase: random() * turn,
      rate: 0.45 + 0.71 * random(),
      spark: 0.07,
      birth: trunk.revealStart + 0.18 + 0.95 * random(),
    };
  }, 0.51);
  dust.name = 'Trunk seam stardust';
  return dust;
}

export function createTrunk(uniforms) {
  const material = new ShaderMaterial({
    uniforms: { uTint: { value: new Color(trunk.tint) } },
    vertexShader,
    fragmentShader,
  });
  const mesh = new Mesh(organicGeometry(), material);
  mesh.name = 'Tapered slate stem';
  const group = new Group();
  group.name = 'Stardust trunk';
  group.position.y = trunk.tipY;
  group.add(mesh, makeSeamDust(uniforms));
  return group;
}
