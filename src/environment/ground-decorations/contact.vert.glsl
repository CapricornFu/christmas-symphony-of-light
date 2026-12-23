attribute vec4 aLayout;
attribute vec4 aSpot;
attribute vec3 aEffect;
varying vec2 vContact;
varying vec2 vEffect;

void main() {
  float visibility = groundReveal(aEffect.x);
  vEffect = vec2(aEffect.y * visibility, aEffect.z);
  vContact = uv * 2.0 - 1.0;
  vec2 anchor = mix(aLayout.xy, aLayout.zw, uPortrait);
  vec2 point = anchor + (aSpot.xy + vec2(vContact.x, -vContact.y) * aSpot.zw * 1.65) * groundScale();
  gl_Position = projectionMatrix * modelViewMatrix * vec4(point.x, uGround + 0.006, point.y, 1.0);
}
