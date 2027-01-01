import { useEffect, useRef, useState } from 'react';
import { paintMark } from './marker';
import { type CountedOption, formatDays } from './stats';
import { Swatch } from './Swatch';

interface Props {
  year: number;
  options: CountedOption[];
  summary: string;
  onClose: () => void;
}

/** Opens as soon as it is rendered. */
export function StatsSheet({ year, options, summary, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  const most = Math.max(1, ...options.map((o) => o.days));

  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-labelledby="stats-title"
      onCancel={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="sheet-inner">
        <h2 id="stats-title">Stats {year}</h2>
        <p>{summary}</p>
        <ul className="stats">
          {options.map((o) => (
            <li key={o.id}>
              <Swatch color={o.color} />
              <span className="grow">{o.label}</span>
              <span className="stats-days">{formatDays(o.days)}</span>
              <Bar color={o.color} share={o.days / most} />
            </li>
          ))}
        </ul>
        <button type="button" className="secondary" onClick={onClose}>
          Close
        </button>
      </div>
    </dialog>
  );
}

const BAR_HEIGHT = 12;
/** Room for ink that runs past the edge. */
const PAD = 2;

/** A marker stroke as long as `share` of the row. Decorative: the number is written next to it. */
function Bar({ color, share }: { color: string; share: number }) {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [width, setWidth] = useState(0);

  // The width is known only after the sheet has opened.
  useEffect(() => {
    const el = box.current!;
    const observer = new ResizeObserver(() => setWidth(el.clientWidth));
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (width === 0) return;
    const el = canvas.current!;
    const scale = window.devicePixelRatio || 1;
    el.width = Math.round((width + PAD * 2) * scale);
    el.height = Math.round((BAR_HEIGHT + PAD * 2) * scale);
    if (share === 0) return;
    const ctx = el.getContext('2d')!;
    ctx.scale(scale, scale);
    ctx.translate(PAD, PAD);
    const length = Math.max(3, width * share);
    // Painted in pieces, so the strokes are as wide as in the grid.
    const pieces = Math.max(1, Math.round(length / 24));
    const w = length / pieces;
    for (let i = 0; i < pieces; i++) paintMark(ctx, { x: i * w, y: 0, w, h: BAR_HEIGHT }, color, `${color}${i}`);
  }, [color, share, width]);

  return (
    <div ref={box} className="stats-bar" aria-hidden="true">
      <canvas ref={canvas} />
    </div>
  );
}
