import { ACESFilmicToneMapping, HalfFloatType, SRGBColorSpace, UnsignedByteType, Vector2, WebGLRenderer, WebGLRenderTarget } from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { sceneSettings } from '../core/settings.js';

export function createPipeline(canvas, context, scene, camera, reflection) {
  const settings = sceneSettings.render;
  const renderer = new WebGLRenderer({ canvas, context });
  renderer.outputColorSpace = SRGBColorSpace;
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = settings.exposure;

  const supportsHDR = renderer.extensions.has('EXT_color_buffer_float');
  const target = new WebGLRenderTarget(1, 1, {
    type: supportsHDR ? HalfFloatType : UnsignedByteType,
  });
  const composer = new EffectComposer(renderer, target);
  composer.addPass(new RenderPass(scene, camera));

  if (supportsHDR) {
    composer.addPass(new UnrealBloomPass(
      new Vector2(1, 1), settings.bloomStrength, settings.bloomRadius, settings.bloomThreshold,
    ));
  }

  composer.addPass(new OutputPass());
  let lastPixelRatio = 1;

  function resize(width, height) {
    const pixelRatio = Math.min(window.devicePixelRatio || 1, settings.maxPixelRatio,
      Math.sqrt(settings.maxPixels / (width * height)));

    if (pixelRatio !== lastPixelRatio) {
      renderer.setPixelRatio(pixelRatio);
      composer.setPixelRatio(pixelRatio);
      lastPixelRatio = pixelRatio;
    }

    renderer.setSize(width, height, false);
    composer.setSize(width, height);
    return pixelRatio;
  }

  return {
    resize,
    prepare: async (textures, isCurrent) => {
      for (const [index, texture] of textures.entries()) {
        if (index > 0 && typeof globalThis.scheduler?.yield === 'function') {
          await globalThis.scheduler.yield();
        }
        if (!isCurrent()) return;
        renderer.initTexture(texture);
      }
      return renderer.compileAsync(scene, camera);
    },
    render: () => {
      reflection?.render(renderer, scene, camera);
      composer.render();
    },
  };
}
