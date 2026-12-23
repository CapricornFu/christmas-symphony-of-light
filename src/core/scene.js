import { Group, MathUtils, PerspectiveCamera, Scene } from 'three';
import { createEnvironment } from '../environment/environment.js';
import { environmentSettings } from '../environment/settings.js';
import { createFlightTrail } from '../tree/flight-trail.js';
import { createFormation, rotationAge } from '../tree/formation.js';
import { createDecorations } from '../tree/ornaments.js';
import { createTreeParticles } from '../tree/particles.js';
import { createRibbon } from '../tree/ribbon.js';
import { createStar } from '../tree/star.js';
import { createTrunk } from '../tree/trunk.js';
import { sceneSettings } from './settings.js';
import { createReplayFade } from './replay-fade.js';
import { fitPortraitCamera } from './portrait-framing.js';

export function createScene(environmentOptions) {
  const { framing, tree, formation: cues, ribbon: ribbonSettings, trunk: trunkSettings } = sceneSettings;
  const scene = new Scene();
  const framingEnvironment = environmentSettings.camera;
  const camera = new PerspectiveCamera(framing.fieldOfView, 1, 0.1, framingEnvironment.far);
  const uAspect = { value: 1 };
  const uniforms = {
    uTime: { value: 0 },
    uEnvironmentTime: { value: 0 },
    uReplayVisibility: { value: 1 },
    uPointScale: { value: 1 },
    uMaxPointSize: { value: 32 },
  };
  const applyReplayFade = createReplayFade(uniforms.uReplayVisibility);
  const spiralProgress = { value: 0 };
  const drawing = { value: 0 };
  const formation = createFormation();

  const model = new Group();
  model.name = 'Christmas tree';
  const particles = createTreeParticles(uniforms, formation);
  const ribbon = createRibbon({ ...uniforms, uSpiralProgress: spiralProgress, uDrawing: drawing }, formation);
  const ribbonGeometry = ribbon.children[0].geometry;
  const star = createStar(uniforms);
  const starUniforms = star.material.uniforms;
  const trail = createFlightTrail(uniforms, formation);
  const trunk = createTrunk(uniforms);
  const decorations = createDecorations(uniforms, formation);
  let idle = false;
  model.add(particles, ribbon, star, trail, trunk, decorations.group);
  const { group: environment, reflection, decorations: ground, reflectDecorations } =
    createEnvironment(uniforms, uAspect, model, star.position, environmentOptions);
  scene.add(environment, model);

  function resize(width, height, pixelRatio, portraitBounds = null) {
    const aspect = width / height;
    const halfAngle = camera.fov * Math.PI / 360;
    const portrait = Math.max(0, Math.min(1, (1 - aspect) / 0.4));
    const spanX = framing.spanX - portrait * framing.portraitSpanReduction;
    const span = Math.max(framingEnvironment.spanY, spanX / aspect);
    const distance = span / (2 * Math.tan(halfAngle));
    const centerY = framingEnvironment.aimY + portrait * framingEnvironment.portraitLift;

    camera.aspect = aspect;
    camera.position.set(0, centerY + distance * framing.elevation, distance);
    camera.lookAt(0, centerY, 0);
    camera.updateProjectionMatrix();
    const compactPortrait = fitPortraitCamera(camera, portraitBounds);
    uAspect.value = aspect;
    uniforms.uPointScale.value = height * pixelRatio / (2 * Math.tan(halfAngle));
    uniforms.uMaxPointSize.value = 19 * pixelRatio;
    reflection?.resize(width * pixelRatio, height * pixelRatio);
    ground?.resize(portrait);
    return compactPortrait;
  }

  function update(time, environmentTime = time, visibility = 1) {
    uniforms.uTime.value = time;
    uniforms.uEnvironmentTime.value = environmentTime;
    uniforms.uReplayVisibility.value = visibility;
    ground?.update(time);
    model.rotation.y = 0.12 + rotationAge(time) * tree.rotationSpeed;
    if (idle && time >= cues.idle) return;
    idle = time >= cues.idle;

    const forming = time >= cues.spiralStart;
    particles.visible = forming;
    ribbon.visible = forming;
    spiralProgress.value = formation.spiralAtTime(time);
    const indexCount = 6 * Math.ceil(spiralProgress.value * (ribbonSettings.samples - 1));
    if (ribbonGeometry.drawRange.count !== indexCount) ribbonGeometry.setDrawRange(0, indexCount);
    drawing.value = forming ? 1 - MathUtils.smoothstep(spiralProgress.value, 0.93, 1) : 0;

    formation.guideAt(time, star.position);
    const waking = MathUtils.smoothstep(time, 0.04, cues.flightStart * 0.76);
    const crowning = MathUtils.smoothstep(time, cues.spiralEnd, cues.crownEnd);
    starUniforms.uScale.value = MathUtils.lerp(cues.guideScale * (0.80 + 0.20 * waking), 1, crowning);
    starUniforms.uOpacity.value = waking;
    starUniforms.uFlare.value = MathUtils.smoothstep(time, cues.crownEnd - 0.26, cues.crownEnd)
      * (1 - MathUtils.smoothstep(time, cues.crownEnd, cues.crownEnd + 0.64));

    trail.visible = time >= cues.flightStart && time < cues.crownEnd + 1;
    trail.children[0].visible = time < cues.spiralStart + 0.50;
    const trunkGrowth = MathUtils.smoothstep(time, trunkSettings.revealStart, trunkSettings.revealEnd);
    trunk.visible = trunkGrowth > 0;
    trunk.scale.y = trunkGrowth;
    decorations.group.visible = time >= cues.decorationStart;
  }

  async function prepareDecorations() {
    const [ornamentTextures, groundTextures] = await Promise.all([decorations.prepare(), ground?.prepare() ?? []]);
    applyReplayFade(model);
    applyReplayFade(ground?.group);
    // The depth and color batches are attached when their source textures are ready.
    reflection?.include();
    if (ground && reflectDecorations) reflection?.include(ground.reflected);
    return [...ornamentTextures, ...groundTextures];
  }

  return { scene, camera, reflection, resize, update, prepareDecorations, completeTime: ground?.completeTime ?? cues.idle };
}
