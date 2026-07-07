import {
  app,
  BrowserWindow,
  Tray,
  Menu,
  ipcMain,
  screen,
  nativeImage,
} from "electron";
import * as path from "path";

const OVERLAY_WIDTH = 340;
const OVERLAY_HEIGHT = 260;
const OVERLAY_MARGIN = 20;
// The full animation is ~9s; kill the overlay if the renderer ever hangs.
const OVERLAY_FAILSAFE_MS = 20_000;

interface Reminder {
  id: number;
  text: string;
  fireAt: number;
  timer: NodeJS.Timeout;
  // Repeating reminders re-arm themselves every intervalMs after firing.
  repeat: boolean;
  intervalMs: number;
}

let tray: Tray | null = null;
let inputWindow: BrowserWindow | null = null;
let trackerWindow: BrowserWindow | null = null;
let overlayWindow: BrowserWindow | null = null;
let overlayFailsafe: NodeJS.Timeout | null = null;
let reminders: Reminder[] = [];
let nextReminderId = 1;
// Reminders that fire while an overlay is already playing wait their turn.
const overlayQueue: string[] = [];

const isTestOverlay = process.argv.includes("--test-overlay");
const isTestTracker = process.argv.includes("--test-tracker");
const isTestRepeat = process.argv.includes("--test-repeat");
// Dev aid: --capture saves PNG snapshots of the overlay at key animation
// moments (run-up, goal, confetti, banner) into CAPTURE_DIR or ./captures.
const isCapture = process.argv.includes("--capture");

// Test runs use their own userData so they never share the single-instance
// lock (or settings) with an installed copy that is already running.
if (isTestOverlay || isTestTracker || isTestRepeat) {
  app.setPath("userData", path.join(app.getPath("temp"), "goal-reminder-test"));
}

function captureFrames(win: BrowserWindow): void {
  const fs = require("fs") as typeof import("fs");
  const dir = process.env.CAPTURE_DIR || path.join(process.cwd(), "captures");
  fs.mkdirSync(dir, { recursive: true });
  for (const [name, ms] of [
    ["1-run", 600],
    ["2-goal", 1250],
    ["3-goal2", 2750],
    ["4-confetti", 5000],
    ["5-banner", 7000],
  ] as const) {
    setTimeout(async () => {
      if (win.isDestroyed()) return;
      const image = await win.webContents.capturePage();
      fs.writeFileSync(path.join(dir, `${name}.png`), image.toPNG());
    }, ms);
  }
}

function preloadPath(): string {
  return path.join(__dirname, "preload.js");
}

function reminderList(): Array<{
  id: number;
  text: string;
  fireAt: number;
  repeat: boolean;
  intervalMs: number;
}> {
  return reminders
    .map(({ id, text, fireAt, repeat, intervalMs }) => ({ id, text, fireAt, repeat, intervalMs }))
    .sort((a, b) => a.fireAt - b.fireAt);
}

function broadcastReminders(): void {
  trackerWindow?.webContents.send("reminders-changed", reminderList());
  updateTrayMenu();
}

function updateTrayMenu(): void {
  if (!tray) return;
  const count = reminders.length;
  const menu = Menu.buildFromTemplate([
    { label: "Set Reminder...", click: openInputWindow },
    {
      label: count > 0 ? `Show Reminders (${count})` : "Show Reminders",
      click: openTrackerWindow,
    },
    {
      label: "Cancel all reminders",
      enabled: count > 0,
      click: cancelAllReminders,
    },
    { type: "separator" },
    { label: "Test animation", click: () => enqueueOverlay("THIS IS A TEST!") },
    { type: "separator" },
    {
      label: "Start at Login",
      type: "checkbox",
      checked: app.getLoginItemSettings().openAtLogin,
      click: (item) => app.setLoginItemSettings({ openAtLogin: item.checked }),
    },
    { type: "separator" },
    { label: "Quit", click: () => app.quit() },
  ]);
  tray.setContextMenu(menu);
}

