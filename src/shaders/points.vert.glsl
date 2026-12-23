uniform float uTime;
uniform float uPointScale;
uniform float uMaxPointSize;
uniform float uRevealSeconds;

attribute vec3 aTint;
attribute float aSize;
attribute float aEnergy;
attribute float aPhase;
attribute float aRate;
attribute float aSpark;
attribute float aBirth;
attribute float aLifetime;

varying vec3 vTint;
varying float vEnergy;
varying float vSpark;
varying float vPixelSize;

void main() {
  float age = uTime - aBirth;
  if (age <= 0.0 || (aLifetime > 0.0 && age >= aLifetime)) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 1.0;
    return;
  }

  float reveal = smoothstep(0.0, uRevealSeconds, age);
  float visibility = reveal;
  vec3 point = position;
  if (aLifetime > 0.0) {
    visibility *= 1.0 - smoothstep(aLifetime * 0.22, aLifetime, age);
    vec3 drift = vec3(cos(aPhase), 0.15 + 0.45 * cos(aPhase * 2.3), sin(aPhase));
    point += drift * age * (0.085 + 0.10 * aSpark);
  } else {
    point.xz *= 1.0 + (1.0 - reveal) * 0.035;
  }

  vec4 view = modelViewMatrix * vec4(point, 1.0);
  float wave = 0.5 + 0.5 * sin(uTime * aRate + aPhase);
  float twinkle = pow(wave, 7.0) * (0.65 + 0.35 * sin(uTime * 0.77 + aPhase * 2.3));
  vTint = aTint;
  vEnergy = visibility * aEnergy * (0.74 + 0.24 * wave + (0.35 + aSpark * 0.65) * twinkle);
  vSpark = aSpark * (0.65 + twinkle * 0.35);
  vPixelSize = clamp(aSize * uPointScale / -view.z, 1.0, uMaxPointSize);
  gl_PointSize = vPixelSize;
  gl_Position = projectionMatrix * view;
}
