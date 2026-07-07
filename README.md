# Goal Reminder ⚽

A macOS menu-bar reminder widget. Set a timer (minutes + seconds) and a task;
when it fires, a transparent always-on-top overlay pops into the bottom-right
corner and plays a pixel-art celebration — a player scores three goals in a
packed stadium, confetti bursts, and a ribbon banner unfurls with your task
text. Click it (or wait ~9s) to dismiss.

Multiple reminders run at once (popups queue if two fire together), a
**Repeat** toggle makes a reminder recur at its interval until cancelled, and
the **Show Reminders** window tracks everything with live countdowns and
per-reminder cancel. Reminders live in memory — quitting the app clears them.

## Run

```sh
npm install
npm start
```

A ⚽ icon appears in the menu bar (no dock icon):

- **Set Reminder...** — minutes + task text (a new reminder replaces a pending one)
- **Cancel active reminder**
- **Test animation** — plays the overlay immediately
- **Quit**

## Package

```sh
npm run package
```

Produces `release/mac-arm64/Goal Reminder.app` and
`release/Goal Reminder-<version>-arm64.dmg`, ad-hoc signed for local use
(distribution to other Macs needs a Developer ID certificate — set
`mac.identity` in `electron-builder.yml`). The app icon is generated from
code by `scripts/gen-icon.mjs`; `LSUIElement` keeps it out of the Dock and
app switcher. To install, drag the app from the DMG into Applications, then
use the tray's **Start at Login** toggle.

## Dev

- `npm run build` — bundle main/preload/overlay with esbuild into `dist/`
- `npm run typecheck` — `tsc --noEmit`
- `npm run test-overlay` — plays the animation once and exits
- `npx electron . --test-overlay --capture` — also saves PNG snapshots of key
  animation moments to `captures/` (or `$CAPTURE_DIR`)

## How it's drawn

Everything renders on a 170×130 canvas scaled exactly 2× to 340×260 with
`image-rendering: pixelated`, animated at 12fps for a chunky pixel-art feel.
All art is programmatic: sprites are character-grid pixel frames
(`src/sprites/`), text is a hand-rolled 3×5 bitmap font (`src/font.ts`), and
confetti is a tiny particle system (`src/confetti.ts`). No image assets.
