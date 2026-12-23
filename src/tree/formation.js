import { CubicBezierCurve3, MathUtils, Vector3 } from 'three';
import { sceneSettings } from '../core/settings.js';
import { sampleSpiral, spiralAngle, turn } from './spiral.js';

const { formation: cues, ribbon, star } = sceneSettings;
const clampUnit = (value) => MathUtils.clamp(value, 0, 1);
const smooth = (value) => value * value * (3 - 2 * value);
const pace = (value) => 0.24 * value + 0.76 * smooth(value);

function fractionalIndex(values, value) {
  let low = 0;
  let high = values.length - 1;
  if (value <= values[low]) return low;
  if (value >= values[high]) return high;

  while (high - low > 1) {
    const middle = (high + low) >> 1;
    if (values[middle] <= value) low = middle;
    else high = middle;
  }

  return low + (value - values[low]) / (values[high] - values[low]);
}

function invertPace(value) {
  let low = 0;
  let high = 1;
  for (let step = 0; step < 18; step += 1) {
    const middle = (low + high) * 0.5;
    if (pace(middle) < value) low = middle;
    else high = middle;
  }
  return (low + high) * 0.5;
}

export function createFormation() {
  const steps = ribbon.samples - 1;
  const travel = new Float64Array(steps + 1);
  const heights = new Float64Array(steps + 1);
  const angles = new Float64Array(steps + 1);
  const arrival = new Float64Array(steps + 1);
  const positions = new Float32Array((steps + 1) * 3);
  const previous = sampleSpiral(0, new Vector3());
  const point = new Vector3();
  const duration = cues.spiralEnd - cues.spiralStart;

  for (let index = 0; index <= steps; index += 1) {
    const along = index / steps;
    sampleSpiral(along, point).toArray(positions, index * 3);
    // A minimum cost per turn keeps the narrow top from accelerating abruptly.
    if (index > 0) travel[index] = travel[index - 1] + previous.distanceTo(point) + 20 / steps;
    heights[index] = point.y;
    angles[index] = spiralAngle(along);
    previous.copy(point);
  }

  const distance = travel[steps];
  for (let index = 1; index < steps; index += 1) arrival[index] = invertPace(travel[index] / distance);
  arrival[steps] = 1;

  const start = new Vector3(...cues.guideStart);
  const turnPoint = new Vector3(...cues.guideTurn);
  const tangent = new Vector3(0.02, -0.086, 0.68);
  const foot = new Vector3().fromArray(positions);
  const entryTangent = sampleSpiral(0.001, new Vector3()).sub(foot).normalize();
  const approach = new CubicBezierCurve3(start, new Vector3(-1.17, 1.08, -0.21),
    turnPoint.clone().sub(tangent), turnPoint);
  const landing = new CubicBezierCurve3(turnPoint, turnPoint.clone().add(tangent),
    foot.clone().addScaledVector(entryTangent, -1.35), foot);
  const tip = new Vector3().fromArray(positions, steps * 3);
  const crown = new Vector3(0, star.height, 0);
  const crownPath = new CubicBezierCurve3(tip, tip.clone().add(new Vector3(0, 0.13, 0)),
    crown.clone().add(new Vector3(0, -0.11, 0)), crown);

  function spiralAtTime(time) {
    const normalized = clampUnit((time - cues.spiralStart) / duration);
    return fractionalIndex(arrival, normalized) / steps;
  }

  function timeAtSpiral(along) {
    const sample = clampUnit(along) * steps;
    const low = Math.min(Math.floor(sample), steps - 1);
    return cues.spiralStart + duration * MathUtils.lerp(arrival[low], arrival[low + 1], sample - low);
  }

  function pointOnRibbon(along, target) {
    const sample = clampUnit(along) * steps;
    const index = Math.min(Math.floor(sample), steps - 1) * 3;
    const weight = sample - index / 3;
    return target.set(
      MathUtils.lerp(positions[index], positions[index + 3], weight),
      MathUtils.lerp(positions[index + 1], positions[index + 4], weight),
      MathUtils.lerp(positions[index + 2], positions[index + 5], weight),
    );
  }

  function guideAt(time, target) {
    if (time < cues.flightStart) {
      target.copy(start);
      target.y -= cues.wakeRise * (1 - smooth(clampUnit(time / cues.flightStart)));
      return target;
    }

    if (time < cues.spiralStart) {
      const flight = (time - cues.flightStart) / (cues.spiralStart - cues.flightStart);
      const arc = 2 * flight * flight * (2 - flight);
      return arc < 1 ? approach.getPoint(arc, target) : landing.getPoint(arc - 1, target);
    }

    if (time <= cues.spiralEnd) return pointOnRibbon(spiralAtTime(time), target);
    if (time < cues.crownEnd) return crownPath.getPoint(smooth((time - cues.spiralEnd) / (cues.crownEnd - cues.spiralEnd)), target);
    return target.copy(crown);
  }

  function depositAt({ x, y, z, surface, phase }) {
    const level = fractionalIndex(heights, y - cues.particleRiseLead) / steps;
    const angle = spiralAngle(level);
    const sweep = MathUtils.euclideanModulo(Math.atan2(z, x) - angle, turn);
    const depositAngle = angle + sweep * MathUtils.lerp(0.30, 0.96, clampUnit(surface));
    const localProgress = fractionalIndex(angles, depositAngle) / steps;
    return timeAtSpiral(localProgress) + 0.035 + 0.17 * (0.5 + 0.5 * Math.sin(phase * 2.31));
  }

  return { guideAt, spiralAtTime, timeAtSpiral, depositAt };
}

export function rotationAge(time) {
  const age = Math.max(0, time - cues.spiralStart);
  const ramp = clampUnit(age / cues.rotationRamp);
  return cues.rotationRamp * ramp ** 3 * (1 - 0.5 * ramp) + Math.max(0, age - cues.rotationRamp);
}
