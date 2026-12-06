// Isolated native renderer harness: real preload, no production account/backend.
const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('node:path');
app.setPath('userData', process.env.ALGOLOOM_ELECTRON_QA_PROFILE);
app.disableHardwareAcceleration();
global.__qaRecentReads = 0;
for (const [channel, handler] of Object.entries({
  'auth-storage:get': () => null,
  'auth-storage:set': () => undefined,
  'auth-storage:remove': () => undefined,
  'desktop:get-recent-files': () => { global.__qaRecentReads++; return []; },
  'desktop:get-app-version': () => '1.0.7',
  'desktop:get-update-state': () => null,
})) ipcMain.handle(channel, handler);
app.whenReady().then(() => {
  global.__qaWindow = new BrowserWindow({
    width: 1440, height: 900, show: false,
    webPreferences: {
      preload: path.resolve(__dirname, '../../../electron/dist/preload.js'),
      contextIsolation: true, nodeIntegration: false, sandbox: true,
    },
  });
  // Playwright installs its isolated fake auth before loading the actual bundle.
  void global.__qaWindow.loadURL('about:blank');
});
app.on('window-all-closed', () => app.quit());
