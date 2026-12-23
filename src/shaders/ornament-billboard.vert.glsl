uniform float uTime;
uniform float uRevealSeconds;
uniform float uSway;
uniform vec2 uHook;
uniform vec4 uRect;

attribute vec3 aAnchor;
attribute vec2 aSize;
attribute vec3 aMotion;

varying vec2 vTexCoord;
varying float vVisibility;
varying float vFacing;

void main() {
  vVisibility = smoothstep(0.0, uRevealSeconds, uTime - aMotion.x);
  if (vVisibility <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  float sway = aMotion.y + uSway * sin(uTime * 0.95 + aMotion.z);
  float c = cos(sway);
  float s = sin(sway);
  vec2 offset = mat2(c, s, -s, c) * ((uv - uHook) * aSize) * mix(0.93, 1.0, vVisibility);
  vec4 anchor = modelViewMatrix * vec4(aAnchor, 1.0);
  vec3 up = viewMatrix[1].xyz;
  vec3 eye = normalize(-anchor.xyz);
  vec3 right = normalize(cross(up, eye));
  vec3 radial = normalize(mat3(modelViewMatrix) * vec3(aAnchor.x, 0.0, aAnchor.z));
  vFacing = dot(radial, eye);
  vTexCoord = mix(uRect.xy, uRect.zw, uv);
  gl_Position = projectionMatrix * vec4(anchor.xyz + right * offset.x + up * offset.y, 1.0);
}
