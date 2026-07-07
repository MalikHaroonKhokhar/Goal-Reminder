// Generates build/icon.icns: a pixel-art soccer ball on a striped pitch,
// drawn into a 32x32 grid, nearest-neighbor scaled to every iconset size,
// PNG-encoded by hand (no deps), and assembled with macOS `iconutil`.

import { mkdirSync, writeFileSync, rmSync } from "fs";
import { execFileSync } from "child_process";
import path from "path";
import { encodePNG } from "./pixelpng.mjs";

// --- Draw the 32x32 base art ---

const BASE = 32;
const art = Buffer.alloc(BASE * BASE * 4);

const GREEN_A = [58, 163, 56];
const GREEN_B = [51, 145, 48];
const WHITE = [248, 248, 248];
const BLACK = [24, 24, 24];

function set(x, y, [r, g, b]) {
  if (x < 0 || y < 0 || x >= BASE || y >= BASE) return;
  const i = (y * BASE + x) * 4;
  art[i] = r;
  art[i + 1] = g;
  art[i + 2] = b;
  art[i + 3] = 255;
}

const CORNER_R = 6;
function insideRoundedSquare(x, y) {
  const cx = Math.min(Math.max(x, CORNER_R - 0.5), BASE - CORNER_R - 0.5);
  const cy = Math.min(Math.max(y, CORNER_R - 0.5), BASE - CORNER_R - 0.5);
  return Math.hypot(x - cx, y - cy) <= CORNER_R;
}

// Pitch background with mow stripes
for (let y = 0; y < BASE; y++) {
  for (let x = 0; x < BASE; x++) {
    if (insideRoundedSquare(x, y)) {
      set(x, y, Math.floor(y / 8) % 2 === 0 ? GREEN_A : GREEN_B);
    }
  }
}

// Ball: white disc with a chunky dark outline
const CX = 15.5;
const CY = 15.5;
const R = 10;
for (let y = 0; y < BASE; y++) {
  for (let x = 0; x < BASE; x++) {
    const d = Math.hypot(x - CX, y - CY);
    if (d <= R) set(x, y, d > R - 1.3 ? BLACK : WHITE);
  }
}

// Pentagon patches: one central, five around
for (let y = 14; y <= 17; y++) for (let x = 14; x <= 17; x++) set(x, y, BLACK);
for (let k = 0; k < 5; k++) {
  const angle = (-90 + k * 72) * (Math.PI / 180);
  const px = Math.round(CX + Math.cos(angle) * 7);
  const py = Math.round(CY + Math.sin(angle) * 7);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (Math.hypot(px + dx - CX, py + dy - CY) <= R - 1.5) {
        set(px + dx, py + dy, BLACK);
      }
    }
  }
}

// --- Nearest-neighbor scale + iconset assembly ---

function scaled(size) {
  const out = Buffer.alloc(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const sx = Math.floor((x * BASE) / size);
      const sy = Math.floor((y * BASE) / size);
      art.copy(out, (y * size + x) * 4, (sy * BASE + sx) * 4, (sy * BASE + sx) * 4 + 4);
    }
  }
  return out;
}

const root = path.join(import.meta.dirname, "..");
const iconset = path.join(root, "build", "icon.iconset");
rmSync(iconset, { recursive: true, force: true });
mkdirSync(iconset, { recursive: true });

const ENTRIES = [
  ["icon_16x16.png", 16],
  ["icon_16x16@2x.png", 32],
  ["icon_32x32.png", 32],
  ["icon_32x32@2x.png", 64],
  ["icon_128x128.png", 128],
  ["icon_128x128@2x.png", 256],
  ["icon_256x256.png", 256],
  ["icon_256x256@2x.png", 512],
  ["icon_512x512.png", 512],
  ["icon_512x512@2x.png", 1024],
];
for (const [name, size] of ENTRIES) {
  writeFileSync(path.join(iconset, name), encodePNG(size, size, scaled(size)));
}

execFileSync("iconutil", ["-c", "icns", iconset, "-o", path.join(root, "build", "icon.icns")]);
rmSync(iconset, { recursive: true, force: true });
console.log("build/icon.icns written");
