# Browser FPS

[Play the development build](https://arnaim.github.io/browser-fps/)

Original free-to-play browser arena FPS in development. Temporary project name; no downloads, accounts, payments, or paid assets are planned for the initial release.

## Milestone 2 — offline combat foundation (v0.2.0)

A 3D training arena with sprint, jump/gravity, obstacle collision, a procedural first-person pulse carbine, aiming, recoil, cell reloading, six practice drones, hit markers, score/accuracy, optional drone return fire, health and respawning. Original synthesized cues cover shots, movement, hits and reloads. Multiplayer and mobile controls are not implemented yet. Maps and final character/weapon assets will be integrated later.

### Controls

| Action | Control |
|---|---|
| Move | WASD |
| Look | Mouse, or arrow keys |
| Sprint / jump | Shift + W / Space |
| Fire / aim | Left / right mouse button, or F / Q |
| Reload | R |
| Reset training | K |
| Pause | Escape |

Drone return fire can be disabled in the pause menu. On defeat, respawn at the starting point with health and ammunition restored; K resets score and the arena. No real combat with other users yet.

### Local development

Node.js 22.14+ (24 LTS recommended), WebGL 2 browser.

```sh
npm install
npm run dev
```

Open the URL displayed by Vite (typically localhost:5173). In another terminal, `npm run server` starts the development health endpoint on port 2567 (override with PORT). GET /health reports milestone/protocol and explicitly indicates that multiplayer is not yet enabled.

### Verification

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

On Linux CI, Playwright may require `npx playwright install --with-deps chromium`. A generated lockfile is still required for reproducible releases. The GitHub Pages workflow tests and builds main before deploying its static output. Live availability must be verified separately from CI.

### Layout

- `client/`: Three.js rendering, UI, controls, procedural first-person viewmodel, synthesized audio.
- `shared/`: original arena data and deterministic movement/controller and combat-state rules for future authoritative networking.
- `server/`: HTTP health foundation; Colyseus planned for M3.
- `tests/`: unit, server and Chromium smoke checks.
- `public/assets/`: verified asset manifest (empty until licensed artwork imports).
- [Credits](CREDITS.md) and [roadmap](docs/ROADMAP.md).

Hosting: static frontend on GitHub Pages; separate free backend host to be evaluated during M3. MIT project code; third-party assets retain their licenses.
