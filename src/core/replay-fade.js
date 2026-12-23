import { GLSL3 } from 'three';

export function createReplayFade(visibility) {
  const configured = new WeakSet();

  return root => root?.traverse(({ material }) => {
    if (!material?.isShaderMaterial || configured.has(material)) return;
    configured.add(material);

    // Keep cutout depth and opaque surfaces in their original render queues.
    const output = material.glslVersion === GLSL3 ? 'outColor' : 'gl_FragColor';
    const fade = material.transparent ? `${output}.a *= uReplayVisibility;` : `
      if (uReplayVisibility < 1.0) {
        float threshold = fract(52.9829189 * fract(dot(floor(gl_FragCoord.xy), vec2(0.06711056, 0.00583715))));
        if (threshold >= uReplayVisibility) discard;
      }`;
    material.uniforms.uReplayVisibility = visibility;
    material.fragmentShader = `
      uniform float uReplayVisibility;
      #define main renderSceneMaterial
      ${material.fragmentShader}
      #undef main
      void main() {
        ${material.transparent ? '' : fade}
        renderSceneMaterial();
        ${material.transparent ? fade : ''}
      }
    `;
  });
}
