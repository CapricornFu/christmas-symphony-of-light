uniform float uTime;
uniform float uGround;
uniform float uPointScale;
uniform float uMaxPointSize;
attribute vec4 aRoute;
attribute vec4 aFlake;
attribute vec2 aClock;

varying vec4 vSnow;
varying vec4 vPose;

vec2 drift(float age, float phase) {
  return vec2(
    sin(age * 0.47 + phase) * 0.47 + sin(age * 0.26 + phase * 2.4) * 0.41,
    sin(age * 0.24 + phase * 1.83) * 0.42
  );
}

void main() {
  float flight = aRoute.z;
  float rest = aRoute.w;
  float phase = aFlake.z;
  float age = mod(uTime + aClock.x, flight + rest);
  float airAge = min(age, flight);
  float fall = airAge / flight;
  float clearance = position.y * (1.0 - fall);
  vec2 xz = position.xz + aRoute.xy * fall + drift(airAge, phase);
  float envelope = smoothstep(0.0, 0.12, fall);
  float settled = 0.0;
  if (rest > 0.0) {
    // Both flight and rest use the exact same endpoint.
    xz -= drift(flight, phase);
    settled = 1.0 - smoothstep(0.0, 0.32, clearance);
    float groundedAge = max(age - flight, 0.0);
    envelope *= (1.0 - smoothstep(rest * 0.30, rest, groundedAge))
      * mix(1.0, 0.52 + 0.11 * exp(-groundedAge * 3.8), settled);
  } else {
    envelope *= (1.0 - smoothstep(0.90, 1.0, fall)) * smoothstep(0.15, 0.6, clearance);
  }

  vec3 point = vec3(xz.x, uGround + 0.004 + clearance, xz.y);
  vec4 eye = modelViewMatrix * vec4(point, 1.0);
  float depth = -eye.z;
  if (depth <= 1.5 || envelope < 0.001) {
    gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
    gl_PointSize = 1.0;
    return;
  }

  float distanceToEye = length(eye.xyz);
  float nearFade = smoothstep(1.5, 4.1, depth);
  float light = mix(0.43, 1.0, 1.0 - smoothstep(11.0, 54.0, distanceToEye));
  float spin = phase + airAge * aClock.y + 0.29 * sin(airAge * 0.41 + phase);
  float flutter = mix(0.77 + 0.18 * cos(airAge * 0.62 + 1.6 * phase), 1.0, settled);
  float skin = clamp((cameraPosition.y - point.y) / distanceToEye, 0.11, 1.0);
  // Scene point-scale is in buffer pixels; uMaxPointSize is 19 CSS pixels at the same scale.
  gl_PointSize = clamp(aFlake.x * uPointScale / depth, 1.0, 1.50 * uMaxPointSize);
  float cssSize = gl_PointSize * 19.0 / uMaxPointSize;
  float shape = smoothstep(4.6, 13.4, cssSize) * (1.0 - smoothstep(13.0, 33.0, distanceToEye));
  shape = max(shape, settled * smoothstep(3.2, 7.5, cssSize));
  float soft = 1.0 - smoothstep(2.5, 5.3, depth);
  vSnow = vec4(aFlake.y * envelope * nearFade * light, shape * (1.0 - 0.37 * soft), soft, aFlake.w);
  // Tiny settled crystals approximate the projection of a flat patch at the surface angle.
  vPose = vec4(cos(spin), sin(spin), flutter, mix(1.0, skin, settled));
  gl_Position = projectionMatrix * eye;
}
