// Warbeast Lab desktop shell.
// The game is served from an internal app:// address instead of file://, so the sprite manifest can be
// fetched and saves (browser storage) stay tied to one stable origin between launches.
const { app, BrowserWindow, protocol, net, shell, Menu } = require('electron');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

const ROOT = path.join(__dirname, 'game');
const START = 'app://warbeast/index.html';

protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } },
]);

if (!app.requestSingleInstanceLock()) app.quit();

let win = null;

function createWindow() {
  win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 640,
    backgroundColor: '#0b1720',
    title: 'Warbeast Lab',
    autoHideMenuBar: true,
    show: false,
    webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false },
  });
  win.once('ready-to-show', () => win.show());

  // F11 or Alt+Enter toggles fullscreen; Escape leaves it
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type !== 'keyDown') return;
    if (input.key === 'F11' || (input.alt && input.key === 'Enter')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (input.key === 'Escape' && win.isFullScreen()) win.setFullScreen(false);
  });

  // links to the outside world open in the player's own browser, never inside the game window
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith('app://')) { e.preventDefault(); if (/^https?:/.test(url)) shell.openExternal(url); } });

  win.loadURL(START);

  // automated smoke test used by the build: load, check the game booted, save a screenshot, quit
  if (process.env.WB_SMOKE) {
    win.webContents.once('did-finish-load', async () => {
      await new Promise(r => setTimeout(r, 6000));
      const ok = await win.webContents.executeJavaScript(
        `JSON.stringify({sprites: document.querySelectorAll('svg image').length, saves: Object.keys(localStorage).filter(k => k.startsWith('warbeast')).length, money: (document.querySelector('#money,.money,#fund')||{}).textContent||'', font: document.fonts.check('700 20px "Saira Condensed"'), title: document.title})`);
      console.log('SMOKE', ok);
      const img = await win.webContents.capturePage();
      require('node:fs').writeFileSync(process.env.WB_SMOKE, img.toPNG());
      app.quit();
    });
  }
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);
  protocol.handle('app', (req) => {
    let p = decodeURIComponent(new URL(req.url).pathname);
    if (!p || p === '/') p = '/index.html';
    const file = path.normalize(path.join(ROOT, p));
    if (!file.startsWith(ROOT)) return new Response('Not found', { status: 404 });
    return net.fetch(pathToFileURL(file).toString());
  });
  createWindow();
});

app.on('window-all-closed', () => app.quit());
