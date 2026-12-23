uniform float uTime;
uniform float uCenter;
uniform float uSpread;
uniform float uAltitude;
uniform float uHeight;
uniform float uDepth;
uniform float uPhase;
uniform float uWind;

varying vec2 vCurtain;
varying float vFalloff;

void main() {
  float x = uCenter + position.x * uSpread * 1.8;
  float h = uv.y;
  float t = uTime * uWind;
  float a = x * 0.151 + uPhase + t;
  float z = -uDepth + 4.3 * sin(a + 0.45 * sin(x * 0.28 - t * 0.73))
    + 2.2 * sin(0.337 * x - uPhase + t * 0.56);
  float hem = uAltitude + 1.46 * sin(a * 1.11 + 0.6)
    + 0.68 * sin(x * 0.36 + 1.9 * uPhase - 0.64 * t)
    + 0.37 * sin(x * 0.67 + uPhase + 0.72 * t);
  float envelope = (x - uCenter) / uSpread;
  float opening = smoothstep(0.5, 10.0, abs(x));
  vFalloff = exp(-1.9 * envelope * envelope) * mix(0.17, 1.0, opening)
    * (1.0 - smoothstep(1.45, 1.8, abs(envelope)));
  vCurtain = vec2(x, h);
  vec3 p = vec3(x + h * 1.25 * sin(a - 0.9), hem + h * uHeight, z - h * 2.4);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}
