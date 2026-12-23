uniform float uTime;
uniform float uReplayVisibility;
uniform float uReflectionStrength;
uniform float uAspect;
uniform float uPortraitReflection;
uniform float uFrostScale;
uniform float uSnowThreshold;
uniform float uRippleStrength;
uniform sampler2D uFrost;
uniform sampler2D uReflection;
uniform vec2 uMirrorSize;
uniform vec3 uGuide;
uniform vec3 uCues;

varying vec3 vWorld;
varying vec4 vMirror;

float pulse(float radius, float grain, float start, float speed, float opacity) {
  float age = max(0.0, uTime - start);
  float event = smoothstep(0.0, 0.15, age) * exp(-1.24 * age);
  float offset = (radius - (0.42 + age * speed) + grain * 0.16) / (0.16 + age * 0.12);
  return opacity * event * (0.73 * exp(-1.5 * offset * offset) + 0.27 * exp(-0.22 * offset * offset));
}

void main() {
  vec2 p = vWorld.xz;
  vec3 eyeRay = cameraPosition - vWorld;
  float depth = length(eyeRay);
  float grazing = 1.0 - clamp(eyeRay.y / depth, 0.0, 1.0);
  float r = length(p);
  vec3 broad = texture2D(uFrost, (p * vec2(1.0, 0.66) + vec2(5.3, -8.1)) * 0.038).rgb;
  vec2 crystalPlan = mat2(0.918, -0.397, 0.397, 0.918) * p;
  vec4 ice = texture2D(uFrost, crystalPlan * vec2(0.112, 0.102) + broad.rb * 0.12);
  float distanceFog = smoothstep(22.0, 83.0, depth);
  float shoulder = smoothstep(1.65, 5.1, abs(p.x + (broad.b - 0.5) * 2.0));
  float grain = 0.72 * broad.r + 0.18 * ice.r + 0.10 * ice.b;
  float snowLine = uSnowThreshold + 0.15 * (1.0 - shoulder);
  float dust = smoothstep(snowLine - 0.16, snowLine - 0.01, grain);
  float snow = smoothstep(snowLine - 0.045, snowLine + 0.122, grain + (ice.a - 0.5) * 0.046);
  float rootFrost = (1.0 - smoothstep(0.11, 0.36, r + (ice.r - 0.5) * 0.14)) * 0.13;
  float frost = (dust * (0.37 + 0.63 * ice.b) + rootFrost) * uFrostScale;
  float buried = 1.0 - snow;
  float cracks = ice.g * buried * (0.28 + 0.72 * broad.b) * (1.0 - distanceFog);
  vec3 slate = vec3(0.0078, 0.015, 0.0282) + (ice.b - 0.5) * vec3(0.003, 0.006, 0.010);
  slate += frost * vec3(0.010, 0.016, 0.023);
  slate += cracks * vec3(0.016, 0.028, 0.042) * smoothstep(0.06, 0.28, 1.0 - grazing);
  float granules = 0.72 * ice.b + 0.28 * ice.a;
  vec3 snowTint = mix(vec3(0.022, 0.036, 0.055), vec3(0.046, 0.065, 0.089), granules);
  slate = mix(slate, snowTint, snow);
  vec3 shore = vec3(0.015, 0.033, 0.053);
  vec3 color = mix(slate, shore, distanceFog * 0.81);

  // Diffuse sky color on the ice. The sharper tree image comes from the mirror camera.
  vec2 eastPosition = (p - vec2(10.0, -12.0)) * vec2(0.098, 0.049);
  vec2 violetPosition = (p - vec2(14.0, 2.0)) * vec2(0.086, 0.081);
  float east = exp(-dot(eastPosition, eastPosition));
  float violet = exp(-dot(violetPosition, violetPosition));
  color += (0.52 + 0.37 * buried) * (east * vec3(0.002, 0.014, 0.012) + violet * vec3(0.010, 0.002, 0.015));

  vec2 uv = vMirror.xy / vMirror.w * 0.5 + 0.5;
  vec2 fade = smoothstep(vec2(0.0), vec2(0.041), uv) * (1.0 - smoothstep(vec2(0.959), vec2(1.0), uv));
  float reflectivity = fade.x * fade.y * (1.0 - smoothstep(4.6, 12.0, r)) * buried * buried;
  if (reflectivity > 0.001) {
    float roughness = 0.54 + frost * 0.48 + snow * 1.5 + r * 0.10;
    vec2 offset = vec2(1.16, 0.36) * (0.65 + roughness) / uMirrorSize;
    uv += vec2(1.0, 0.52) * (vec2(ice.r, ice.b) - 0.5) * 0.00135;
    vec3 blurred = texture2DLodEXT(uReflection, uv, roughness).rgb * 0.50;
    blurred += texture2DLodEXT(uReflection, uv + offset, roughness).rgb * 0.25;
    blurred += texture2DLodEXT(uReflection, uv - offset, roughness).rgb * 0.25;
    // Keep the broad tree reflection behind the portrait foreground, with a soft transition toward the side groups.
    float reflectionStrength = uReflectionStrength;
    if (uAspect < 1.0) {
      float portrait = 1.0 - smoothstep(0.52, 1.0, uAspect);
      float center = 1.0 - smoothstep(1.38, 2.55, abs(p.x));
      reflectionStrength *= 1.0 - uPortraitReflection * portrait * center;
    }
    color += blurred * vec3(0.76, 0.87, 1.0) * reflectionStrength
      * reflectivity * (0.40 + 0.60 * grazing) * (1.0 - 0.31 * frost);
  }

  if (r < 13.0 && uTime > uCues.x - 0.78) {
    float contact = smoothstep(uCues.z - 0.46, uCues.z, uTime);
    color *= 1.0 - 0.51 * exp(-r * r * 28.0) * contact * uReplayVisibility;
    float approach = smoothstep(uCues.x - 0.78, uCues.x, uTime)
      * (1.0 - smoothstep(uCues.x + 0.12, uCues.x + 0.68, uTime));
    vec2 guide = p - uGuide.xz;
    float pool = exp(-dot(guide, guide) * 2.9) * approach * 0.26;
    float energy = 0.0;
    if (uTime < uCues.y + 5.0) {
      energy = pulse(r, broad.r - 0.5, uCues.x + 0.19, 1.43, 0.29)
        + pulse(r, broad.r - 0.5, uCues.y, 1.92, 0.55);
    }
    float ringOffset = (r - 2.28) * 1.64;
    float quiet = smoothstep(uCues.y, uCues.y + 2.0, uTime) * exp(-ringOffset * ringOffset)
      * (0.035 + 0.033 * sin(uTime * 0.35 - r * 2.2));
    float broken = mix(0.32, 1.0, smoothstep(0.21, 0.79, broad.r));
    color += vec3(0.048, 0.118, 0.181) * uRippleStrength * (pool + broken * (energy + quiet)) * uReplayVisibility;
  }
  gl_FragColor = vec4(color, 1.0);
}
