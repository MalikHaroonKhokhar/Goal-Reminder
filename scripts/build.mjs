import { build } from "esbuild";
import { cpSync, mkdirSync, writeFileSync } from "fs";
import { trayIconPNG } from "./pixelpng.mjs";

mkdirSync("dist", { recursive: true });

// Menu-bar icon ("Template" suffix = macOS auto-recolors for light/dark).
writeFileSync("dist/trayTemplate.png", trayIconPNG(16));
writeFileSync("dist/trayTemplate@2x.png", trayIconPNG(32));

// Main process + preload run in Node/Electron context.
await build({
  entryPoints: ["src/main.ts", "src/preload.ts"],
  bundle: true,
  platform: "node",
  format: "cjs",
  external: ["electron"],
  outdir: "dist",
});

// Overlay renderer runs in the browser context (no Node access).
await build({
  entryPoints: ["src/overlay.ts"],
  bundle: true,
  platform: "browser",
  format: "iife",
  outdir: "dist",
});

cpSync("src/overlay.html", "dist/overlay.html");
cpSync("src/timer-input.html", "dist/timer-input.html");
cpSync("src/reminders.html", "dist/reminders.html");

console.log("build ok");
