// Gera os icones PNG no build (sem binario no repositorio).
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function chunk(type, data) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
}

// Balao verde com tres pontos, coordenadas de 0 a 100
function color(x, y) {
  if ([37, 50, 63].some((cx) => Math.hypot(x - cx, y - 46) <= 4)) return [11, 20, 26];
  const dx = Math.max(34 - x, 0, x - 66);
  const dy = Math.max(38 - y, 0, y - 54);
  const tail = x >= 31 && y >= 60 && y <= 76 - (x - 30) * 0.7;
  return Math.hypot(dx, dy) <= 12 || tail ? [0, 168, 132] : [11, 20, 26];
}

function png(size) {
  const row = size * 3 + 1;
  const raw = Buffer.alloc(row * size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      raw.set(color((x * 100) / size, (y * 100) / size), y * row + 1 + x * 3);
    }
  }
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head.set([8, 2], 8);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', head),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

mkdirSync('public', { recursive: true });
for (const [name, size] of [['pwa-192', 192], ['pwa-512', 512], ['apple-touch-icon', 180]]) {
  writeFileSync(`public/${name}.png`, png(size));
}
