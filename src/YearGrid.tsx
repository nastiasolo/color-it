import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type Day, MONTHS, daysInMonth, formatDay, toDay } from './calendar';
import { paintMark } from './marker';

const LINE = '#2b2724';

interface Props {
  year: number;
  today: Day;
  colorOf: (day: Day) => string | undefined;
  labelOf: (day: Day) => string | undefined;
  /** True while the Marks are not known yet. */
  disabled: boolean;
  onPick: (day: Day) => void;
}

export function YearGrid({ year, today, colorOf, labelOf, disabled, onPick }: Props) {
  const body = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const el = body.current!;
    const measure = () => setWidth(el.clientWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const el = canvas.current;
    if (!el || width === 0) return;
    // A margin around the grid lets ink run slightly past the outer line.
    const pad = 4;
    const cell = width / 12;
    const height = cell * 31;
    const scale = window.devicePixelRatio || 1;
    el.width = Math.round((width + pad * 2) * scale);
    el.height = Math.round((height + pad * 2) * scale);
    const ctx = el.getContext('2d')!;
    ctx.scale(scale, scale);
    ctx.translate(pad, pad);

    ctx.strokeStyle = LINE;
    ctx.lineWidth = 0.8;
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
  }, [width, year, colorOf]);

  const rows = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <div className="year">
      <div className="year-months" aria-hidden="true">
        {MONTHS.map((m) => (
          <span key={m}>{m}</span>
        ))}
      </div>
      <div className="year-days" aria-hidden="true">
        {rows.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>
      <div className="year-body" ref={body}>
        <canvas ref={canvas} aria-hidden="true" />
        <div className="year-cells">
          {rows.flatMap((d) =>
            MONTHS.map((_, i) => {
              const month = i + 1;
              if (d > daysInMonth(year, month)) return <span key={`${month}-${d}`} />;
              const day = toDay(year, month, d);
              return (
                <button
                  key={day}
                  type="button"
                  disabled={disabled || day > today}
                  aria-current={day === today ? 'date' : undefined}
                  aria-label={`${formatDay(day)}: ${labelOf(day) ?? 'empty'}`}
                  onClick={() => onPick(day)}
                />
              );
            }),
          )}
        </div>
      </div>
    </div>
  );
}
