import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { type Day, MONTHS, daysInMonth, formatDay, toDay } from './calendar';
import { drawYear } from './drawYear';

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

    drawYear(ctx, { year, cell, lineWidth: 0.8, colorOf });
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
