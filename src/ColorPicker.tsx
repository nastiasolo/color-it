import { useEffect, useRef } from 'react';
import { PALETTE } from './palette';
import { Swatch } from './Swatch';

interface Props {
  color: string;
  onChange: (color: string) => void;
  onClose: () => void;
}

/** Opens as soon as it is rendered. */
export function ColorPicker({ color, onChange, onClose }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const custom = !PALETTE.some((p) => p.color === color);

  useEffect(() => {
    const el = dialog.current!;
    el.showModal();
    return () => el.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="sheet"
      aria-labelledby="picker-title"
      onCancel={onClose}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="sheet-inner">
        <h2 id="picker-title">Choose a color</h2>
        <div className="palette">
          {PALETTE.map((p) => (
            <button
              key={p.color}
              type="button"
              aria-label={p.name}
              aria-pressed={p.color === color}
              onClick={() => {
                onChange(p.color);
                onClose();
              }}
            >
              <Swatch color={p.color} size={36} />
            </button>
          ))}
        </div>
        <label className="custom-color" data-selected={custom || undefined}>
          <input type="color" value={color} onChange={(e) => onChange(e.target.value)} />
          Custom color
        </label>
        <button type="button" className="primary" onClick={onClose}>
          Done
        </button>
      </div>
    </dialog>
  );
}
