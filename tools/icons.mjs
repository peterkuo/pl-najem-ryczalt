// Custom project icon: minimalist house roof + key/percent ledger motif on deep spruce (#2f5746).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return Math.hypot(px - x1, py - y1);
  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / lenSq));
  return Math.hypot(px - (x1 + t * dx), py - (y1 + t * dy));
}

mkdirSync('icons', { recursive: true });
for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const stroke = n * 0.038;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const u = (x + 0.5) / n;
      const v = (y + 0.5) / n;
      // House outline
      const roofL = distToSegment(x + 0.5, y + 0.5, n * 0.18, n * 0.45, n * 0.5, n * 0.21);
      const roofR = distToSegment(x + 0.5, y + 0.5, n * 0.5, n * 0.21, n * 0.82, n * 0.45);
      const wallL = distToSegment(x + 0.5, y + 0.5, n * 0.27, n * 0.40, n * 0.27, n * 0.77);
      const wallR = distToSegment(x + 0.5, y + 0.5, n * 0.73, n * 0.40, n * 0.73, n * 0.77);
      const base = distToSegment(x + 0.5, y + 0.5, n * 0.27, n * 0.77, n * 0.73, n * 0.77);
      // Key / percent symbol inside house
      const slash = distToSegment(x + 0.5, y + 0.5, n * 0.41, n * 0.65, n * 0.59, n * 0.47);
      const dot1 = Math.hypot(u - 0.42, v - 0.48) < 0.044;
      const dot2 = Math.hypot(u - 0.58, v - 0.64) < 0.044;
      const ink = Math.min(roofL, roofR, wallL, wallR, base) < stroke || slash < stroke * 0.75 || dot1 || dot2;
      data.writeUIntBE(ink ? 0xf5f3ec : 0x2f5746, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }
  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
