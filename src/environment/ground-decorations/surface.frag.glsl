uniform highp sampler2DArray uArt;
in vec2 vUv;
in float vVisibility;
in float vLight;
flat in float vLayer;

out vec4 outColor;

void main() {
  vec4 art = texture(uArt, vec3(vUv, vLayer));
  float alpha = art.a * vVisibility;
  #ifdef CUTOUT_DEPTH
  if (alpha < 0.74) discard;
  outColor = vec4(0.0);
  #else
  if (alpha < 0.018) discard;
  vec3 color = art.rgb * vLight * vec3(0.98, 1.0, 1.03);
  outColor = vec4(color, alpha);
  #endif
}
