uniform float uPolish;
varying vec3 vTint;
varying vec3 vNormal;
varying vec3 vEye;
varying float vReveal;
varying float vFacing;

void main() {
  vec3 normal = normalize(vNormal);
  vec3 eye = normalize(vEye);
  vec3 keyDirection = normalize(vec3(-0.55, 0.68, 0.52));
  vec3 fillDirection = normalize(vec3(0.66, -0.16, 0.64));
  float key = max(0.0, dot(normal, keyDirection));
  float fill = max(0.0, dot(normal, fillDirection));
  float rim = pow(1.0 - max(0.0, dot(normal, eye)), 2.8);
  float shine = pow(max(0.0, dot(normal, normalize(keyDirection + eye))), 27.0);
  float reflection = pow(max(0.0, dot(normal, normalize(fillDirection + eye))), 11.0);
  vec3 surface = vTint * (0.25 + 0.53 * key + 0.21 * fill + 0.13 * rim);
  vec3 sheen = vec3(0.72, 0.82, 1.0) * (shine * uPolish * 0.63 + reflection * 0.085);
  float canopyShade = 0.60 + 0.40 * smoothstep(-0.50, 0.72, vFacing);
  gl_FragColor = vec4((surface + sheen) * (0.70 + 0.30 * vReveal) * canopyShade, 1.0);
}
