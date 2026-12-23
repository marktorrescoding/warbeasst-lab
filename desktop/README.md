# Warbeast Lab: desktop build (for Steam)

The desktop app wraps the web game (`../index.html` and `../art`) in Electron so it runs offline as a normal program.

## Build

```bash
cd desktop
npm install
npm run pack:win     # -> dist/Warbeast Lab-win32-x64/  (Warbeast Lab.exe)
npm run pack:linux   # -> dist/Warbeast Lab-linux-x64/  (Warbeast Lab)
npm start            # run it locally
```

`build-game.mjs` copies the game into `desktop/game` and swaps the Google Fonts link for bundled font files, so nothing loads from the internet. Rebuild after every change to the game.

## How it works

- The game is served from an internal `app://warbeast/` address, not `file://`, so the sprite manifest loads and saves stay tied to one origin.
- Saves are the game's normal browser storage, kept in the player's app-data folder:
  - Windows: `%APPDATA%\Warbeast Lab\Local Storage`
  - Linux / Steam Deck: `~/.config/Warbeast Lab/Local Storage`
- F11 or Alt+Enter toggles fullscreen. Outside links open in the player's browser.

## Steamworks settings

- **Installation > General Installation > Launch Options:** executable `Warbeast Lab.exe`, operating system Windows.
- **SteamPipe > Depots:** use the default Windows depot. Steam Deck runs the Windows build through Proton; a Linux depot can be added later with the Linux zip.
- **Upload:** SteamPipe > Builds > upload the zip of `dist/Warbeast Lab-win32-x64` (files at the zip root), then set the build live on the `default` branch.
- **Steam Cloud (optional):** Auto-Cloud with root `WinAppDataRoaming`, subdirectory `Warbeast Lab/Local Storage`, pattern `*`, recursive.

## Still to do before release

- App icon (`.ico` for Windows).
- Steam achievements and the overlay via the Steamworks SDK (for example `steamworks.js`).
- Controller support.
