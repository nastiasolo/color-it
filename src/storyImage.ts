import { type Day, MONTHS } from './calendar';
import { INK, drawYear } from './drawYear';
import { paintMark } from './marker';
import { formatDays } from './stats';

const WIDTH = 1080;
const HEIGHT = 1920;
const MARGIN = 80;
/** Instagram covers roughly this much at the top and bottom with its own buttons. */
const SAFE = 230;
const CELL = 38;
const DAY_LABELS = 46;
const MONTH_LABELS = 40;
/** Size and line height of a day count, relative to the label above it. */
const COUNT_SIZE = 0.85;
const COUNT_LINE = 1.1;
const GRID = { width: CELL * 12, height: CELL * 31 };
const FAMILY = "'Onest Variable', system-ui, sans-serif";
/** Tracker names look written by hand, as on the screens. */
const NAME_FAMILY = "'Caveat Variable', 'Onest Variable', cursive";

export interface Story {
  name: string;
  year: number;
  legend: { label: string; color: string; days: number }[];
  /** How much of the year is coloured, in words. */
  summary: string;
  colorOf: (day: Day) => string | undefined;
}

/** Breaks text into lines. A word wider than a line is split. */
function wrap(ctx: CanvasRenderingContext2D, text: string, width: number): string[] {
  const lines: string[] = [];
  let line = '';
  for (const word of text.split(/\s+/)) {
    const joined = line ? `${line} ${word}` : word;
    if (ctx.measureText(joined).width <= width) {
      line = joined;
      continue;
    }
    if (line) lines.push(line);
    line = '';
    // Spread by character, so an emoji is not cut in half.
    for (const char of word) {
      if (line && ctx.measureText(line + char).width > width) {
        lines.push(line);
        line = '';
      }
      line += char;
    }
  }
  return line ? [...lines, line] : lines;
}

/** The largest size, going down from `max`, at which `fits` accepts the layout. */
function largest<T>(max: number, min: number, layout: (size: number) => T, fits: (result: T) => boolean) {
  let size = max;
  let result = layout(size);
  while (size > min && !fits(result)) {
    size -= 2;
    result = layout(size);
  }
  return { size, result };
}

/**
 * A 1080×1920 picture of one year, laid out like a page: grid on the left, Legend on the right.
 * `withCounts` adds the number of days under each Option and the summary next to the year.
 */
export async function makeStoryImage(
  { name, year, legend, summary, colorOf }: Story,
  withCounts: boolean,
): Promise<Blob> {
  // The canvas does not wait for fonts, and each alphabet is a separate file.
  const text = [name, ...legend.map((o) => o.label), ...MONTHS, summary, '0123456789 days · Color It'].join(' ');
  await Promise.all([
    document.fonts.load(`600 30px ${NAME_FAMILY}`, name),
    ...[400, 500].map((weight) => document.fonts.load(`${weight} 30px ${FAMILY}`, text)),
  ]);

  const canvas = document.createElement('canvas');
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#fbf7ee';
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.textBaseline = 'middle';

  const title = largest(
    120,
    64,
    (size) => {
      ctx.font = `600 ${size}px ${NAME_FAMILY}`;
      return wrap(ctx, name, WIDTH - MARGIN * 2);
    },
    (lines) => lines.length <= 2,
  );
  const titleLine = title.size * 1.15;
  const titleHeight = titleLine * title.result.length;
  const total = titleHeight + 64 + 36 + MONTH_LABELS + GRID.height;
  let y = Math.max(SAFE, (HEIGHT - total) / 2);

  ctx.fillStyle = INK;
  ctx.font = `600 ${title.size}px ${NAME_FAMILY}`;
  title.result.forEach((line, i) => ctx.fillText(line, MARGIN, y + titleLine * (i + 0.5)));
  y += titleHeight;
  ctx.fillStyle = '#6f675f';
  ctx.font = `400 38px ${FAMILY}`;
  ctx.fillText(withCounts ? `${year} · ${summary}` : String(year), MARGIN, y + 32);
  y += 64 + 36;

  const gridX = MARGIN + DAY_LABELS;
  ctx.fillStyle = INK;
  ctx.font = `500 18px ${FAMILY}`;
  ctx.textAlign = 'center';
  MONTHS.forEach((m, i) => ctx.fillText(m, gridX + CELL * (i + 0.5), y + MONTH_LABELS / 2));
  y += MONTH_LABELS;
  ctx.textAlign = 'right';
  for (let d = 1; d <= 31; d++) ctx.fillText(String(d), gridX - 14, y + CELL * (d - 0.5));
  ctx.textAlign = 'left';

  ctx.save();
  ctx.translate(gridX, y);
  drawYear(ctx, { year, cell: CELL, lineWidth: 1.4, colorOf });
  ctx.restore();

  const swatch = 44;
  const legendX = gridX + GRID.width + 56;
  const labelX = legendX + swatch + 20;
  const labels = largest(
    32,
    18,
    (size) => {
      ctx.font = `400 ${size}px ${FAMILY}`;
      return legend.map((o) => {
        const lines = wrap(ctx, o.label, WIDTH - MARGIN - labelX);
        const count = withCounts ? size * COUNT_LINE : 0;
        return { ...o, lines, height: Math.max(swatch, lines.length * size * 1.25 + count) + size };
      });
    },
    (rows) => rows.reduce((sum, r) => sum + r.height, 0) <= GRID.height,
  );
  const labelLine = labels.size * 1.25;
  let rowY = y;
  for (const row of labels.result) {
    ctx.strokeStyle = INK;
    ctx.lineWidth = 1.4;
    ctx.strokeRect(legendX, rowY, swatch, swatch);
    paintMark(ctx, { x: legendX, y: rowY, w: swatch, h: swatch }, row.color, row.color);
    ctx.fillStyle = INK;
    ctx.font = `400 ${labels.size}px ${FAMILY}`;
    const first = rowY + Math.max(swatch / 2, labelLine / 2);
    row.lines.forEach((line, i) => ctx.fillText(line, labelX, first + i * labelLine));
    if (withCounts) {
      ctx.fillStyle = '#6f675f';
      ctx.font = `400 ${labels.size * COUNT_SIZE}px ${FAMILY}`;
      const lastBottom = first + (row.lines.length - 0.5) * labelLine;
      ctx.fillText(formatDays(row.days), labelX, lastBottom + (labels.size * COUNT_LINE) / 2);
    }
    rowY += row.height;
  }

  ctx.fillStyle = '#6f675f';
  ctx.font = `500 28px ${FAMILY}`;
  ctx.textAlign = 'right';
  ctx.fillText('Color It', WIDTH - MARGIN, y + GRID.height + 56);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('The picture could not be made'))), 'image/png'),
  );
}

export function storyFileName(name: string, year: number): string {
  const slug = name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '');
  return `${slug || 'tracker'}-${year}.png`;
}
