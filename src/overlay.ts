// Overlay renderer: runs the full celebration timeline on a 170x130 canvas
// at 12fps — three goals, confetti, then the task banner — and tells the
// main process when it is done (or when the user clicks to dismiss).

import {
  RUN_1,
  RUN_2,
  KICK,
  CELEBRATE_1,
  CELEBRATE_2,
  drawFrame,
  drawBall,
} from "./sprites/player-frames";
import { drawGoal, GOAL } from "./sprites/goal-net";
import { buildBackground, drawCrowdCheer, SCENE_W, SCENE_H, LAYOUT } from "./sprites/stadium";
import { drawBanner, BANNER_HEIGHT } from "./sprites/banner";
import { Confetti } from "./confetti";
import { drawText, textWidth } from "./font";

declare global {
  interface Window {
    api: {
      setReminder(minutes: number, seconds: number, text: string, repeat: boolean): void;
      cancelInput(): void;
      overlayDone(): void;
      onTaskText(callback: (text: string) => void): void;
      getReminders(): Promise<Array<{ id: number; text: string; fireAt: number }>>;
      cancelReminder(id: number): void;
      onRemindersChanged(
        callback: (list: Array<{ id: number; text: string; fireAt: number }>) => void,
      ): void;
      openInput(): void;
      openTracker(): void;
    };
  }
}

const FPS = 12;
const TICK_MS = 1000 / FPS;

// Timeline (in 12fps ticks)
const CYCLE_TICKS = 18; // one run-up + kick + goal
const KICK_TICK = 9; // tick within a cycle when the ball launches
const FLIGHT_TICKS = 5;
const IMPACT_TICK = KICK_TICK + FLIGHT_TICKS;
const GOAL_CYCLES = 3;
const PHASE_A_END = CYCLE_TICKS * GOAL_CYCLES; // 54 ticks = 4.5s
const CONFETTI_TICK = PHASE_A_END;
const BANNER_TICK = PHASE_A_END + 12; // 5.5s
const FADE_TICK = PHASE_A_END + 46; // ~8.3s
const GOAL_TEXT_TICKS = 9;

// Scene positions
const RUN_START_X = 8;
const RUN_STEP = 9;
const BALL_IDLE_X = 98;
const BALL_IDLE_Y = LAYOUT.groundY - 6;
const NET_X = 148;
// Per-cycle variety: where in the net the ball lands and how high it arcs.
const CYCLE_TARGETS = [
  { y: 78, arc: 26 },
  { y: 94, arc: 14 },
  { y: 72, arc: 30 },
];

const canvas = document.getElementById("canvas") as HTMLCanvasElement;
const stage = document.getElementById("stage") as HTMLDivElement;
const ctx = canvas.getContext("2d")!;
ctx.imageSmoothingEnabled = false;

let background: HTMLCanvasElement | null = null;
let taskText = "TIME'S UP!";
let tick = -1;
let goalTextTimer = 0;
let netRipple = 0;
let ballRest: { x: number; y: number } | null = null;
let confettiFired = false;
let finishing = false;
const confetti = new Confetti();

window.api.onTaskText((text) => {
  taskText = text.toUpperCase();
});

function finish(): void {
  if (finishing) return;
  finishing = true;
  stage.classList.add("fading");
  setTimeout(() => window.api.overlayDone(), 450);
}

document.addEventListener("mousedown", finish);

function screenPop(): void {
  canvas.classList.add("pop");
  setTimeout(() => canvas.classList.remove("pop"), 150);
}

function easeOut(t: number): number {
  return 1 - (1 - t) * (1 - t);
}

function update(): void {
  tick++;
  if (goalTextTimer > 0) goalTextTimer--;
  if (netRipple > 0 && tick % 1 === 0) netRipple--;

  if (tick < PHASE_A_END) {
    const cycleTick = tick % CYCLE_TICKS;
    if (cycleTick === 0) ballRest = null; // fresh ball on the spot
    if (cycleTick === IMPACT_TICK) {
      const target = CYCLE_TARGETS[Math.floor(tick / CYCLE_TICKS) % CYCLE_TARGETS.length];
      ballRest = { x: NET_X, y: target.y };
      netRipple = 3;
      goalTextTimer = GOAL_TEXT_TICKS;
      screenPop();
    }
  }
  if (tick >= IMPACT_TICK && ballRest && ballRest.y < LAYOUT.groundY - 6) {
    ballRest.y = Math.min(LAYOUT.groundY - 6, ballRest.y + 14); // ball drops in the net
  }

  if (tick === CONFETTI_TICK && !confettiFired) {
    confettiFired = true;
    confetti.burst(SCENE_W / 2);
  }
  confetti.update(TICK_MS / 1000, SCENE_H);

  if (tick === FADE_TICK) finish();
}

