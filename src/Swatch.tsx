import { useEffect, useRef } from 'react';
import { paintMark } from './marker';

/** A marker-coloured square. Decorative: always pair it with text. */
export function Swatch({ color, size = 22 }: { color: string; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const full = size + 6;

  useEffect(() => {
    const el = ref.current!;
    const scale = window.devicePixelRatio || 1;
    el.width = el.height = Math.round(full * scale);
    const ctx = el.getContext('2d')!;
    ctx.scale(scale, scale);
    ctx.strokeStyle = '#2b2724';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(3, 3, size, size);
    paintMark(ctx, { x: 3, y: 3, w: size, h: size }, color, color);
  }, [color, size, full]);

  return <canvas ref={ref} className="swatch" style={{ width: full, height: full }} aria-hidden="true" />;
}
