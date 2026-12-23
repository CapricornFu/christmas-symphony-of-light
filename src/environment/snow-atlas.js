import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter } from 'three';

const tile = 96;
const columns = 3;
const rows = 2;
const tau = Math.PI * 2;

// Each motif defines one arm of a sixfold crystal.
const motifs = [
  { stem: 38, branches: [[16, 25, 9], [25, 34, 8]], nodes: [[11, 3], [38, 2]] },
  { stem: 31, branches: [[20, 27, 7]], plates: [[29, 6.5]], rings: [12, 18] },
  { stem: 40, branches: [[13, 25, 9], [25, 36, 10], [31, 39, 5]], rings: [8] },
  { stem: 35, branches: [[15, 21, 7]], plates: [[24, 8], [35, 5.5]], rings: [10] },
  { stem: 39, branches: [[12, 20, 4], [19, 28, 7], [24, 34, 10], [29, 38, 8]], nodes: [[38, 2.4]] },
  { stem: 34, branches: [[14, 24, 8], [24, 33, 5]], plates: [[33, 6]], rings: [16] },
];

export const snowShapeCount = motifs.length;

function polygon(context, points, fill = false) {
  context.beginPath();
  context.moveTo(...points[0]);
  for (const point of points.slice(1)) context.lineTo(...point);
  context.closePath();
  if (fill) context.fill();
  context.stroke();
}

export function createSnowAtlas() {
  const canvas = document.createElement('canvas');
  canvas.width = columns * tile;
  canvas.height = rows * tile;
  const context = canvas.getContext('2d');
  context.strokeStyle = '#fff';
  context.lineCap = 'round';
  context.lineJoin = 'round';

  motifs.forEach(({ stem, branches, rings = [], plates = [], nodes = [] }, index) => {
    context.save();
    context.translate((index % columns + 0.5) * tile, (Math.floor(index / columns) + 0.5) * tile);
    for (const radius of rings) {
      context.lineWidth = 2.5;
      polygon(context, Array.from({ length: 6 }, (_, arm) => {
        const angle = arm * tau / 6;
        return [Math.cos(angle) * radius, Math.sin(angle) * radius];
      }));
    }
    for (let arm = 0; arm < 6; arm += 1) {
      context.save();
      context.rotate(arm * tau / 6);
      context.lineWidth = 3.6;
      context.beginPath();
      context.moveTo(1, 0);
      context.lineTo(stem, 0);
      context.stroke();
      context.lineWidth = 2.8;
      context.beginPath();
      for (const [root, tip, spread] of branches) {
        context.moveTo(tip, -spread);
        context.lineTo(root, 0);
        context.lineTo(tip, spread);
      }
      context.stroke();
      context.lineWidth = 2.3;
      context.fillStyle = 'rgba(255, 255, 255, 0.38)';
      for (const [at, size] of plates) {
        polygon(context, [[at - size * 1.28, 0], [at, -size], [at + size, 0], [at, size]], true);
      }
      context.fillStyle = '#fff';
      for (const [at, radius] of nodes) {
        context.beginPath();
        context.arc(at, 0, radius, 0, tau);
        context.fill();
      }
      context.restore();
    }
    context.restore();
  });

  const texture = new CanvasTexture(canvas);
  texture.name = 'Six procedural ice crystals';
  texture.minFilter = LinearMipmapLinearFilter;
  texture.magFilter = LinearFilter;
  return texture;
}