function drawPlayer(): void {
  const groundY = LAYOUT.groundY;
  if (tick < PHASE_A_END) {
    const cycleTick = tick % CYCLE_TICKS;
    if (cycleTick < KICK_TICK) {
      const x = RUN_START_X + cycleTick * RUN_STEP;
      drawFrame(ctx, cycleTick % 2 === 0 ? RUN_1 : RUN_2, x, groundY);
    } else if (cycleTick < KICK_TICK + 3) {
      drawFrame(ctx, KICK, RUN_START_X + (KICK_TICK - 1) * RUN_STEP + 2, groundY);
    } else {
      // Jog back toward the start while the crowd celebrates
      const backTick = cycleTick - (KICK_TICK + 3);
      const from = RUN_START_X + (KICK_TICK - 1) * RUN_STEP;
      const x = Math.max(RUN_START_X, from - backTick * 14);
      drawFrame(ctx, backTick % 2 === 0 ? RUN_2 : RUN_1, x, groundY);
    }
  } else {
    // Celebration hop during confetti + banner
    drawFrame(
      ctx,
      Math.floor(tick / 2) % 2 === 0 ? CELEBRATE_1 : CELEBRATE_2,
      44,
      groundY,
    );
  }
}

function drawSceneBall(): void {
  if (tick >= PHASE_A_END) {
    if (ballRest) drawBall(ctx, ballRest.x, ballRest.y, 0);
    return;
  }
  const cycleTick = tick % CYCLE_TICKS;
  if (cycleTick < KICK_TICK) {
    drawBall(ctx, BALL_IDLE_X, BALL_IDLE_Y, 0);
  } else if (cycleTick < IMPACT_TICK) {
    const target = CYCLE_TARGETS[Math.floor(tick / CYCLE_TICKS) % CYCLE_TARGETS.length];
    const t = (cycleTick - KICK_TICK + 1) / FLIGHT_TICKS;
    const x = BALL_IDLE_X + (NET_X - BALL_IDLE_X) * t;
    const y = BALL_IDLE_Y + (target.y - BALL_IDLE_Y) * t - target.arc * Math.sin(Math.PI * t);
    drawBall(ctx, x, y, cycleTick % 2);
  } else if (ballRest) {
    drawBall(ctx, ballRest.x, ballRest.y, 0);
  }
}

function drawGoalText(): void {
  if (goalTextTimer <= 0) return;
  const scale = goalTextTimer === GOAL_TEXT_TICKS ? 2 : 3; // one-tick pop-in
  const text = "GOAL!";
  const x = Math.round((SCENE_W - textWidth(text, scale)) / 2);
  const y = 16 + (goalTextTimer % 2); // 1px shake
  if (goalTextTimer <= 2) ctx.globalAlpha = 0.5;
  drawText(ctx, text, x, y, "#f8b800", scale, "#7c0800");
  ctx.globalAlpha = 1;
}

function render(): void {
  ctx.clearRect(0, 0, SCENE_W, SCENE_H);
  if (!background) background = buildBackground();
  ctx.drawImage(background, 0, 0);

  if (goalTextTimer > 0 || tick >= PHASE_A_END) drawCrowdCheer(ctx, tick);
  drawGoal(ctx, netRipple);

  // Ground shadows keep sprites anchored
  ctx.fillStyle = "#267224";
  ctx.fillRect(BALL_IDLE_X, LAYOUT.groundY, 6, 1);

  drawSceneBall();
  drawPlayer();
  drawGoalText();
  confetti.draw(ctx);

  if (tick >= BANNER_TICK) {
    const u = Math.min(1, (tick - BANNER_TICK) / 6);
    const top = SCENE_H - (BANNER_HEIGHT + 4) * easeOut(u);
    drawBanner(ctx, Math.round(top), taskText);
  }
}

let lastTime = performance.now();
let accumulator = 0;

function loop(now: number): void {
  accumulator += now - lastTime;
  lastTime = now;
  let advanced = false;
  while (accumulator >= TICK_MS) {
    accumulator -= TICK_MS;
    if (!finishing) {
      update();
      advanced = true;
    }
  }
  if (advanced) render();
  requestAnimationFrame(loop);
}

requestAnimationFrame(loop);
