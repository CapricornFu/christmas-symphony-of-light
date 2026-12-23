import { BufferAttribute, BufferGeometry, Vector3 } from 'three';

export function createStripGeometry(samples, width, sample) {
  const position = new Float32Array(samples * 6);
  const tangent = new Float32Array(position.length);
  const side = new Float32Array(samples * 2);
  const along = new Float32Array(side.length);
  const indices = new Uint16Array((samples - 1) * 6);
  const center = new Vector3();
  const before = new Vector3();
  const after = new Vector3();

  for (let index = 0; index < samples; index += 1) {
    const t = index / (samples - 1);
    sample(t, center);
    sample(Math.max(0, t - 0.0004), before);
    sample(Math.min(1, t + 0.0004), after).sub(before).normalize();

    const left = index * 2;
    const right = left + 1;
    center.toArray(position, left * 3);
    center.toArray(position, right * 3);
    after.toArray(tangent, left * 3);
    after.toArray(tangent, right * 3);
    side[left] = -1;
    side[right] = 1;
    along[left] = t;
    along[right] = t;

    if (index < samples - 1) {
      indices.set([left, right, left + 2, left + 2, right, right + 2], index * 6);
    }
  }

  const geometry = new BufferGeometry();
  geometry.setAttribute('position', new BufferAttribute(position, 3));
  geometry.setAttribute('aTangent', new BufferAttribute(tangent, 3));
  geometry.setAttribute('aSide', new BufferAttribute(side, 1));
  geometry.setAttribute('aAlong', new BufferAttribute(along, 1));
  geometry.setIndex(new BufferAttribute(indices, 1));
  geometry.computeBoundingSphere();
  geometry.boundingSphere.radius += width;
  return geometry;
}
