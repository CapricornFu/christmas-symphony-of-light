import { sceneSettings } from '../../core/settings.js';

export const sourceSize = 1254;
export const groundStart = sceneSettings.formation.idle;
export const groundFade = 0.86;

// Bounds are alpha-12 bounds in source pixels, with exclusive right and bottom edges.
// Each foot is a support point on the original picture, also in source pixels.
export const groundArt = {
  sapphire: { file: 'gifts/sapphire-blue-gift.png', bounds: [68, 38, 1193, 1227], foot: [481, 1225],
    height: 0.54, light: 0.72, shadow: [0.58, 0.31] },
  ruby: { file: 'gifts/ruby-red-gift.png', bounds: [71, 17, 1184, 1245], foot: [443, 1243],
    height: 0.47, light: 0.64, shadow: [0.58, 0.28] },
  pearl: { file: 'gifts/pearl-white-gift.png', bounds: [6, 164, 1252, 1131], foot: [333, 1129],
    height: 0.34, light: 0.59, shadow: [0.52, 0.26] },
  emerald: { file: 'gifts/emerald-green-gift.png', bounds: [197, 14, 1056, 1240], foot: [490, 1238],
    height: 0.56, light: 0.68, shadow: [0.62, 0.29] },
  house: { file: 'ground-decorations/gingerbread-house.png', bounds: [33, 13, 1221, 1249], foot: [815, 1246],
    height: 0.88, light: 0.67, shadow: [0.59, 0.39] },
  snowman: { file: 'ground-decorations/miniature-snowman.png', bounds: [238, 18, 981, 1238], foot: [631, 1235],
    height: 0.74, light: 0.61, shadow: [0.61, 0.30] },
  deer: { file: 'ground-decorations/golden-reindeer.png', bounds: [243, 7, 982, 1243], foot: [466, 1241],
    height: 0.93, light: 0.65, shadow: [0.55, 0.35],
    hooves: [[347, 1157], [466, 1241], [709, 1043], [934, 1116]] },
  cane: { file: 'ground-decorations/candy-cane-bundle.png', bounds: [187, 37, 1020, 1230], foot: [541, 1227],
    height: 0.48, light: 0.66, shadow: [0.34, 0.19] },
};

// Positions are x/z at the feet, in world units. Narrow positions stagger the outer accents in depth.
export const groundLayout = [
  { art: 'house', wide: [-2.29, -0.32], narrow: [-2.13, -1.32], size: 1, yaw: 0.06, delay: 0.11 },
  { art: 'sapphire', wide: [-3.13, 0.03], narrow: [-2.44, -0.39], size: 1.06, yaw: 0.12, delay: 0.33 },
  { art: 'ruby', wide: [-1.99, 1.42], narrow: [-1.63, 1.25], size: 0.95, yaw: 0.04, delay: 0.61 },
  { art: 'ruby', wide: [-3.17, 1.54], narrow: [-2.20, 1.36], size: 0.77, yaw: -0.16, delay: 0.76 },
  { art: 'pearl', wide: [-2.61, 1.75], narrow: [-2.02, 1.77], size: 0.97, yaw: 0.17, delay: 0.94 },
  { art: 'cane', wide: [-3.52, 0.96], narrow: [-1.91, 2.90], size: 0.97, yaw: -0.09, delay: 1.15 },
  { art: 'deer', wide: [2.48, -0.50], narrow: [2.22, -1.68], size: 1, yaw: -0.09, delay: 0.19 },
  { art: 'snowman', wide: [3.08, 0.26], narrow: [2.24, -0.30], size: 1, yaw: -0.10, delay: 0.36 },
  { art: 'emerald', wide: [1.74, 1.45], narrow: [1.68, 1.12], size: 0.90, yaw: -0.16, delay: 0.59 },
  { art: 'sapphire', wide: [3.10, 1.51], narrow: [2.05, 1.29], size: 0.78, yaw: -0.15, delay: 0.86 },
  { art: 'pearl', wide: [2.49, 1.76], narrow: [1.70, 1.77], size: 1.06, yaw: 0.12, delay: 1.07 },
  { art: 'cane', wide: [3.54, 1.01], narrow: [2.02, 2.75], size: 0.86, yaw: 0.15, delay: 1.39 },

  // Stagger the foreground accents around an open patch of ice beneath the trunk.
  { art: 'sapphire', wide: [-1.44, 2.18], narrow: [-1.25, 2.29], size: 0.80, yaw: 0.20, delay: 0.81 },
  { art: 'cane', wide: [-0.87, 2.67], narrow: [-0.78, 2.67], size: 0.69, yaw: -0.12, delay: 1.02 },
  { art: 'pearl', wide: [-0.55, 3.48], narrow: [-0.55, 3.52], size: 0.87, yaw: -0.21, delay: 1.36 },
  { art: 'emerald', wide: [0.58, 3.08], narrow: [0.54, 3.01], size: 0.69, yaw: 0.25, delay: 1.18 },
  { art: 'ruby', wide: [1.29, 2.56], narrow: [1.24, 2.57], size: 0.91, yaw: -0.16, delay: 0.93 },
  { art: 'ruby', wide: [-1.29, 3.25], narrow: [-1.15, 3.27], size: 0.52, yaw: 0.22, delay: 1.27 },
  { art: 'sapphire', wide: [1.05, 3.66], narrow: [0.91, 3.56], size: 0.49, yaw: -0.26, delay: 1.34 },
];

export const groundEnd = groundStart + Math.max(...groundLayout.map(item => item.delay)) + groundFade;
