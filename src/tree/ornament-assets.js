import { SRGBColorSpace, Texture } from 'three';

// Bounds and hooks are in source pixels. Counts follow the three lower turns, middle, upper.
export const ornamentArt = {
  bell: { file: 'golden-bell.png', bounds: [210, 34, 1036, 1101], hook: [622, 48], height: 0.29, counts: [2, 1, 1, 3, 1], brightness: 0.93, skirtAlong: 0.041 },
  cane: { file: 'candy-cane.png', bounds: [335, 15, 928, 1236], hook: [650, 24], height: 0.32, counts: [2, 1, 1, 3, 1], brightness: 1.00 },
  gift: { file: 'miniature-gift.png', bounds: [247, 122, 985, 1105], hook: [622, 185], height: 0.27, counts: [2, 1, 0, 2, 1], brightness: 1.19, skirtAlong: 0.069 },
  snowflake: { file: 'crystal-snowflake.png', bounds: [167, 12, 1083, 1215], hook: [625, 20], height: 0.29, counts: [1, 1, 2, 3, 3], brightness: 0.90 },
  icicle: { file: 'crystal-icicle.png', bounds: [518, 20, 727, 1223], hook: [626, 29], height: 0.34, counts: [1, 2, 1, 4, 2], brightness: 0.94 },
};

export const sourceSize = 1254;
export const uvBleedPixels = 7;

async function loadTexture(file) {
  const url = new URL(`${import.meta.env.BASE_URL}assets/ornaments/${file}`, document.baseURI);
  const response = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const resource = URL.createObjectURL(await response.blob());
  try {
    const image = new Image();
    image.src = resource;
    await image.decode();
    if (image.naturalWidth !== sourceSize || image.naturalHeight !== sourceSize) {
      throw new Error(`Unexpected size ${image.naturalWidth} × ${image.naturalHeight}`);
    }
    const texture = new Texture(image);
    texture.name = file;
    texture.colorSpace = SRGBColorSpace;
    texture.needsUpdate = true;
    return texture;
  } finally {
    URL.revokeObjectURL(resource);
  }
}

export async function loadOrnamentTextures() {
  const entries = Object.entries(ornamentArt);
  const results = await Promise.allSettled(entries.map(([, { file }]) => loadTexture(file)));
  const textures = new Map();
  results.forEach((result, index) => {
    const [kind, { file }] = entries[index];
    if (result.status === 'fulfilled') textures.set(kind, result.value);
    else console.warn(`Could not load required ornament ${file}.`, result.reason);
  });
  if (textures.size !== entries.length) throw new Error('Required ornament textures are incomplete.');
  return textures;
}
