import { DataArrayTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from 'three';
import { groundArt, sourceSize } from './settings.js';

async function decode(file, signal) {
  const url = new URL(`${import.meta.env.BASE_URL}assets/${file}`, document.baseURI);
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const blob = await response.blob();
  signal.throwIfAborted();

  const bitmap = createImageBitmap(blob, { premultiplyAlpha: 'none' });
  let cancel;
  try {
    return await Promise.race([bitmap, new Promise((_, reject) => {
      cancel = () => {
        bitmap.then(image => image.close(), () => {});
        reject(signal.reason);
      };
      signal.addEventListener('abort', cancel, { once: true });
    })]);
  } finally {
    signal.removeEventListener('abort', cancel);
  }
}

export async function loadGroundTexture() {
  const entries = Object.entries(groundArt);
  const pixelsPerLayer = sourceSize * sourceSize * 4;
  const pixels = new Uint8Array(pixelsPerLayer * entries.length);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = sourceSize;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Ground texture canvas is unavailable.');
  const layers = new Map();

  await Promise.all(entries.map(async ([name, { file }], layer) => {
    try {
      const bitmap = await decode(file, AbortSignal.timeout(60_000));
      try {
        if (bitmap.width !== sourceSize || bitmap.height !== sourceSize) {
          throw new Error(`Unexpected dimensions ${bitmap.width} × ${bitmap.height}`);
        }
        context.clearRect(0, 0, sourceSize, sourceSize);
        context.drawImage(bitmap, 0, 0);
        pixels.set(context.getImageData(0, 0, sourceSize, sourceSize).data, pixelsPerLayer * layer);
        layers.set(name, layer);
      } finally {
        bitmap.close();
      }
    } catch (error) {
      console.warn(`Could not load required ground decoration ${file}.`, error);
    }
  }));
  canvas.width = canvas.height = 1;
  if (layers.size !== entries.length) throw new Error('Required ground texture layers are incomplete.');

  const texture = new DataArrayTexture(pixels, sourceSize, sourceSize, entries.length);
  texture.name = 'Ground decorations — eight source layers';
  texture.colorSpace = SRGBColorSpace;
  texture.magFilter = LinearFilter;
  texture.minFilter = LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.needsUpdate = true;
  return { texture, layers };
}
