uniform vec3 uTint;
varying vec3 vNormal;
varying vec3 vEye;
varying vec2 vUv;

void main() {
  // Coverage fades into the crown without leaving a transparent cap that writes depth.
  float coverage = 1.0 - smoothstep(0.57, 0.97, vUv.y);
  float grainDither = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
  if (grainDither >= coverage) discard;
  vec3 normal = normalize(vNormal);
  vec3 eye = normalize(vEye);
  float facing = max(0.0, dot(normal, eye));
  float key = max(0.0, dot(normal, normalize(vec3(-0.46, 0.54, 0.70))));
  float rim = pow(1.0 - facing, 3.2) * (0.28 + 0.72 * key);
  float warp = 0.91 * sin(18.84956 * vUv.x + vUv.y * 8.2) + 0.44 * sin(vUv.y * 22.4);
  float grain = 0.89 + 0.08 * sin(94.24778 * vUv.x + warp)
    + 0.03 * cos(194.77874 * vUv.x + vUv.y * 3.9 + warp);
  float rootShade = 0.70 + 0.30 * smoothstep(0.0, 0.35, vUv.y);
  vec3 slate = uTint * (0.40 + 0.75 * key) * grain * rootShade;
  gl_FragColor = vec4(slate + vec3(0.010, 0.017, 0.028) * rim, 1.0);
}
