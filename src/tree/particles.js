import { Color, MathUtils } from 'three';
import { seededRandom } from '../core/random.js';
import { sceneSettings } from '../core/settings.js';
import { createPoints } from '../effects/points.js';

const { tree, seed } = sceneSettings;
const tau = Math.PI * 2;

function radiusAt(height) {
  return tree.radius * Math.pow(1 - height, 0.93) * (1.01 + 0.042 * Math.sin(height * 10));
}

export function crownProfile(height, azimuth) {
  const tierPhase = height * tree.tiers * tau + 0.58 * Math.sin(3 * azimuth + height * 10);
  const tierEdge = Math.pow(0.5 + 0.5 * Math.cos(tierPhase), 2.4);
  const branchTips = 0.033 * Math.sin(11 * azimuth - height * 17) + 0.026 * Math.cos(17 * azimuth + height * 10);
  return radiusAt(height) * (0.80 + 0.20 * tierEdge + branchTips);
}

function makeBranches(random) {
  const branches = [];
  for (let tier = 0; tier < 9; tier += 1) {
    const count = 19 - tier;
    for (let index = 0; index < count; index += 1) {
      const height = (tier + 0.25 + random() * 0.42) / 9;
      branches.push({
        azimuth: (index + random() * 0.83) / count * tau + tier * 2.39,
        height,
        length: 0.74 + random() * 0.29,
        bend: (random() - 0.5) * 0.56,
        droop: 0.15 + random() * 0.22,
        spread: 0.09 + random() * 0.12,
      });
    }
  }
  return branches;
}

function sampleBranch(branch, random) {
  const along = Math.pow(random(), 0.65);
  const jitter = (random() + random() - 1) * branch.spread * (1.15 - 0.72 * along);
  const azimuth = branch.azimuth + branch.bend * along * along + jitter * 1.8;
  const radius = radiusAt(branch.height) * branch.length * (0.22 + 0.74 * along + jitter * 0.59);
  const y = branch.height * tree.height + branch.droop * (1 - along * along) + jitter * 0.69;
  return { x: radius * Math.cos(azimuth), y, z: radius * Math.sin(azimuth), surface: along };
}

function sampleCrown(random) {
  const height = 0.013 + 0.982 * (1 - Math.pow(1 - random(), 0.73));
  const azimuth = random() * tau;
  const outer = random() < 0.63;
  const fullness = outer ? 0.65 + 0.40 * Math.pow(random(), 0.55) : 0.10 + 0.68 * Math.sqrt(random());
  const radius = crownProfile(height, azimuth) * fullness;
  const y = height * tree.height + (random() - 0.5) * 0.11;
  return { x: radius * Math.cos(azimuth), y, z: radius * Math.sin(azimuth), surface: fullness };
}

export function createTreeParticles(uniforms, formation) {
  const random = seededRandom(seed);
  const palette = tree.palette.map((value) => new Color(value));
  const branches = makeBranches(random);
  const points = createPoints(tree.particles + tree.glints, uniforms, (index) => {
    const glint = index >= tree.particles;
    const onBranch = !glint && random() < 0.38;
    const branch = onBranch ? branches[Math.floor(random() * branches.length)] : null;
    const point = branch ? sampleBranch(branch, random) : sampleCrown(random);
    const tierLight = 0.5 + 0.5 * Math.sin(point.y * 16.3 + point.x * 2.8 + point.z * 3.1);
    const light = Math.pow(random(), 2.35);
    const tint = palette[Math.min(3, Math.floor(random() * 3.8 + light * 0.3))];

    const sample = {
      ...point,
      tint,
      size: glint ? 0.029 + 0.073 * Math.pow(random(), 2.2) : 0.008 + 0.025 * Math.pow(random(), 1.25),
      energy: glint ? 0.41 + 1.87 * light : (0.10 + 0.72 * light) * MathUtils.lerp(0.65, 1.12, point.surface) * (0.72 + 0.34 * tierLight),
      phase: random() * tau,
      rate: 0.36 + random() * 1.72,
      spark: glint ? 0.3 + 0.7 * random() : 0,
    };
    sample.birth = formation.depositAt(sample);
    return sample;
  }, sceneSettings.formation.particleReveal);

  points.name = 'Tree needles and glints';
  return points;
}
