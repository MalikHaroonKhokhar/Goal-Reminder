// Minimal 3x5 bitmap font, hand-rolled so no font assets are needed.
// Each glyph is 5 rows of 3 bits (4 = left column, 2 = middle, 1 = right).

const GLYPHS: Record<string, number[]> = {
  A: [2, 5, 7, 5, 5],
  B: [6, 5, 6, 5, 6],
  C: [3, 4, 4, 4, 3],
  D: [6, 5, 5, 5, 6],
  E: [7, 4, 6, 4, 7],
  F: [7, 4, 6, 4, 4],
  G: [3, 4, 5, 5, 3],
  H: [5, 5, 7, 5, 5],
  I: [7, 2, 2, 2, 7],
  J: [1, 1, 1, 5, 2],
  K: [5, 5, 6, 5, 5],
  L: [4, 4, 4, 4, 7],
  M: [7, 7, 5, 5, 5],
  N: [6, 5, 5, 5, 5],
  O: [2, 5, 5, 5, 2],
  P: [6, 5, 6, 4, 4],
  Q: [7, 5, 5, 7, 1],
  R: [6, 5, 6, 5, 5],
  S: [3, 4, 2, 1, 6],
  T: [7, 2, 2, 2, 2],
  U: [5, 5, 5, 5, 7],
  V: [5, 5, 5, 5, 2],
  W: [5, 5, 5, 7, 7],
  X: [5, 5, 2, 5, 5],
  Y: [5, 5, 2, 2, 2],
  Z: [7, 1, 2, 4, 7],
  "0": [7, 5, 5, 5, 7],
  "1": [2, 6, 2, 2, 7],
  "2": [6, 1, 2, 4, 7],
  "3": [6, 1, 2, 1, 6],
  "4": [5, 5, 7, 1, 1],
  "5": [7, 4, 6, 1, 6],
  "6": [3, 4, 7, 5, 7],
  "7": [7, 1, 2, 2, 2],
  "8": [2, 5, 2, 5, 2],
  "9": [7, 5, 7, 1, 6],
  "!": [2, 2, 2, 0, 2],
  "?": [6, 1, 2, 0, 2],
  ".": [0, 0, 0, 0, 2],
  ",": [0, 0, 0, 2, 4],
  ":": [0, 2, 0, 2, 0],
  "-": [0, 0, 7, 0, 0],
  "'": [2, 2, 0, 0, 0],
  " ": [0, 0, 0, 0, 0],
};

export const CHAR_WIDTH = 3;
export const CHAR_HEIGHT = 5;
export const CHAR_SPACING = 1;

export function textWidth(text: string, scale = 1): number {
  return text.length * (CHAR_WIDTH + CHAR_SPACING) * scale - CHAR_SPACING * scale;
}

export function drawText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  scale = 1,
  outlineColor?: string,
): void {
  if (outlineColor) {
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) {
      drawText(ctx, text, x + dx * scale, y + dy * scale, outlineColor, scale);
    }
  }
  ctx.fillStyle = color;
  let cursorX = x;
  for (const rawChar of text) {
    const glyph = GLYPHS[rawChar.toUpperCase()] ?? GLYPHS["?"];
    for (let row = 0; row < CHAR_HEIGHT; row++) {
      for (let col = 0; col < CHAR_WIDTH; col++) {
        if (glyph[row] & (4 >> col)) {
          ctx.fillRect(cursorX + col * scale, y + row * scale, scale, scale);
        }
      }
    }
    cursorX += (CHAR_WIDTH + CHAR_SPACING) * scale;
  }
}
