import { LinearMipmapLinearFilter, Matrix4, PerspectiveCamera, Plane, Vector2, Vector3, Vector4, WebGLRenderTarget } from 'three';
import { environmentSettings } from './settings.js';

const reflectedLayer = 1;

export function createReflection(tree, height, { uPointScale, uMaxPointSize }) {
  const mirror = new PerspectiveCamera();
  mirror.layers.set(reflectedLayer);
  const target = new WebGLRenderTarget(1, 1, {
    generateMipmaps: true,
    minFilter: LinearMipmapLinearFilter,
  });
  target.texture.name = 'Frozen lake tree reflection';
  const { reflectionScale, reflectionMaxWidth, reflectionMaxHeight } = environmentSettings.lake;
  const size = new Vector2(1, 1);
  const viewProjection = new Matrix4();
  const look = new Vector3();
  const clipPlane = new Plane();
  const clip = new Vector4();
  const corner = new Vector4();
  let scale = 1;

  function resize(width, height) {
    const ratio = Math.min(reflectionScale, reflectionMaxWidth / width, reflectionMaxHeight / height);
    size.set(Math.max(1, Math.round(width * ratio)), Math.max(1, Math.round(height * ratio)));
    target.setSize(size.x, size.y);
    scale = size.y / height;
  }

  function render(renderer, scene, camera) {
    camera.updateMatrixWorld();
    camera.getWorldDirection(look);
    look.y = -look.y;
    mirror.position.set(camera.position.x, 2 * height - camera.position.y, camera.position.z);
    mirror.lookAt(look.add(mirror.position));
    mirror.updateMatrixWorld();
    mirror.projectionMatrix.copy(camera.projectionMatrix);
    viewProjection.multiplyMatrices(mirror.projectionMatrix, mirror.matrixWorldInverse);

    // Oblique near plane, using the perspective method from Three.js Reflector.
    clipPlane.setComponents(0, 1, 0, -height + 0.018).applyMatrix4(mirror.matrixWorldInverse);
    clip.set(clipPlane.normal.x, clipPlane.normal.y, clipPlane.normal.z, clipPlane.constant);
    const matrix = mirror.projectionMatrix.elements;
    corner.set((Math.sign(clip.x) + matrix[8]) / matrix[0], (Math.sign(clip.y) + matrix[9]) / matrix[5],
      -1, (1 + matrix[10]) / matrix[14]);
    clip.multiplyScalar(2 / clip.dot(corner));
    matrix[2] = clip.x;
    matrix[6] = clip.y;
    matrix[10] = clip.z + 1;
    matrix[14] = clip.w;

    const previousTarget = renderer.getRenderTarget();
    const pointScale = uPointScale.value;
    const maxSize = uMaxPointSize.value;
    try {
      uPointScale.value *= scale;
      uMaxPointSize.value = Math.max(1, maxSize * scale);
      renderer.setRenderTarget(target);
      renderer.render(scene, mirror);
    } finally {
      renderer.setRenderTarget(previousTarget);
      uPointScale.value = pointScale;
      uMaxPointSize.value = maxSize;
    }
  }

  function include(root = tree) {
    root.traverse(object => object.layers.enable(reflectedLayer));
  }

  return { resize, render, include, texture: target.texture, viewProjection, size };
}
