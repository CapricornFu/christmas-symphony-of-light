varying vec3 vNormal;
varying vec3 vEye;
varying vec2 vUv;

#ifdef USE_INSTANCING
uniform float uTime;
uniform float uRevealSeconds;
attribute float aBirth;
varying vec3 vTint;
varying float vReveal;
varying float vFacing;
#endif

void main() {
  vec3 surfaceNormal = normal;
  vec4 point = vec4(position, 1.0);

  #ifdef USE_INSTANCING
  vReveal = smoothstep(0.0, uRevealSeconds, uTime - aBirth);
  if (vReveal <= 0.0) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    return;
  }

  mat3 basis = mat3(instanceMatrix);
  surfaceNormal /= vec3(dot(basis[0], basis[0]), dot(basis[1], basis[1]), dot(basis[2], basis[2]));
  surfaceNormal = basis * surfaceNormal;
  point = instanceMatrix * vec4(position * vReveal, 1.0);
  vTint = instanceColor;
  #endif

  vec4 view = modelViewMatrix * point;
  #ifdef USE_INSTANCING
  vec3 radial = mat3(modelViewMatrix) * vec3(instanceMatrix[3].x, 0.0, instanceMatrix[3].z);
  vFacing = dot(normalize(radial), normalize(-view.xyz));
  #endif
  vEye = -view.xyz;
  vUv = uv;
  vNormal = normalize(normalMatrix * surfaceNormal);
  gl_Position = projectionMatrix * view;
}
