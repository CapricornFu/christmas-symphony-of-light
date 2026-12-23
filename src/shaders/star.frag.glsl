uniform float uTime;
uniform float uOpacity;
uniform float uFlare;
varying vec2 vUv;

float ray(vec2 p, vec2 direction, float reach, float width) {
  float along = abs(dot(p, direction));
  float across = abs(dot(p, vec2(-direction.y, direction.x)));
  float taper = width / (1.0 + 6.0 * along);
  float line = exp(-across / taper - 2.4 * along);
  return line * (1.0 - smoothstep(reach * 0.43, reach, along));
}

void main() {
  vec2 p = (vUv - 0.5) * 2.0;
  float breath = 0.94 + 0.06 * sin(uTime * 1.10);
  p /= breath;
  float radius = length(p);

  float sector = (atan(p.x, p.y + 0.000001) + 6.28318531) / 0.62831853;
  float section = floor(sector);
  float local = fract(sector);
  float parity = mod(section, 2.0);
  float start = mix(0.231, 0.094, parity);
  float end = mix(0.094, 0.231, parity);
  float border = start * end * sin(0.62831853) / (end * sin(0.62831853 - local * 0.62831853) + start * sin(local * 0.62831853));
  float distanceToEdge = radius - border;
  float sharpness = max(fwidth(distanceToEdge), 0.003);
  float silhouette = 1.0 - smoothstep(-sharpness, sharpness, distanceToEdge);
  float outline = exp(-abs(distanceToEdge) * 65.0) * silhouette;
  float facet = mix(0.46, 1.04, smoothstep(0.10, 0.56, abs(local - parity)));
  float innerLight = exp(-32.0 * radius * radius);

  float flares = ray(p, vec2(0.0, 1.0), 0.94, 0.023) * 0.80
    + ray(p, vec2(1.0, 0.0), 0.78, 0.021) * 0.55
    + ray(p, vec2(0.7071, 0.7071), 0.64, 0.016) * 0.32
    + ray(p, vec2(-0.7071, 0.7071), 0.61, 0.016) * 0.29;
  float aura = 0.094 * exp(-8.6 * radius) + 0.11 * exp(-21.0 * radius * radius);
  vec3 ice = vec3(0.26, 0.54, 1.0) * (aura * (1.0 + 0.46 * uFlare) + flares * (0.59 + 0.18 * uFlare));
  vec3 white = vec3(0.77, 0.89, 1.0) * (silhouette * (facet + 0.36 * outline + 0.24 * innerLight) + flares * 0.56);
  float bounds = 1.0 - smoothstep(0.78, 1.0, radius);
  gl_FragColor = vec4((ice + white) * bounds * breath * uOpacity, 1.0);
}
