// Stadium diorama backdrop: sky, two crowd tiers, a gold-on-purple banner
// band, white hoardings, and a striped pitch. Rendered once to an offscreen
// canvas; the crowd speckle layout is deterministic so it doesn't shimmer
// frame to frame.

import { drawText, textWidth } from "../font";

export const SCENE_W = 170;
export const SCENE_H = 130;

export const LAYOUT = {
  skyBottom: 12,
  upperStandBottom: 30,
  bandBottom: 39,
  lowerStandBottom: 54,
  hoardingBottom: 58,
  groundY: 112, // baseline the player runs on
};

const CROWD_COLORS = [
  "#39406b",
  "#565f94",
  "#6b74ab",
  "#8a5a3c",
  "#c8b8a0",
  "#d84848",
  "#f8b800",
  "#48b8d8",
];

// Deterministic PRNG so the crowd is stable across frames and runs.
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawCrowdTier(
  ctx: CanvasRenderingContext2D,
  top: number,
  bottom: number,
  base: string,
  rand: () => number,
): void {
  ctx.fillStyle = base;
  ctx.fillRect(0, top, SCENE_W, bottom - top);
  for (let y = top + 1; y < bottom - 1; y += 2) {
    for (let x = 1; x < SCENE_W - 1; x += 2) {
      if (rand() < 0.6) {
        ctx.fillStyle = CROWD_COLORS[Math.floor(rand() * CROWD_COLORS.length)];
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

export function buildBackground(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = SCENE_W;
  canvas.height = SCENE_H;
  const ctx = canvas.getContext("2d")!;
  const rand = mulberry32(20260707);
  const L = LAYOUT;

  // Sky
  ctx.fillStyle = "#3fa0e0";
  ctx.fillRect(0, 0, SCENE_W, L.skyBottom);

  // Upper crowd tier
  drawCrowdTier(ctx, L.skyBottom, L.upperStandBottom, "#1c2444", rand);

  // Banner band: purple with repeating gold lettering
  ctx.fillStyle = "#6e2590";
  ctx.fillRect(0, L.upperStandBottom, SCENE_W, L.bandBottom - L.upperStandBottom);
  ctx.fillStyle = "#40124f";
  ctx.fillRect(0, L.upperStandBottom, SCENE_W, 1);
  ctx.fillRect(0, L.bandBottom - 1, SCENE_W, 1);
  const bandText = "PIXEL CUP 2026";
  const bandTextW = textWidth(bandText);
  const textY = L.upperStandBottom + 2;
  for (let x = 6; x < SCENE_W; x += bandTextW + 14) {
    drawText(ctx, bandText, x, textY, "#f8b800");
  }

  // Lower crowd tier
  drawCrowdTier(ctx, L.bandBottom, L.lowerStandBottom, "#232b52", rand);

  // Hoardings (pitch-side boards)
  ctx.fillStyle = "#16203c";
  ctx.fillRect(0, L.lowerStandBottom, SCENE_W, 1);
  ctx.fillStyle = "#d8d8e0";
  ctx.fillRect(0, L.lowerStandBottom + 1, SCENE_W, L.hoardingBottom - L.lowerStandBottom - 1);

  // Pitch with mow stripes
  for (let y = L.hoardingBottom; y < SCENE_H; y += 9) {
    ctx.fillStyle = ((y - L.hoardingBottom) / 9) % 2 === 0 ? "#3aa338" : "#339130";
    ctx.fillRect(0, y, SCENE_W, Math.min(9, SCENE_H - y));
  }
  // Touchline
  ctx.fillStyle = "#e8f0e8";
  ctx.fillRect(0, L.hoardingBottom + 3, SCENE_W, 1);

  return canvas;
}

// Bright "jumping fan" pixels drawn over the stands while GOAL! is up.
export function drawCrowdCheer(
  ctx: CanvasRenderingContext2D,
  tick: number,
): void {
  const rand = mulberry32(9042 + (tick % 2));
  const L = LAYOUT;
  for (let i = 0; i < 50; i++) {
    const x = 1 + Math.floor(rand() * (SCENE_W - 2));
    const inUpper = rand() < 0.5;
    const y = inUpper
      ? L.skyBottom + 1 + Math.floor(rand() * (L.upperStandBottom - L.skyBottom - 2))
      : L.bandBottom + 1 + Math.floor(rand() * (L.lowerStandBottom - L.bandBottom - 2));
    ctx.fillStyle = CROWD_COLORS[4 + Math.floor(rand() * 4)];
    ctx.fillRect(x, y - (tick % 2), 1, 2);
  }
}
