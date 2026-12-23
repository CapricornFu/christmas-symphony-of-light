uniform float uTime;
uniform float uSpiralProgress;
uniform float uDrawing;

varying float vAlong;
varying float vSide;
varying float vFacing;

void main() {
  float ageAlong = uSpiralProgress - vAlong;
  if (ageAlong < 0.0) discard;
  float spread = abs(vSide);
  float core = exp(-25.0 * spread * spread);
  float skirt = exp(-5.0 * spread * spread) * 0.28;
  float edge = 1.0 - smoothstep(0.63, 1.0, spread);
  float ends = smoothstep(0.0, 0.045, vAlong) * (1.0 - smoothstep(0.93, 1.0, vAlong));
  float facing = smoothstep(-0.62, 0.92, vFacing);
  float ripple = 0.83 + 0.10 * sin(vAlong * 94.0 - uTime * 1.42) + 0.07 * sin(vAlong * 31.0 + uTime * 0.49);
  float head = uDrawing * (1.0 - smoothstep(0.0, 0.026, ageAlong));
  vec3 silver = mix(vec3(0.30, 0.55, 0.91), vec3(0.73, 0.87, 1.0), core);
  gl_FragColor = vec4(silver * ripple * (0.18 + 1.59 * facing + 0.82 * head), (core + skirt) * edge * max(ends, 0.42 * head));
}
