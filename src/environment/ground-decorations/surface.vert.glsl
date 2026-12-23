in vec4 aLayout;
in vec4 aShape;
in vec4 aRegion;
in vec4 aLook;

out vec2 vUv;
out float vVisibility;
out float vLight;
flat out float vLayer;

void main() {
  vVisibility = groundReveal(aLook.z);
  vLight = aLook.y;
  vLayer = aLook.w;
  vUv = mix(aRegion.xy, aRegion.zw, uv);
  if (vVisibility <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }
  vec2 anchor = mix(aLayout.xy, aLayout.zw, uPortrait);
  vec2 offset = (uv - aShape.zw) * aShape.xy * groundScale() * mix(0.95, 1.0, vVisibility);
  vec3 foot = vec3(anchor.x, uGround + 0.002, anchor.y);
  vec3 point = foot + vec3(cos(aLook.x) * offset.x, offset.y, sin(aLook.x) * offset.x);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(point, 1.0);
}
