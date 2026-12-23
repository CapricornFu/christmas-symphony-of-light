varying vec2 vContact;
varying vec2 vEffect;

void main() {
  float r = dot(vContact, vContact);
  float opacity = exp(-4.0 * r) * (1.0 - smoothstep(0.63, 1.0, r)) * vEffect.x;
  if (opacity < 0.0005) discard;
  vec3 tint = mix(vec3(0.002, 0.004, 0.008), vec3(0.104, 0.052, 0.022), vEffect.y);
  gl_FragColor = vec4(tint, opacity);
}