function createTray(): void {
  const icon = nativeImage.createFromPath(path.join(__dirname, "trayTemplate.png"));
  tray = new Tray(icon);
  if (icon.isEmpty()) tray.setTitle("⚽"); // fallback if the asset is missing
  tray.setToolTip("Goal Reminder");
  updateTrayMenu();
}

function openInputWindow(): void {
  if (inputWindow) {
    inputWindow.show();
    inputWindow.focus();
    app.focus({ steal: true });
    return;
  }
  inputWindow = new BrowserWindow({
    width: 320,
    height: 240,
    resizable: false,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    alwaysOnTop: true,
    title: "Set Reminder",
    webPreferences: {
      preload: preloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  inputWindow.loadFile(path.join(__dirname, "timer-input.html"));
  inputWindow.on("closed", () => {
    inputWindow = null;
  });
  // The app is an accessory (no dock icon), so steal focus explicitly
  // or the form can appear without keyboard focus.
  app.focus({ steal: true });
}

function openTrackerWindow(): void {
  if (trackerWindow) {
    trackerWindow.show();
    trackerWindow.focus();
    app.focus({ steal: true });
    return;
  }
  trackerWindow = new BrowserWindow({
    width: 380,
    height: 360,
    minWidth: 320,
    minHeight: 240,
    minimizable: false,
    maximizable: false,
    fullscreenable: false,
    title: "Reminders",
    webPreferences: {
      preload: preloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  trackerWindow.loadFile(path.join(__dirname, "reminders.html"));
  trackerWindow.on("closed", () => {
    trackerWindow = null;
  });
  app.focus({ steal: true });
}

function scheduleReminder(durationMs: number, text: string, repeat = false): void {
  const id = nextReminderId++;
  const timer = setTimeout(() => fireReminder(id), durationMs);
  reminders.push({
    id,
    text,
    fireAt: Date.now() + durationMs,
    timer,
    repeat,
    intervalMs: durationMs,
  });
  broadcastReminders();
}

function fireReminder(id: number): void {
  const reminder = reminders.find((r) => r.id === id);
  if (!reminder) return;
  if (reminder.repeat) {
    reminder.fireAt = Date.now() + reminder.intervalMs;
    reminder.timer = setTimeout(() => fireReminder(id), reminder.intervalMs);
  } else {
    reminders = reminders.filter((r) => r.id !== id);
  }
  broadcastReminders();
  enqueueOverlay(reminder.text);
}

function cancelReminderById(id: number): void {
  const reminder = reminders.find((r) => r.id === id);
  if (!reminder) return;
  clearTimeout(reminder.timer);
  reminders = reminders.filter((r) => r.id !== id);
  broadcastReminders();
}

function cancelAllReminders(): void {
  for (const reminder of reminders) clearTimeout(reminder.timer);
  reminders = [];
  broadcastReminders();
}

function enqueueOverlay(taskText: string): void {
  if (overlayWindow) {
    // A fast repeating reminder must not flood the queue while an overlay
    // is still playing — one pending popup per text is enough.
    if (!overlayQueue.includes(taskText)) overlayQueue.push(taskText);
  } else {
    showOverlay(taskText);
  }
}

function showNextOverlay(): void {
  const next = overlayQueue.shift();
  if (next !== undefined) {
    setTimeout(() => showOverlay(next), 400);
  } else if (isTestOverlay && reminders.length === 0) {
    app.quit();
  }
}

function showOverlay(taskText: string): void {
  closeOverlay();

  const workArea = screen.getPrimaryDisplay().workArea;
  overlayWindow = new BrowserWindow({
    width: OVERLAY_WIDTH,
    height: OVERLAY_HEIGHT,
    x: workArea.x + workArea.width - OVERLAY_WIDTH - OVERLAY_MARGIN,
    y: workArea.y + workArea.height - OVERLAY_HEIGHT - OVERLAY_MARGIN,
    show: false,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    hasShadow: false,
    resizable: false,
    movable: false,
    focusable: false,
    webPreferences: {
      preload: preloadPath(),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  // 'screen-saver' level floats above normal and fullscreen app windows.
  overlayWindow.setAlwaysOnTop(true, "screen-saver");
  overlayWindow.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  overlayWindow.loadFile(path.join(__dirname, "overlay.html"));
  overlayWindow.webContents.once("did-finish-load", () => {
    overlayWindow?.webContents.send("task-text", taskText);
    overlayWindow?.showInactive();
    if (isCapture && overlayWindow) captureFrames(overlayWindow);
  });
  overlayWindow.on("closed", () => {
    overlayWindow = null;
  });

  overlayFailsafe = setTimeout(() => {
    closeOverlay();
    showNextOverlay();
  }, OVERLAY_FAILSAFE_MS);
}

function closeOverlay(): void {
  if (overlayFailsafe) clearTimeout(overlayFailsafe);
  overlayFailsafe = null;
  if (overlayWindow && !overlayWindow.isDestroyed()) overlayWindow.destroy();
  overlayWindow = null;
}

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  // Launching the app while it is already running should do something
  // visible. A plain double-click in Finder doesn't spawn a second process
  // on macOS — it sends a reopen event ("activate"); second-instance only
  // covers CLI / `open -n` launches. Handle both.
  app.on("second-instance", () => openInputWindow());
  app.on("activate", () => {
    const visible = BrowserWindow.getAllWindows().some(
      (win) => win.isVisible() && win !== overlayWindow,
    );
    if (!visible) openInputWindow();
  });

  app.whenReady().then(() => {
    if (process.platform === "darwin") app.dock?.hide();
    createTray();

    ipcMain.on(
      "set-reminder",
      (
        _event,
        payload: { minutes: number; seconds: number; text: string; repeat: boolean },
      ) => {
        const minutes = Number(payload?.minutes) || 0;
        const seconds = Number(payload?.seconds) || 0;
        const text = String(payload?.text ?? "").trim();
        const repeat = Boolean(payload?.repeat);
        const ms = Math.round((minutes * 60 + seconds) * 1000);
        if (ms < 1000 || text.length === 0) return;
        scheduleReminder(ms, text, repeat);
        inputWindow?.close();
      },
    );

    ipcMain.on("cancel-input", () => inputWindow?.close());
    ipcMain.handle("get-reminders", () => reminderList());
    ipcMain.on("cancel-reminder", (_event, id: number) => cancelReminderById(Number(id)));
    ipcMain.on("open-input", openInputWindow);
    ipcMain.on("open-tracker", openTrackerWindow);

    ipcMain.on("overlay-done", () => {
      closeOverlay();
      showNextOverlay();
    });

    if (isTestOverlay) {
      // Exercises the queue: the second fires while the first is playing.
      scheduleReminder(1500, "FINISH THE REPORT");
      scheduleReminder(4000, "SECOND REMINDER!");
    } else if (isTestRepeat) {
      // A repeating reminder must fire more than once; quit after two plays.
      scheduleReminder(2000, "REPEATING!", true);
      let plays = 0;
      ipcMain.on("overlay-done", () => {
        plays++;
        if (plays >= 2) app.quit();
      });
    } else if (isTestTracker) {
      // Dev aid: capture the tracker window with sample reminders, then quit.
      scheduleReminder(90_000, "Stretch your legs");
      scheduleReminder(25 * 60_000, "Drink water", true);
      scheduleReminder(75 * 60_000, "Call Ahmed back");
      openTrackerWindow();
      setTimeout(async () => {
        if (trackerWindow) {
          const fs = require("fs") as typeof import("fs");
          const dir = process.env.CAPTURE_DIR || path.join(process.cwd(), "captures");
          fs.mkdirSync(dir, { recursive: true });
          const image = await trackerWindow.webContents.capturePage();
          fs.writeFileSync(path.join(dir, "tracker.png"), image.toPNG());
        }
        app.quit();
      }, 1500);
    } else if (!app.getLoginItemSettings().wasOpenedAtLogin) {
      // Manual launch: open the form so starting the app visibly does
      // something. Auto-starts at login stay silent in the menu bar.
      openInputWindow();
    }
  });

  // Background utility: keep running when all windows are closed.
  app.on("window-all-closed", () => {});

  app.on("before-quit", () => {
    for (const reminder of reminders) clearTimeout(reminder.timer);
    closeOverlay();
  });
}
