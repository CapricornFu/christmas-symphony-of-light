import { BufferAttribute, GLSL3, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial } from 'three';
import { sceneSettings } from '../../core/settings.js';
import { groundArt, groundEnd, groundFade, groundLayout, groundStart, sourceSize } from './settings.js';
import { loadGroundTexture } from './textures.js';
import surfaceVertex from './surface.vert.glsl?raw';
import surfaceFragment from './surface.frag.glsl?raw';
import contactVertex from './contact.vert.glsl?raw';
import contactFragment from './contact.frag.glsl?raw';
import reveal from './reveal.glsl?raw';

function quad(count, attributes) {
  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(12), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.instanceCount = count;
  for (const [name, values] of Object.entries(attributes)) {
    geometry.setAttribute(name, new InstancedBufferAttribute(Float32Array.from(values), values.length / count));
  }
  return geometry;
}

function surfaces(items, layers, texture, uniforms) {
  const positions = [], shapes = [], regions = [], looks = [];
  for (const { art, wide, narrow, size, yaw, delay } of items) {
    const { bounds, foot, height, light } = groundArt[art];
    const [left, top, right, bottom] = bounds;
    const x0 = Math.max(0, left - 3);
    const y0 = Math.max(0, top - 3);
    const x1 = Math.min(sourceSize, right + 3);
    const y1 = Math.min(sourceSize, bottom + 3);
    const scale = height * size / (bottom - top);
    positions.push(...wide, ...narrow);
    shapes.push((x1 - x0) * scale, (y1 - y0) * scale, (foot[0] - x0) / (x1 - x0), (y1 - foot[1]) / (y1 - y0));
    // A canvas row zero stays at t=0 in the array upload; sample from bottom to top.
    regions.push(x0 / sourceSize, y1 / sourceSize, x1 / sourceSize, y0 / sourceSize);
    looks.push(yaw, light, groundStart + delay, layers.get(art));
  }

  const geometry = quad(items.length, { aLayout: positions, aShape: shapes, aRegion: regions, aLook: looks });
  const common = {
    uniforms: { ...uniforms, uArt: { value: texture } },
    vertexShader: reveal + surfaceVertex,
    fragmentShader: surfaceFragment,
    glslVersion: GLSL3,
  };
  const depth = new Mesh(geometry, new ShaderMaterial({
    ...common, defines: { CUTOUT_DEPTH: 1 }, colorWrite: false,
  }));
  const color = new Mesh(geometry, new ShaderMaterial({
    ...common, transparent: true, depthWrite: false,
  }));
  depth.name = 'Ground art silhouette depth';
  color.name = 'Ground art transparent color';
  depth.frustumCulled = color.frustumCulled = false;
  color.renderOrder = 1;
  return [depth, color];
}

function contacts(items, uniforms) {
  const positions = [], spots = [], effects = [];
  for (const { art, wide, narrow, size, yaw, delay } of items) {
    const { bounds, foot, height, shadow, hooves } = groundArt[art];
    const scale = height * size / (bounds[3] - bounds[1]);
    const width = (bounds[2] - bounds[0]) * scale;
    const append = (dx, dz, rx, rz, opacity, warm = 0) => {
      positions.push(...wide, ...narrow);
      spots.push(dx, dz, rx, rz);
      effects.push(groundStart + delay, opacity, warm);
    };

    const offset = ((bounds[0] + bounds[2]) * 0.5 - foot[0]) * scale;
    append(offset, -0.07, width * shadow[0], shadow[1] * size, hooves ? 0.31 : 0.54);
    if (hooves) {
      for (const [x, y] of hooves) {
        const side = (x - foot[0]) * scale;
        const back = (foot[1] - y) * scale * 4.2;
        append(side * Math.cos(yaw), side * Math.sin(yaw) - back, 0.067, 0.106, 0.55);
      }
    }
    if (art === 'house') append(offset + 0.09, 0.36, 0.58, 0.44, 0.17, 1);
  }
  const geometry = quad(effects.length / 3, { aLayout: positions, aSpot: spots, aEffect: effects });
  const mesh = new Mesh(geometry, new ShaderMaterial({
    uniforms,
    vertexShader: reveal + contactVertex,
    fragmentShader: contactFragment,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  }));
  mesh.name = 'Ground contacts and gingerbread bounce';
  mesh.frustumCulled = false;
  mesh.renderOrder = -3;
  return mesh;
}

export function createGroundDecorations(uTime, { shadows = true } = {}) {
  const group = new Group();
  group.name = 'Christmas ground decorations';
  const reflected = new Group();
  reflected.name = 'Ground decoration art';
  group.add(reflected);
  const uniforms = { uTime, uGround: { value: sceneSettings.trunk.groundY },
    uPortrait: { value: 0 }, uFade: { value: groundFade } };
  let pending;

  async function prepare() {
    pending ??= loadGroundTexture().then(({ texture, layers }) => {
      if (!texture) return [];
      const items = groundLayout.filter(item => layers.has(item.art)).sort((a, b) => a.wide[1] - b.wide[1]);
      reflected.add(...surfaces(items, layers, texture, uniforms));
      if (shadows) group.add(contacts(items, uniforms));
      return [texture];
    });
    group.visible = true;
    return pending;
  }

  return {
    group, reflected, prepare, completeTime: groundEnd,
    resize: portrait => { uniforms.uPortrait.value = portrait; },
    update: time => { group.visible = time >= groundStart; },
  };
}
