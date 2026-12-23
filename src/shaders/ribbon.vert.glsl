uniform float uWidth;

attribute vec3 aTangent;
attribute float aSide;
attribute float aAlong;

varying float vAlong;
varying float vSide;
varying float vFacing;

void main() {
  vec4 center = modelViewMatrix * vec4(position, 1.0);
  vec3 tangent = normalize(mat3(modelViewMatrix) * aTangent);
  vec3 eye = normalize(-center.xyz);
  vec3 across = normalize(cross(tangent, eye) + vec3(0.00001, 0.0, 0.0));
  vec3 radial = normalize(mat3(modelViewMatrix) * vec3(position.x, 0.0, position.z));
  float width = uWidth * (0.57 + 0.43 * (1.0 - aAlong));
  vAlong = aAlong;
  vSide = aSide;
  vFacing = dot(eye, radial);
  gl_Position = projectionMatrix * vec4(center.xyz + across * aSide * width, 1.0);
}
