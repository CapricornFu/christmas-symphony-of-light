uniform float uTime;
uniform float uPhase;
uniform float uWind;
uniform float uIntensity;
uniform vec3 uLower;
uniform vec3 uUpper;
varying vec2 vCurtain;
varying float vFalloff;

float noise(float x) {
  float i = floor(x);
  float f = fract(x);
  vec2 key = fract(vec2(i, i + 1.0) * 0.1031 + uPhase * 0.15);
  key *= key + 33.33;
  vec2 hash = fract(key * (key + key));
  return mix(hash.x, hash.y, f * f * (3.0 - 2.0 * f));
}

void main() {
  float x = vCurtain.x;
  float h = vCurtain.y;
  float t = uTime * uWind;
  float fold = noise(x * 0.77 - t * 0.58);
  float ray = noise(x * 4.4 + fold * 1.6 + t * 0.28 + h * 0.72);
  float veil = noise(x * 0.23 + t * 0.46);
  float bottom = 0.040 + 0.075 * fold;
  float filament = smoothstep(bottom, bottom + 0.145, h)
    * exp(-3.55 * (h - bottom)) * (0.28 + 0.70 * ray * ray);
  float airy = smoothstep(0.04, 0.38, h) * (1.0 - smoothstep(0.38, 1.0, h));
  float shape = (filament + airy * (0.19 + 0.36 * veil)) * (1.0 - smoothstep(0.72, 1.0, h));
  vec3 tint = mix(uLower, uUpper, smoothstep(0.24, 0.79, h + veil * 0.14));
  float energy = clamp(shape * vFalloff * uIntensity * (0.46 + 0.54 * veil), 0.0, 1.0);
  gl_FragColor = vec4(tint, energy);
}
