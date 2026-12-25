// Draws the app icons. Run with `node scripts/make-icons.mjs` after changing the design.
import { writeFileSync } from 'node:fs';
import { crc32, deflateSync } from 'node:zlib';

const PAPER = [251, 247, 238];
const INK = [43, 39, 36];
const CELLS = [
  [[245, 138, 91], [79, 169, 224], [245, 220, 61]],
  [[88, 173, 84], [245, 220, 61], [44, 42, 45]],
  [[79, 169, 224], [245, 138, 91], PAPER],
];

/** `margin` is the paper around the grid, as a share of the icon. */
function icon(size, margin) {
  const start = Math.round(size * margin);
  const cell = Math.floor((size - start * 2) / 3);
  const end = start + cell * 3;
  const line = Math.max(2, Math.round(size * 0.018));
  const colorAt = (x, y) => {
    const near = (v) => [0, 1, 2, 3].some((i) => Math.abs(v - (start + i * cell)) < line / 2);
    const inside = (v) => v > start - line / 2 && v < end + line / 2;
    if (!inside(x) || !inside(y)) return PAPER;
    if (near(x) || near(y)) return INK;
    return CELLS[Math.floor((y - start) / cell)][Math.floor((x - start) / cell)];
  };
  const rows = Buffer.alloc((size * 3 + 1) * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) rows.set(colorAt(x + 0.5, y + 0.5), y * (size * 3 + 1) + 1 + x * 3);
  }
  const chunk = (type, data) => {
    const body = Buffer.concat([Buffer.from(type), data]);
    const out = Buffer.alloc(body.length + 8);
    out.writeUInt32BE(data.length, 0);
    body.copy(out, 4);
    out.writeUInt32BE(crc32(body), body.length + 4);
    return out;
  };
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header.set([8, 2, 0, 0, 0], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(rows, { level: 9 })),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

const write = (name, data) => writeFileSync(new URL(`../public/${name}`, import.meta.url), data);
write('icon-192.png', icon(192, 0.16));
write('icon-512.png', icon(512, 0.16));
// Android may crop this one to a circle, so the grid stays inside the safe zone.
write('icon-maskable-512.png', icon(512, 0.24));
write('apple-touch-icon.png', icon(180, 0.18));
