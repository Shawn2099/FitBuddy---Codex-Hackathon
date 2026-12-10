// Small, fixed bridge from the FitBuddy pages to the desktop shell. No Node access for the pages.
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("fitbuddyDesktop", {
  open: (hash) => ipcRenderer.send("app:open", String(hash ?? "")),
  togglePet: () => ipcRenderer.send("pet:toggle"),
  setShape: (rects) => ipcRenderer.send("pet:shape", rects),
  move: (dx, dy) => ipcRenderer.send("pet:move", { dx: Number(dx) || 0, dy: Number(dy) || 0 }),
  menu: () => ipcRenderer.send("pet:menu"),
});
