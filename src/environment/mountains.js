import { Group, Mesh, PlaneGeometry, ShaderMaterial } from 'three';
import { sceneSettings } from '../core/settings.js';
import { environmentSettings } from './settings.js';
import vertexShader from './mountains.vert.glsl?raw';
import fragmentShader from './mountains.frag.glsl?raw';

function hash(index, salt) {
  let value = Math.imul(index ^ salt, 0x27d4eb2d);
  value = Math.imul(value ^ (value >>> 15), 0x85ebca6b);
  return ((value ^ (value >>> 13)) >>> 0) / 4294967296;
}

function noise(x, salt) {
  const index = Math.floor(x);
  const f = x - index;
  const a = hash(index, salt);
  return a + (hash(index + 1, salt) - a) * f * f * (3 - 2 * f);
}

function ranges(layer, ground) {
  const { width, depth, stretch, height, phase } = layer;
  const geometry = new PlaneGeometry(width, stretch, 270, 32);
  geometry.rotateX(-Math.PI / 2);
  const positions = geometry.attributes.position;

  for (let index = 0; index < positions.count; index += 1) {
    const x = positions.getX(index);
    const z = positions.getZ(index);
    const fold = z - (noise(x * 0.089, phase + 7) - 0.5) * stretch * 0.47;
    const edge = Math.max(0, 1 - Math.abs(z * 2 / stretch) ** 2) ** 1.3;
    const crest = Math.exp(-Math.pow(fold / (stretch * 0.27), 2));
    const skyline = 0.27 + 0.53 * noise(x * 0.111, phase)
      + 0.28 * (1 - Math.abs(2 * noise(x * 0.32, phase + 16) - 1)) ** 2;
    const gullies = noise(x * 0.88 + z * 0.23, phase + 24)
      * noise(x * 0.31 - z * 0.51, phase + 121);
    const scree = 0.043 * noise(x * 2.5 + z * 1.41, phase + 645);
    const saddle = 1 - 0.53 * Math.exp(-((x / 11) ** 2));
    const y = height * (crest * skyline * saddle + 0.14 * gullies + scree) * edge;
    positions.setXYZ(index, x, ground - 0.17 + y, z - depth);
  }
  geometry.computeVertexNormals();

  return new Mesh(geometry, new ShaderMaterial({
    uniforms: { uGround: { value: ground }, uSnowline: { value: layer.snowline }, uHaze: { value: layer.haze } },
    vertexShader,
    fragmentShader,
  }));
}

export function createMountains() {
  const group = new Group();
  group.name = 'Snowy mountain ranges';
  for (const layer of environmentSettings.mountains) group.add(ranges(layer, sceneSettings.trunk.groundY));
  return group;
}
