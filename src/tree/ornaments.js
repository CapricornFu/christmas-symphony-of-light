import { Color, CylinderGeometry, Group, InstancedBufferAttribute, InstancedMesh, Object3D, ShaderMaterial, SphereGeometry } from 'three';
import { seededRandom } from '../core/random.js';
import { sceneSettings } from '../core/settings.js';
import { createPoints } from '../effects/points.js';
import { crownProfile } from './particles.js';
import { turn } from './spiral.js';
import { loadOrnamentTextures } from './ornament-assets.js';
import { createOrnamentBillboards } from './ornament-billboards.js';
import { createOrnamentLayout } from './ornament-layout.js';
import vertexShader from '../shaders/tree-surface.vert.glsl?raw';
import fragmentShader from '../shaders/ornament.frag.glsl?raw';

const { decorations, formation, tree, seed } = sceneSettings;
const goldenAngle = Math.PI * (3 - Math.sqrt(5));

function decorationBirth(random, height) {
  const available = formation.idle - formation.decorationStart - decorations.reveal;
  return formation.decorationStart + available * (0.30 * height + 0.70 * random());
}

function makeBaubleBatch(name, geometry, items, uTime, polish, caps = false) {
  const material = new ShaderMaterial({
    uniforms: { uTime, uPolish: { value: polish }, uRevealSeconds: { value: decorations.reveal } },
    vertexShader,
    fragmentShader,
  });
  const mesh = new InstancedMesh(geometry, material, items.length);
  const transform = new Object3D();
  const births = new Float32Array(items.length);
  const capTint = new Color(decorations.capsTint);

  items.forEach(({ anchor, height, tilt, kind, birth }, index) => {
    const size = height * 0.5;
    transform.position.copy(anchor);
    transform.position.y -= size * 0.87;
    transform.rotation.set(tilt * 0.65, 0, tilt);
    transform.scale.setScalar(size);
    if (caps) {
      transform.position.y += size * 0.98;
      transform.scale.set(size * 0.32, size * 0.40, size * 0.32);
    }
    transform.updateMatrix();
    mesh.setMatrixAt(index, transform.matrix);
    mesh.setColorAt(index, caps ? capTint : new Color(decorations[kind].tint));
    births[index] = birth;
  });

  geometry.setAttribute('aBirth', new InstancedBufferAttribute(births, 1));
  mesh.computeBoundingSphere();
  mesh.name = name;
  return mesh;
}

function makeLights(uniforms, random) {
  const tint = new Color(decorations.lights.tint);
  const lights = createPoints(decorations.lights.count, uniforms, (index) => {
    const height = 0.07 + 0.84 * ((index * 5) % 11 + random()) / 11;
    const angle = index * goldenAngle + random() * 0.47;
    const radius = crownProfile(height, angle) * (0.94 + 0.10 * random());
    return {
      x: radius * Math.cos(angle), y: height * tree.height, z: radius * Math.sin(angle),
      tint,
      size: 0.017 + 0.022 * random(),
      energy: 0.29 + 0.31 * random(),
      phase: random() * turn,
      rate: 0.38 + random() * 0.85,
      spark: 0.13,
      birth: decorationBirth(random, height),
    };
  }, decorations.reveal);
  lights.name = 'Warm pin lights';
  return lights;
}

export function createDecorations(uniforms, path) {
  const items = createOrnamentLayout(path);
  const balls = items.filter(({ kind }) => kind === 'ruby' || kind === 'champagne');
  const { uTime } = uniforms;
  const group = new Group();
  group.name = 'Christmas decorations';
  group.add(
    makeBaubleBatch('Glass baubles', new SphereGeometry(1, 18, 12), balls, uTime, 0.58),
    makeBaubleBatch('Bauble caps', new CylinderGeometry(0.78, 1, 1, 9), balls, uTime, 0.39, true),
    makeLights(uniforms, seededRandom(seed + 214)),
  );

  let ready;
  function prepare() {
    ready ??= loadOrnamentTextures().then(textures => {
      for (const [kind, texture] of textures) {
        group.add(createOrnamentBillboards(kind, items.filter(item => item.kind === kind), texture, uTime));
      }
      return [...textures.values()];
    });
    return ready;
  }

  return { group, prepare };
}
