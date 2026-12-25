import { type Day, daysInMonth, toDay } from './calendar';
import { paintMark } from './marker';

export const INK = '#2b2724';

/** Draws the Year Grid from the current origin: 12 cells wide, 31 high, crosses on dates that don't exist. */
export function drawYear(
  ctx: CanvasRenderingContext2D,
  { year, cell, lineWidth, colorOf }: { year: number; cell: number; lineWidth: number; colorOf: (day: Day) => string | undefined },
) {
  const width = cell * 12;
  const height = cell * 31;

  ctx.strokeStyle = INK;
  ctx.lineWidth = lineWidth;
  ctx.beginPath();
  for (let c = 0; c <= 12; c++) {
    ctx.moveTo(c * cell, 0);
    ctx.lineTo(c * cell, height);
  }
  for (let r = 0; r <= 31; r++) {
    ctx.moveTo(0, r * cell);
    ctx.lineTo(width, r * cell);
  }
  for (let m = 1; m <= 12; m++) {
    for (let d = daysInMonth(year, m) + 1; d <= 31; d++) {
      const x = (m - 1) * cell;
      const y = (d - 1) * cell;
      const inset = cell * 0.2;
      ctx.moveTo(x + inset, y + inset);
      ctx.lineTo(x + cell - inset, y + cell - inset);
      ctx.moveTo(x + cell - inset, y + inset);
      ctx.lineTo(x + inset, y + cell - inset);
    }
  }
  ctx.stroke();

  for (let m = 1; m <= 12; m++) {
    for (let d = 1; d <= daysInMonth(year, m); d++) {
      const day = toDay(year, m, d);
      const color = colorOf(day);
      if (color) paintMark(ctx, { x: (m - 1) * cell, y: (d - 1) * cell, w: cell, h: cell }, color, day);
    }
  }
}
