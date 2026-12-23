import { BufferAttribute, Group, InstancedBufferAttribute, InstancedBufferGeometry, Mesh, ShaderMaterial, Vector2, Vector4 } from 'three';
import { sceneSettings } from '../core/settings.js';
import { ornamentArt, sourceSize, uvBleedPixels } from './ornament-assets.js';
import vertexShader from '../shaders/ornament-billboard.vert.glsl?raw';
import fragmentShader from '../shaders/ornament-billboard.frag.glsl?raw';

const { decorations } = sceneSettings;

export function createOrnamentBillboards(kind, items, texture, uTime) {
  const style = ornamentArt[kind];
  const [left, top, right, bottom] = style.bounds;
  const cropLeft = Math.max(0, left - uvBleedPixels);
  const cropTop = Math.max(0, top - uvBleedPixels);
  const cropRight = Math.min(sourceSize, right + uvBleedPixels);
  const cropBottom = Math.min(sourceSize, bottom + uvBleedPixels);
  const cropWidth = cropRight - cropLeft;
  const cropHeight = cropBottom - cropTop;
  const hook = new Vector2((style.hook[0] - cropLeft) / cropWidth, (cropBottom - style.hook[1]) / cropHeight);

  const geometry = new InstancedBufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(new Float32Array(12), 3));
  geometry.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
  geometry.setIndex([0, 1, 2, 0, 2, 3]);
  geometry.instanceCount = items.length;

  const anchors = new Float32Array(items.length * 3);
  const sizes = new Float32Array(items.length * 2);
  const motions = new Float32Array(items.length * 3);
  items.forEach(({ anchor, height, birth, tilt, phase }, index) => {
    anchor.toArray(anchors, index * 3);
    const unitsPerPixel = height / (bottom - top);
    sizes.set([cropWidth * unitsPerPixel, cropHeight * unitsPerPixel], index * 2);
    motions.set([birth, tilt, phase], index * 3);
  });
  geometry.setAttribute('aAnchor', new InstancedBufferAttribute(anchors, 3));
  geometry.setAttribute('aSize', new InstancedBufferAttribute(sizes, 2));
  geometry.setAttribute('aMotion', new InstancedBufferAttribute(motions, 3));

  const uniforms = {
    uTime,
    uMap: { value: texture },
    uRect: { value: new Vector4(cropLeft / sourceSize, 1 - cropBottom / sourceSize, cropRight / sourceSize, 1 - cropTop / sourceSize) },
    uHook: { value: hook },
    uRevealSeconds: { value: decorations.reveal },
    uSway: { value: decorations.sway },
    uBrightness: { value: style.brightness },
  };

  // A cutout depth pass stops rear additive particles bleeding through the solid artwork.
  // The color pass keeps the PNG's soft edges and leaves their depth unmodified.
  const depth = new Mesh(geometry, new ShaderMaterial({
    vertexShader, fragmentShader, uniforms, defines: { DEPTH_ONLY: 1 }, colorWrite: false,
  }));
  const color = new Mesh(geometry, new ShaderMaterial({
    vertexShader, fragmentShader, uniforms, transparent: true, depthWrite: false,
  }));
  depth.frustumCulled = false;
  color.frustumCulled = false;
  color.renderOrder = -1;

  const batch = new Group();
  batch.name = kind;
  depth.name = `${kind} cutout depth`;
  color.name = `${kind} soft color`;
  batch.add(depth, color);
  return batch;
}
