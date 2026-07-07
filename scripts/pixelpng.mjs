// Tiny dependency-free PNG encoder (RGBA, no filtering), shared by the
// icon generators.

import zlib from "zlib";

const CRC_TABLE = new Uint32Array(256).map((_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

export function encodePNG(width, height, rgba) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  const raw = Buffer.alloc(height * (1 + width * 4));
  for (let y = 0; y < height; y++) {
    raw[y * (1 + width * 4)] = 0; // filter: none
    rgba.copy(raw, y * (1 + width * 4) + 1, y * width * 4, (y + 1) * width * 4);
  }
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", ihdr),
    chunk("IDAT", zlib.deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// Menu-bar template icon: black soccer ball silhouette (ring + center
// pentagon + five spokes) with alpha. macOS recolors template images to
// match the menu bar, so only alpha matters.
export function trayIconPNG(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const s = size / 16;
  const c = (size - 1) / 2;
  const put = (x, y, alpha) => {
    const i = (y * size + x) * 4;
    rgba[i + 3] = Math.max(rgba[i + 3], alpha);
  };
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - c, y - c);
      if (d <= 7 * s && d > 5.6 * s) put(x, y, 255); // outer ring
      if (d <= 2.4 * s) put(x, y, 255); // center pentagon
      for (let k = 0; k < 5; k++) {
        const angle = (-90 + k * 72) * (Math.PI / 180);
        const px = c + Math.cos(angle) * 4.4 * s;
        const py = c + Math.sin(angle) * 4.4 * s;
        if (Math.hypot(x - px, y - py) <= 1.1 * s) put(x, y, 255);
      }
    }
  }
  return encodePNG(size, size, rgba);
}
