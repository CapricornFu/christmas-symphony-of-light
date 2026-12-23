uniform mat4 uMirrorProjection;
varying vec3 vWorld;
varying vec4 vMirror;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vMirror = uMirrorProjection * world;
  gl_Position = projectionMatrix * viewMatrix * world;
}
