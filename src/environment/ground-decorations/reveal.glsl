uniform float uTime;
uniform float uGround;
uniform float uPortrait;
uniform float uFade;

float groundReveal(float start) {
  return smoothstep(start, start + uFade, uTime);
}

float groundScale() {
  return 1.0 - 0.08 * uPortrait;
}
