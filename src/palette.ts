/** Suggested Option colours, five per row in the picker. */
export const PALETTE: { name: string; color: string }[] = [
  { name: 'Brick', color: '#a03a35' },
  { name: 'Red', color: '#d9483b' },
  { name: 'Orange', color: '#f58a5b' },
  { name: 'Amber', color: '#f2a93b' },
  { name: 'Yellow', color: '#f5dc3d' },
  { name: 'Lime', color: '#b9cf5a' },
  { name: 'Green', color: '#58ad54' },
  { name: 'Forest', color: '#2f7350' },
  { name: 'Teal', color: '#56b8a6' },
  { name: 'Sky', color: '#8ed0e8' },
  { name: 'Blue', color: '#4fa9e0' },
  { name: 'Cobalt', color: '#2f62b5' },
  { name: 'Violet', color: '#6a5fc0' },
  { name: 'Lavender', color: '#b08bd6' },
  { name: 'Pink', color: '#d95b9a' },
  { name: 'Blush', color: '#f3b6c0' },
  { name: 'Caramel', color: '#d09a5b' },
  { name: 'Brown', color: '#74402f' },
  { name: 'Grey', color: '#8f8a84' },
  { name: 'Black', color: '#2c2a2d' },
];

export function colorName(color: string): string {
  return PALETTE.find((p) => p.color === color)?.name ?? `Custom ${color}`;
}

/** The first suggested colour not yet in the Legend. */
export function nextColor(used: string[]): string {
  return (PALETTE.find((p) => !used.includes(p.color)) ?? PALETTE[0]!).color;
}
