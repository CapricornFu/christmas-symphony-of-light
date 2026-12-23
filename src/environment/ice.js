import { DataTexture, LinearFilter, LinearMipmapLinearFilter, Mesh, PlaneGeometry, RepeatWrapping, RGBAFormat, ShaderMaterial, Vector3 } from 'three';
import { seededRandom } from '../core/random.js';
import { sceneSettings } from '../core/settings.js';
import { environmentSettings } from './settings.js';
import vertexShader from './ice.vert.glsl?raw';
import fragmentShader from './ice.frag.glsl?raw';

function iceTexture() {
  const random = seededRandom(sceneSettings.seed + 1207);
  const side = 192;
  const pixels = new Uint8Array(side * side * 4);
  const period = 24;
  const lattice = Float32Array.from({ length: period * period }, random);
  const wrap = n => ((n % period) + period) % period;

  function grain(x, y) {
    const i = Math.floor(x), j = Math.floor(y);
    const f = x - i, g = y - j;
    const u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g);
    const a = lattice[wrap(i) + period * wrap(j)];
    const b = lattice[wrap(i + 1) + period * wrap(j)];
    const c = lattice[wrap(i) + period * wrap(j + 1)];
    const d = lattice[wrap(i + 1) + period * wrap(j + 1)];
    return (a + (b - a) * u) * (1 - v) + (c + (d - c) * u) * v;
  }

  for (let j = 0; j < side; j += 1) {
    for (let i = 0; i < side; i += 1) {
      const x = i / side * period, y = j / side * period;
      const coarse = grain(x + 3.8, y + 2);
      const powder = 0.56 * grain(x * 2 - 1.4, y * 3 + 12)
        + 0.29 * grain(x * 5 + y, y * 4) + 0.15 * random();
      const stress = grain(x + 1.45 * grain(x + 9.3, y), y + 0.52 * coarse) + 0.24 * powder;
      const edge = Math.max(0, 1 - Math.abs(stress - 0.51) * 30);
      const index = 4 * (i + j * side);
      pixels[index] = Math.round(coarse * 255);
      pixels[index + 1] = Math.round(edge * powder * 255);
      pixels[index + 2] = Math.round(powder * 255);
      pixels[index + 3] = Math.round((0.69 * grain(x * 7 - y, y * 8 + 4) + 0.31 * random()) * 255);
    }
  }

  const texture = new DataTexture(pixels, side, side, RGBAFormat);
  texture.name = 'Procedural lake frost and hairline cracks';
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return texture;
}

export function createIce(uTime, guide, reflection, uAspect, uReplayVisibility) {
  const lake = environmentSettings.lake;
  const { formation, trunk } = sceneSettings;
  const mesh = new Mesh(new PlaneGeometry(lake.size, lake.size), new ShaderMaterial({
    uniforms: {
      uTime,
      uReplayVisibility,
      uAspect,
      uFrost: { value: iceTexture() },
      uReflection: { value: reflection.texture },
      uMirrorProjection: { value: reflection.viewProjection },
      uMirrorSize: { value: reflection.size },
      uReflectionStrength: { value: lake.reflectionStrength },
      uPortraitReflection: { value: lake.portraitReflectionReduction },
      uFrostScale: { value: lake.frostScale },
      uSnowThreshold: { value: lake.snowThreshold },
      uRippleStrength: { value: lake.rippleStrength },
      uGuide: { value: guide },
      uCues: { value: new Vector3(formation.spiralStart, formation.crownEnd, trunk.revealEnd) },
    },
    vertexShader,
    fragmentShader,
  }));
  mesh.name = 'Frozen lake';
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.set(0, trunk.groundY, -48);
  return mesh;
}
