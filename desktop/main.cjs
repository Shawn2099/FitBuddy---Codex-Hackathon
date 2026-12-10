// FitBuddy desktop shell: the app in a normal window, plus the buddy as a borderless, transparent,
// always-on-top desktop pet. Only the buddy's own pixels take clicks (window shape); the rest of the
// screen stays usable. Both windows load the local server, so they share storage and live events.
// Run: npm run desktop   (the server must be running; start.sh does both)
const { app, BrowserWindow, ipcMain, screen, session, Menu } = require("electron");
const path = require("node:path");

const BASE = process.env.FITBUDDY_URL || "http://localhost:3000";
const PET = { w: 360, h: 420 };
const PRELOAD = path.join(__dirname, "preload.cjs");
const ICON = path.join(__dirname, "..", "public", "icon-512.png");

if (process.platform === "linux") app.commandLine.appendSwitch("enable-transparent-visuals");

let mainWin = null;
let petWin = null;

function createMain(hash = "#/today") {
  mainWin = new BrowserWindow({
    width: 1320,
    height: 860,
    title: "FitBuddy",
    icon: ICON,
    autoHideMenuBar: true,
    backgroundColor: "#fbf9f4",
    webPreferences: { preload: PRELOAD },
  });
  mainWin.loadURL(`${BASE}/${hash}`);
  mainWin.on("closed", () => (mainWin = null));
}

function showMain(hash) {
  if (!mainWin) return createMain(hash);
  if (hash) mainWin.webContents.executeJavaScript(`location.hash = ${JSON.stringify(hash)}`);
  if (mainWin.isMinimized()) mainWin.restore();
  mainWin.show();
  mainWin.focus();
}

function createPet() {
  const { workArea } = screen.getPrimaryDisplay();
  petWin = new BrowserWindow({
    width: PET.w,
    height: PET.h,
    x: workArea.x + workArea.width - PET.w - 12,
    y: workArea.y + workArea.height - PET.h,
    transparent: true,
    backgroundColor: "#00000000",
    frame: false,
    hasShadow: false,
    resizable: false,
    maximizable: false,
    minimizable: false,
    fullscreenable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    title: "FitBuddy buddy",
    icon: ICON,
    webPreferences: { preload: PRELOAD, backgroundThrottling: false },
  });
  petWin.setAlwaysOnTop(true, "screen-saver");
  petWin.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  petWin.loadURL(`${BASE}/pet.html`);
  petWin.on("closed", () => (petWin = null));
}

function togglePet() {
  if (!petWin) return createPet();
  if (petWin.isVisible()) petWin.hide();
  else petWin.showInactive();
}

// The pet page reports the rectangles of its visible parts; everything else is see-through and click-through.
ipcMain.on("pet:shape", (e, rects) => {
  if (!petWin || e.sender !== petWin.webContents) return;
  const clean = rects
    .map((r) => ({ x: Math.max(0, Math.floor(r.x)), y: Math.max(0, Math.floor(r.y)), width: Math.ceil(r.width), height: Math.ceil(r.height) }))
    .filter((r) => r.width > 0 && r.height > 0);
  petWin.setShape(clean.length ? clean : [{ x: 0, y: 0, width: 1, height: 1 }]);
});

// Drag the pet by its body: the page sends pointer deltas in screen pixels.
ipcMain.on("pet:move", (e, { dx, dy }) => {
  if (!petWin || e.sender !== petWin.webContents) return;
  const [x, y] = petWin.getPosition();
  petWin.setPosition(Math.round(x + dx), Math.round(y + dy));
});

ipcMain.on("app:open", (_e, hash) => showMain(typeof hash === "string" && hash.startsWith("#/") ? hash : "#/today"));
ipcMain.on("pet:toggle", () => togglePet());
ipcMain.on("pet:menu", async () => {
  // The pet page keeps the posture switch in its localStorage; read it for the menu label and flip it by event.
  const postureOn = await petWin?.webContents.executeJavaScript(`localStorage.getItem("fitbuddy:posture-watch") === "on"`).catch(() => false);
  Menu.buildFromTemplate([
    { label: "Open FitBuddy", click: () => showMain() },
    { label: "Start a desk snack", click: () => showMain("#/setup?mode=desk") },
    {
      label: `Posture watch: ${postureOn ? "on" : "off"}`,
      click: () => petWin?.webContents.executeJavaScript(`window.dispatchEvent(new Event("fitbuddy:posture-toggle"))`),
    },
    { label: "Hide buddy", click: () => petWin?.hide() },
    { type: "separator" },
    { label: "Quit FitBuddy", click: () => app.quit() },
  ]).popup({ window: petWin ?? undefined });
});

app.whenReady().then(() => {
  // Camera + mic for workouts and the voice coach; everything else stays denied.
  const allowed = new Set(["media", "notifications", "fullscreen"]);
  session.defaultSession.setPermissionRequestHandler((_wc, permission, cb) => cb(allowed.has(permission)));
  session.defaultSession.setPermissionCheckHandler((_wc, permission) => allowed.has(permission));
  createMain();
  // Transparent windows on Linux need the compositor to be ready.
  setTimeout(createPet, 400);
});

app.on("window-all-closed", () => app.quit());

// Dev checks: forward page errors to this terminal; FITBUDDY_SHOT=<dir> saves both windows and quits.
app.on("web-contents-created", (_e, wc) => {
  wc.on("console-message", (event) => {
    if (event.level === "error" || event.level === "warning") console.log(`[page ${event.level}] ${event.message}`);
  });
});
if (process.env.FITBUDDY_SHOT) {
  setTimeout(async () => {
    const fs = require("node:fs");
    for (const [name, win] of [["app", mainWin], ["pet", petWin]]) {
      if (!win) continue;
      const img = await win.webContents.capturePage();
      fs.writeFileSync(path.join(process.env.FITBUDDY_SHOT, `desktop-${name}.png`), img.toPNG());
      console.log(`saved ${name}`, win.getBounds());
    }
    app.quit();
  }, Number(process.env.FITBUDDY_SHOT_MS) || 9000);
}
