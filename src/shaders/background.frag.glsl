uniform float uAspect;
varying vec2 vUv;

void main() {
  float x = (vUv.x - 0.5) * max(uAspect, 0.73);
  float y = vUv.y - 0.56;
  float haze = exp(-18.0 * y * y) * (0.68 + 0.32 * exp(-1.7 * x * x));
  float blue = exp(-5.5 * (x + 0.22) * (x + 0.22) - 11.0 * (y - 0.04) * (y - 0.04));
  float dither = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715)))) - 0.5;
  vec3 midnight = vec3(0.0030, 0.0046, 0.0108);
  vec3 atmosphere = vec3(0.0057, 0.0113, 0.020) * haze + vec3(0.0012, 0.0031, 0.0074) * blue;
  gl_FragColor = vec4(midnight + atmosphere + dither * 0.0011, 1.0);
}
