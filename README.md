# Browser FPS

An original free-to-play browser-based 3D arena FPS in development. The project name is temporary. No accounts, payments, downloaded game client, or paid assets are planned for the initial release.

## Milestone 1 — foundation (v0.1.0)

A local offline 3D test arena with camera controls, WASD movement, basic wall/cover collision, frame-rate display, a sensitivity slider and adjustable render scale. The arena is built from original procedural primitives; there is no shooting, real multiplayer, mobile touch movement, persistent progression or imported art yet.

### Run locally

Requires Node.js 22.14+ (Node 24 LTS recommended) and a WebGL 2 capable browser.

```sh
npm install
npm run dev
```

Open the local URL shown by Vite (usually http://localhost:5173). Click **Enter test arena**. WASD moves, mouse or arrows look, Escape pauses. If the browser denies pointer lock, use the arrow keys instead. On phones the scene may render but controls are keyboard-only for now.

In another terminal:

```sh
npm run server
```

GET http://localhost:2567/health returns service status and protocol version. This is an HTTP foundation, not a multiplayer game server yet. Set PORT to override 2567.

### Verification

```sh
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:browser
```

On Linux CI, Playwright may require `npx playwright install --with-deps chromium`.
Direct dependency versions are constrained; a generated npm lockfile should be committed after the first clean install, before release. The test workflow is a gate, not evidence that checks passed until a successful run exists.

### Layout

- `client/`: renderer, controls, menu, and HUD (Three.js / TypeScript / Vite).
- `shared/`: map dimensions, movement constraints, protocol version; designed to be reused on the authoritative server.
- `server/`: Node HTTP health endpoint. Colyseus integration planned for M3; no fake online mode.
- `tests/`: movement, server and browser smoke tests.
- `public/assets/`: approved asset destination, currently empty.
- [Credits](CREDITS.md) and [roadmap](docs/ROADMAP.md).

Hosting: GitHub Pages for a static client and a separate free Node server (candidate: Render). Vite uses a relative base so the client can be hosted under a repository path. No cloud deployment has been enabled in M1.

License: MIT for project code; third-party assets keep their own licenses.
