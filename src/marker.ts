/** Opacity of the even layer of ink under the strokes. */
const WASH = 0.84;
/** Opacity of each stroke laid over the wash. */
const STROKE = 0.36;
const STROKES = 5;
/** Stroke width relative to an even split of the cell. Above 1, strokes overlap. */
const COVERAGE = 1.2;
/** How far edges wander, as a share of the cell size. */
const WOBBLE = 0.055;

/** Seeded, so the same day looks the same every time it is drawn. */
function randomFor(seed: string): () => number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
  return () => {
    h = (h + 0x6d2b79f5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Colours one cell. Ink multiplies with what is below, so grid lines show through light colours. Pass the date as the seed. */
export function paintMark(
  ctx: CanvasRenderingContext2D,
  box: { x: number; y: number; w: number; h: number },
  color: string,
  seed: string,
) {
  const random = randomFor(seed);
  const { x, y, w, h } = box;
  const wobble = Math.min(w, h) * WOBBLE;
  const jitter = () => (random() - 0.5) * 2 * wobble;

  ctx.save();
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineCap = 'butt';

  ctx.globalAlpha = WASH;
  ctx.beginPath();
  ctx.moveTo(x + jitter(), y + jitter());
  ctx.lineTo(x + w / 2, y + jitter());
  ctx.lineTo(x + w + jitter(), y + jitter());
  ctx.lineTo(x + w + jitter(), y + h / 2);
  ctx.lineTo(x + w + jitter(), y + h + jitter());
  ctx.lineTo(x + w / 2, y + h + jitter());
  ctx.lineTo(x + jitter(), y + h + jitter());
  ctx.lineTo(x + jitter(), y + h / 2);
  ctx.closePath();
  ctx.fill();

  const step = w / STROKES;
  for (let i = 0; i < STROKES; i++) {
    const at = x + step * (i + 0.5);
    ctx.globalAlpha = STROKE * (0.65 + random() * 0.35);
    ctx.lineWidth = step * COVERAGE * (0.85 + random() * 0.3);
    ctx.beginPath();
    ctx.moveTo(at + jitter() / 2, y + jitter());
    ctx.lineTo(at + jitter() / 2, y + h + jitter());
    ctx.stroke();
  }
  ctx.restore();
}
