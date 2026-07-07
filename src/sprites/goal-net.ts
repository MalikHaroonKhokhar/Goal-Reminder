// Side-view goal on the right edge of the 170x130 scene.
// The net mesh shifts horizontally by `ripple` pixels on alternating rows
// for a few frames after the ball hits.

export const GOAL = {
  frontPostX: 136,
  backPostX: 166,
  crossbarY: 66,
  backTopY: 72,
  groundY: 112,
};

export function drawGoal(ctx: CanvasRenderingContext2D, ripple: number): void {
  const { frontPostX, backPostX, crossbarY, backTopY, groundY } = GOAL;

  // Net mesh (behind the posts)
  ctx.fillStyle = "#c8c8c8";
  for (let y = backTopY + 2; y < groundY; y += 3) {
    const shift = ripple > 0 && (y >> 1) % 2 === 0 ? ripple : 0;
    for (let x = frontPostX + 4; x < backPostX; x += 3) {
      ctx.fillRect(x + shift, y, 1, 1);
    }
  }
  // Back net wall
  for (let y = backTopY + 1; y < groundY; y += 2) {
    ctx.fillRect(backPostX - 2, y, 1, 1);
  }
  // Sloped top net (front-top toward back-top)
  for (let x = frontPostX + 3; x < backPostX - 2; x += 3) {
    const t = (x - frontPostX) / (backPostX - frontPostX);
    ctx.fillRect(x, crossbarY + 1 + Math.round(t * (backTopY - crossbarY)), 1, 1);
  }

  // Posts and crossbar (white, chunky front post)
  ctx.fillStyle = "#f8f8f8";
  ctx.fillRect(frontPostX, crossbarY, 2, groundY - crossbarY); // front post
  ctx.fillRect(backPostX, backTopY, 2, groundY - backTopY); // back post
  // Angled top bar from front-top to back-top
  ctx.fillRect(frontPostX, crossbarY, 11, 1);
  ctx.fillRect(frontPostX + 10, crossbarY + 2, 10, 1);
  ctx.fillRect(frontPostX + 19, crossbarY + 4, 10, 1);
  ctx.fillRect(backPostX - 3, backTopY - 1, 5, 1);
  // Ground bar shadow
  ctx.fillStyle = "#267224";
  ctx.fillRect(frontPostX, groundY, backPostX - frontPostX + 2, 1);
}
