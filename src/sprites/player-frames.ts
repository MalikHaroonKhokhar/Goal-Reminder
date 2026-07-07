// Detailed player sprite in "pixel poster" style: white silhouette outline,
// big head with face, red kit with white chest patch, socks and boots.
// Palette characters:
//   o white outline   H hair   S skin   E eye/dark   R shirt (red)
//   W white (shorts / chest patch)   G sock (deep red)   K boot (black)
// Frames are drawn anchored to their BOTTOM edge (feet on the ground line).

export const PLAYER_PALETTE: Record<string, string> = {
  o: "#f8f8f8",
  H: "#402810",
  S: "#f0b080",
  E: "#181818",
  R: "#d82800",
  W: "#f8f8f8",
  G: "#a81000",
  K: "#181818",
};

export type PixelFrame = string[];

const HEAD_AND_TORSO: PixelFrame = [
  "....oooooooo....",
  "...oHHHHHHHHo...",
  "...oHHHHHHHHo...",
  "...oHHHHHHHHo...",
  "...oHSSSSSSHo...",
  "...oSSSSSSSSo...",
  "...oSESSSSESo...",
  "...oSSSSSSSSo...",
  "....oSSSSSSo....",
  ".....oSSSSo.....",
  "...oRRRRRRRRo...",
  "..oRRRRRRRRRRo..",
  "..oRRRWWWWRRRo..",
  "..oRRRWWWWRRRo..",
  "..oSRRRRRRRRSo..",
];

export const RUN_1: PixelFrame = [
  ...HEAD_AND_TORSO,
  "...oWWWWWWWWo...",
  "...oWWWWWWWWo...",
  "..oSSo....oSSo..",
  ".oSSo......oSSo.",
  ".oGGo......oGGo.",
  "oGGo........oGGo",
  "oKKKo......oKKKo",
];

export const RUN_2: PixelFrame = [
  ...HEAD_AND_TORSO,
  "...oWWWWWWWWo...",
  "...oWWWWWWWWo...",
  "...oSSo..oSSo...",
  "...oSSo..oSSo...",
  "...oGGo..oGGo...",
  "...oGGo..oGGo...",
  "..oKKKo..oKKKo..",
];

export const KICK: PixelFrame = [
  ...HEAD_AND_TORSO,
  "...oWWWWWWWWo...",
  "...oWWWWWWWWo...",
  "....oSSo.oSSSo..",
  "....oSSo...oSSSo",
  "....oGGo....oGGo",
  "....oGGo....oKKK",
  "...oKKKo........",
];

export const CELEBRATE_1: PixelFrame = [
  "oSSo........oSSo",
  "oRRooHHHHHHooRRo",
  "oRRoHHHHHHHHoRRo",
  "oRRoHHHHHHHHoRRo",
  "oRRoHSSSSSSHoRRo",
  "oRRoSSSSSSSSoRRo",
  "oRRoSESSSSESoRRo",
  "oRRoSSSSSSSSoRRo",
  "oRRooSSSSSSooRRo",
  ".oRRooSSSSooRRo.",
  "..oRRRRRRRRRRo..",
  "..oRRRRRRRRRRo..",
  "...oRRWWWWRRo...",
  "...oRRWWWWRRo...",
  "...oRRRRRRRRo...",
  "...oWWWWWWWWo...",
  "...oWWWWWWWWo...",
  "...oSSo..oSSo...",
  "...oSSo..oSSo...",
  "...oGGo..oGGo...",
  "...oGGo..oGGo...",
  "..oKKKo..oKKKo..",
];

// Jump variant: fists wider, legs tucked (shorter) — caller anchors by bottom,
// so the shorter frame reads as a hop when alternated with CELEBRATE_1.
export const CELEBRATE_2: PixelFrame = [
  "oSSo........oSSo",
  "oRRooHHHHHHooRRo",
  "oRRoHHHHHHHHoRRo",
  "oRRoHHHHHHHHoRRo",
  "oRRoHSSSSSSHoRRo",
  "oRRoSSSSSSSSoRRo",
  "oRRoSESSSSESoRRo",
  "oRRoSSSSSSSSoRRo",
  "oRRooSSSSSSooRRo",
  ".oRRooSSSSooRRo.",
  "..oRRRRRRRRRRo..",
  "..oRRRRRRRRRRo..",
  "...oRRWWWWRRo...",
  "...oRRWWWWRRo...",
  "...oRRRRRRRRo...",
  "...oWWWWWWWWo...",
  "...oWWWWWWWWo...",
  "...oSSo..oSSo...",
  "...oGGo..oGGo...",
  "..oKKKo..oKKKo..",
];

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  frame: PixelFrame,
  x: number,
  bottomY: number,
  palette: Record<string, string> = PLAYER_PALETTE,
): void {
  const top = bottomY - frame.length;
  for (let row = 0; row < frame.length; row++) {
    const line = frame[row];
    for (let col = 0; col < line.length; col++) {
      const color = palette[line[col]];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(x + col, top + row, 1, 1);
      }
    }
  }
}

// 6x6 ball, two spin variants (pentagon patch shifts).
export const BALL_FRAMES: PixelFrame[] = [
  [
    ".KKKK.",
    "KWWWWK",
    "KWKKWK",
    "KWKKWK",
    "KWWWWK",
    ".KKKK.",
  ],
  [
    ".KKKK.",
    "KWKKWK",
    "KWWWWK",
    "KWWWWK",
    "KWKKWK",
    ".KKKK.",
  ],
];

export const BALL_PALETTE: Record<string, string> = {
  K: "#181818",
  W: "#f8f8f8",
};

export function drawBall(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  spin: number,
): void {
  const frame = BALL_FRAMES[spin % BALL_FRAMES.length];
  for (let row = 0; row < frame.length; row++) {
    for (let col = 0; col < frame[row].length; col++) {
      const color = BALL_PALETTE[frame[row][col]];
      if (color) {
        ctx.fillStyle = color;
        ctx.fillRect(Math.round(x) + col, Math.round(y) + row, 1, 1);
      }
    }
  }
}
