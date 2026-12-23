uniform sampler2D uMap;
uniform float uBrightness;

varying vec2 vTexCoord;
varying float vVisibility;
varying float vFacing;

void main() {
  vec4 texel = texture2D(uMap, vTexCoord);
  float alpha = texel.a * vVisibility;

  #ifdef DEPTH_ONLY
  if (alpha < 0.74) discard;
  gl_FragColor = vec4(0.0);
  #else
  if (alpha < 0.001) discard;
  float canopyShade = mix(0.71, 1.0, smoothstep(-0.7, 0.64, vFacing));
  vec3 color = texel.rgb * uBrightness * canopyShade;
  float luma = dot(color, vec3(0.2126, 0.7152, 0.0722));
  color *= 0.69 / max(0.69, luma);
  gl_FragColor = vec4(color, alpha);
  #endif
}
