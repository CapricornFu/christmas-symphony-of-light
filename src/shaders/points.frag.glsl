varying vec3 vTint;
varying float vEnergy;
varying float vSpark;
varying float vPixelSize;

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float radius = length(p);
  float edge = 1.0 - smoothstep(0.60, 1.0, radius);
  float core = exp(-10.0 * dot(p, p));
  float halo = 0.28 * exp(-3.0 * dot(p, p));
  vec2 axes = abs(p);
  float rays = exp(-18.0 * min(axes.x, axes.y) - 3.0 * max(axes.x, axes.y));
  float intensity = (core + halo + vSpark * rays * 0.44) * edge;
  float coverage = smoothstep(1.0, 3.5, vPixelSize);
  gl_FragColor = vec4(vTint * vEnergy, mix(edge * 0.62, intensity, coverage));
}
