import { useEffect, useRef } from 'react';
import { type Day, daysInMonth, toDay } from './calendar';

const CELL = 5;
const WIDTH = CELL * 12;
const HEIGHT = CELL * 31;

/** The Year Grid at a glance. Flat colour, because marker strokes blur at this size. */
export function MiniYear({ year, colorOf }: { year: number; colorOf: (day: Day) => string | undefined }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = ref.current!;
    const scale = window.devicePixelRatio || 1;
    el.width = Math.round((WIDTH + 1) * scale);
    el.height = Math.round((HEIGHT + 1) * scale);
    const ctx = el.getContext('2d')!;
    ctx.scale(scale, scale);
    ctx.translate(0.5, 0.5);
    ctx.lineWidth = 0.5;
    ctx.strokeStyle = '#cfc5b3';
    for (let m = 1; m <= 12; m++) {
      for (let d = 1; d <= daysInMonth(year, m); d++) {
        const x = (m - 1) * CELL;
        const y = (d - 1) * CELL;
        const color = colorOf(toDay(year, m, d));
        if (color) {
          ctx.fillStyle = color;
          ctx.fillRect(x, y, CELL, CELL);
        }
        ctx.strokeRect(x, y, CELL, CELL);
      }
    }
  }, [year, colorOf]);

  return <canvas ref={ref} className="mini-year" style={{ width: WIDTH + 1, height: HEIGHT + 1 }} aria-hidden="true" />;
}
