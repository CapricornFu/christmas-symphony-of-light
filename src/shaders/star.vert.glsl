varying vec2 vUv;
uniform float uScale;

void main() {
  vUv = uv;
  vec4 center = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  gl_Position = projectionMatrix * (center + vec4(position.xy * uScale, 0.0, 0.0));
}
