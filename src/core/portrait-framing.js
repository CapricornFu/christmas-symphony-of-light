import { MathUtils, Vector3 } from 'three';
import { sceneSettings } from './settings.js';
import { groundArt, groundLayout, sourceSize } from '../environment/ground-decorations/settings.js';

// Project the same alpha bounds and portrait interpolation as the ground art.
// These are view-only measurements, never changes to the ground layout.
function* groundBottomPoints(aspect) {
  const portrait = MathUtils.clamp((1 - aspect) / 0.4, 0, 1);
  const groundY = sceneSettings.trunk.groundY + 0.002;
  for (const { art, wide, narrow, size, yaw } of groundLayout) {
    const { bounds: [left, top, right, bottom], foot, height: artHeight } = groundArt[art];
    const x = MathUtils.lerp(wide[0], narrow[0], portrait);
    const z = MathUtils.lerp(wide[1], narrow[1], portrait);
    const scale = artHeight * size * (1 - 0.08 * portrait) / (bottom - top);
    const y = groundY + (foot[1] - Math.min(sourceSize, bottom + 3)) * scale;
    for (const edge of [Math.max(0, left - 3), Math.min(sourceSize, right + 3)]) {
      const offset = (edge - foot[0]) * scale;
      yield new Vector3(x + Math.cos(yaw) * offset, y, z + Math.sin(yaw) * offset);
    }
  }
}

export function projectedGroundBottom(camera, height) {
  camera.updateMatrixWorld();
  let lowest = 0;
  for (const point of groundBottomPoints(camera.aspect)) {
    point.project(camera);
    lowest = Math.max(lowest, (1 - point.y) * height * 0.5);
  }
  return lowest;
}

export function portraitFrameBounds(width, height, headerBottom, safeBottom, fullscreen) {
  if (fullscreen || width / height > 5 / 6) return null;
  if (![width, height, headerBottom, safeBottom].every(Number.isFinite) || width <= 0 || height <= 0) return null;

  // Reserve two lines of blessing text, the title, motto, and their margins.
  // The header edge is measured, rather than guessing the mobile toolbar size.
  const top = Math.max(0, headerBottom) + 8;
  const bottom = height - 128 - Math.max(0, safeBottom);
  // An exceptionally short viewport cannot show everything without making the
  // artwork excessively small. In that case retain the original CSS fallback.
  if (bottom - top < Math.max(168, height * 0.35)) return null;
  return { height, top, bottom };
}

export function fitPortraitCamera(camera, bounds) {
  if (!bounds) return false;
  const { height, top, bottom } = bounds;
  camera.updateMatrixWorld();
  const focal = height / (2 * Math.tan(camera.fov * Math.PI / 360));
  const upperSlope = (height * 0.5 - top) / focal;
  const lowerSlope = (height * 0.5 - bottom) / focal;
  if (!(upperSlope > lowerSlope)) return false;
  // The star is camera-facing. Include its complete billboard at full scale.
  const star = new Vector3(0, sceneSettings.star.height, 0).applyMatrix4(camera.matrixWorldInverse);
  const lowerShift = star.y + sceneSettings.star.size * 0.5 - upperSlope * -star.z;
  let upperShift = Infinity;
  for (const point of groundBottomPoints(camera.aspect)) {
    point.applyMatrix4(camera.matrixWorldInverse);
    upperShift = Math.min(upperShift, point.y - lowerSlope * -point.z);
  }
  if (!Number.isFinite(lowerShift) || !Number.isFinite(upperShift)) return false;
  if (lowerShift <= 0 && upperShift >= 0) return false;

  // Camera-space translation leaves the camera orientation unchanged. Moving
  // back expands the usable vertical interval; move along view-up only as much
  // as needed to fit both edges. This is the minimum pull-back for these bounds.
  const pullBack = Math.max(0, (lowerShift - upperShift) / (upperSlope - lowerSlope));
  const low = lowerShift - upperSlope * pullBack;
  const high = upperShift - lowerSlope * pullBack;
  const shift = low <= high ? MathUtils.clamp(0, low, high) : (low + high) * 0.5;
  camera.position.addScaledVector(new Vector3(0, 0, 1).applyQuaternion(camera.quaternion), pullBack);
  camera.position.addScaledVector(new Vector3(0, 1, 0).applyQuaternion(camera.quaternion), shift);
  camera.updateMatrixWorld();
  return true;
}
