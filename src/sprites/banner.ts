// Task banner: a swallowtail ribbon in red with a gold border that slides
// up from the bottom of the scene carrying the reminder text.

import { drawText, textWidth, CHAR_HEIGHT } from "../font";
import { SCENE_W } from "./stadium";

export const BANNER_HEIGHT = 36;
const BANNER_X = 4;
const BANNER_W = SCENE_W - 8;
const NOTCH_DEPTH = 7;

function wrapText(text: string, maxChars: number): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let current = "";
  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (candidate.length <= maxChars) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word.length > maxChars ? word.slice(0, maxChars - 1) + "-" : word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export function drawBanner(
  ctx: CanvasRenderingContext2D,
  topY: number,
  text: string,
): void {
  const innerW = BANNER_W - NOTCH_DEPTH * 2 - 8;

  // Pick the biggest text scale that fits.
  let scale = 2;
  let lines = wrapText(text, Math.floor(innerW / (4 * scale)));
  if (lines.length > 2) {
    scale = 1;
    lines = wrapText(text, Math.floor(innerW / 4));
    if (lines.length > 4) {
      lines = lines.slice(0, 4);
      lines[3] = lines[3].slice(0, -2) + "...";
    }
  }

  // Ribbon body with swallowtail ends: each row is inset at the ends by a
  // notch that is deepest at the vertical middle.
  const h = BANNER_HEIGHT;
  for (let row = 0; row < h; row++) {
    const centerDist = Math.abs(row - (h - 1) / 2) / ((h - 1) / 2);
    const cut = Math.round(NOTCH_DEPTH * (1 - centerDist));
    const rowX = BANNER_X + cut;
    const rowW = BANNER_W - cut * 2;
    const y = topY + row;
    const isBorder = row < 2 || row >= h - 2;
    ctx.fillStyle = isBorder ? "#f8b800" : row >= h - 6 ? "#9c1200" : "#c81800";
    ctx.fillRect(rowX, y, rowW, 1);
    // Gold edge pixels along the notched ends
    if (!isBorder) {
      ctx.fillStyle = "#f8b800";
      ctx.fillRect(rowX, y, 1, 1);
      ctx.fillRect(rowX + rowW - 1, y, 1, 1);
    }
  }

  // Centered text block
  const lineHeight = (CHAR_HEIGHT + 2) * scale;
  const blockH = lines.length * lineHeight - 2 * scale;
  let y = topY + Math.round((h - blockH) / 2);
  for (const line of lines) {
    const x = BANNER_X + Math.round((BANNER_W - textWidth(line, scale)) / 2);
    drawText(ctx, line, x, y, "#f8f8f8", scale, "#5c0800");
    y += lineHeight;
  }
}
