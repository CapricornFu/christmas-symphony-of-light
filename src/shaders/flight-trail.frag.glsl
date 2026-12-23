uniform float uTime;
uniform float uFlightStart;
uniform float uFlightDuration;

varying float vAlong;
varying float vSide;

void main() {
  float age = uTime - (uFlightStart + uFlightDuration * vAlong);
  if (age < 0.0 || age > 0.50) discard;
  float x = abs(vSide);
  float core = exp(-24.0 * x * x);
  float skirt = 0.24 * exp(-6.0 * x * x);
  float ageFade = 1.0 - smoothstep(0.025, 0.50, age);
  float edge = 1.0 - smoothstep(0.61, 1.0, x);
  float fadeIn = smoothstep(0.0, 0.12, vAlong);
  vec3 tint = mix(vec3(0.15, 0.40, 0.85), vec3(0.54, 0.76, 1.0), core);
  gl_FragColor = vec4(tint, (core + skirt) * edge * ageFade * fadeIn);
}
