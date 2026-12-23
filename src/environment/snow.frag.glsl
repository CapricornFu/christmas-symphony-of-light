uniform sampler2D uSnowAtlas;
varying vec4 vSnow;
varying vec4 vPose;

void main() {
  vec2 p = vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y) * 2.0 - 1.0;
  p.y /= vPose.w;
  p = mat2(vPose.x, -vPose.y, vPose.y, vPose.x) * p;
  p.x /= vPose.z;
  float r2 = dot(p, p);
  float haze = exp(-mix(11.0, 4.8, vSnow.z) * r2) * (1.0 - smoothstep(0.50, 0.97, r2));
  float coverage = haze * 0.64;
  if (vSnow.y > 0.01 && max(abs(p.x), abs(p.y)) < 1.0) {
    vec2 tile = vec2(mod(vSnow.w, 3.0), 1.0 - floor(vSnow.w / 3.0));
    float crystal = texture2D(uSnowAtlas, (tile + p * 0.5 + 0.5) / vec2(3.0, 2.0)).a;
    coverage = mix(coverage, crystal + haze * 0.085, vSnow.y);
  }
  gl_FragColor = vec4(0.41, 0.56, 0.72, coverage * vSnow.x);
}
