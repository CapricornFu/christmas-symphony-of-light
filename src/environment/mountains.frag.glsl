uniform float uGround;
uniform float uSnowline;
uniform float uHaze;
varying vec3 vWorld;
varying vec3 vNormal;
varying float vDepth;

void main() {
  vec3 n = normalize(vNormal);
  float slope = 1.0 - clamp(n.y, 0.0, 1.0);
  float exposed = max(0.0, dot(n, vec3(-0.57, 0.76, 0.31)));
  float vein = sin(vWorld.x * 6.2 + vWorld.y * 3.6 + sin(vWorld.z * 3.8)) * 0.14
    + sin(vWorld.x * 2.3 - vWorld.z * 4.0 + sin(vWorld.x * 4.1)) * 0.25;
  float altitude = vWorld.y - uGround;
  float snow = smoothstep(uSnowline - 0.41, uSnowline + 1.03, altitude + vein - slope * 3.45);
  float litSnow = snow * (0.15 + 0.85 * exposed * exposed);
  vec3 rock = vec3(0.0052, 0.0092, 0.0175) + exposed * vec3(0.0027, 0.0070, 0.011);
  vec3 color = rock + litSnow * vec3(0.038, 0.063, 0.081);
  float atShore = exp(-altitude * 1.48);
  float mist = clamp(uHaze + 0.19 * smoothstep(28.0, 100.0, vDepth) + atShore * 0.34, 0.0, 0.88);
  vec3 atmosphere = vec3(0.012, 0.025, 0.044) + atShore * vec3(0.007, 0.015, 0.021);
  gl_FragColor = vec4(mix(color, atmosphere, mist), 1.0);
}
