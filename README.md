# Browser FPS

Tactical upgrade V8: [grounded industrial facilities for both maps](docs/TACTICAL_VISUALS.md). V1 textured materials and baked lighting; V2 distinctive warehouse silhouettes, closed freight shutters, framed passages, radio tower, service details and bridge crane. V3 replaces the astronaut and robotic avatars with four original articulated human operators, matching portraits and grounded uniforms. V4 adds eight original matte-finished fictional device silhouettes, matching held and first-person artwork, articulated gloves and visual power-module reload/switching. V5 adds layered original synthesized audio, spatial remote cues, surface-based footsteps, bounded impact particles and temporary marks. V6 introduces a shared responsive tactical menu, grouped deploy/loadout/settings panels, compact match HUD and hold-Tab scoreboard. V7 introduces a separate Control mode, server-owned round capture, first-to-five series and match-only equipment credits. V8 reduces idle rendering and network updates, removes redundant animation/particle work, improves adaptive resolution and alternates Control starting sides. FFA/team deathmatch and existing map geometry remain unchanged.

**Version 1.3.0 — vertical combat in Crimson Relay:** two opposing 2.4 m service decks add ramps, eight-step stairways, raised cover and ground-level underpasses. Shared movement, bot navigation, authoritative hit tests and client prediction support both levels. The minimap distinguishes overhead decks and allied elevation. The existing four operators, eight fictional energy devices, match modes and scalable graphics remain available. Protocol 16 requires matching client and server; see the [environment plan](docs/ENVIRONMENT_OVERHAUL.md), [game architecture](docs/GAME_ARCHITECTURE.md) and [release checklist](docs/RELEASE.md).

[Play Browser FPS](https://arnaim.github.io/browser-fps/) · [Direct multiplayer](https://arnaim-browser-fps-server.onrender.com/online.html) · [Home playtest checklist](docs/HOME_PLAYTEST.md)

**v1.4.2 release verification:** GitHub Pages and the Render server use protocol 17. The release workflow now verifies Render health and CORS preflight, two-player WebSocket synchronization on all three maps, and real Chromium joins from both Pages and the direct server. This avoids relying on browser unit tests alone. Physical GPU FPS and individual ISP/privacy restrictions still require manual checks.

### Environment overhaul M1

[Asset library preview](https://arnaim.github.io/browser-fps/asset-lab.html) — 142 curated CC0 models across ten collections, creator provenance, local GLB loading and a lazy orbit viewer. [Acquisition and map-expansion plan](docs/ENVIRONMENT_OVERHAUL.md). Current playable map geometry remains unchanged in M1.

### Slower combat balance (1.2.3)

Reduced standard multiplayer damage across all eight fictional devices: Pulse 17, Spark 11, Ion 28, Arc 23, Flare 24, Prism 13, Glint 15, Echo 9. Even the lightest full-health operator survives three individual hits from every device. Heavy, slow devices retain larger per-hit effects; class health, speed, ammo, shot cadence, hitboxes and collision stay unchanged. The server applies the same catalog to human and CPU participants. Training drones retain their existing separate practice damage. No hit-zone multipliers or protocol changes. Values are initial playtest tuning; combined attacks or pre-existing damage can still produce faster eliminations.

### Playable operator classes — initial balance

| Class | Max HP | Movement | Passive |
| --- | ---: | ---: | --- |
| Vanguard | 110 | 100% | 25% faster visual weapon recoil recovery |
| Scout | 85 | 115% | 32 m ally radar (others 18 m) |
| Engineer | 120 | 90% | +25% reserve ammunition, 20% shorter reload |
| Specter | 95 | 105% | 55% quieter footsteps, 0.12 s swap cooldown vs 0.18 s |

Server validates only the operator ID; class parameters are selected from the shared immutable catalog. Humans, CPU participants, offline training, respawn, Control round resets, purchases and local movement prediction use the same class rules. HUD health uses class maximum. Class selection does not alter hitboxes, weapon damage or fire cadence. Scout's radar does not reveal enemies, Vanguard's recovery is cosmetic only, and bots are not sound-aware. These are initial playtest values, not measured competitive balance.

### Multiplayer motion and frame pacing

The local camera advances on render time using the shared collision controller; 15 Hz authoritative snapshots reconcile pending inputs with a bounded, decaying visual correction. Spawn/round changes reset immediately, and prediction holds if snapshots go stale. The input deadline preserves 30 Hz cadence without burst catch-up. Camera orientation remains locally responsive; all hits, scores and movement validation stay server-owned. The first-person weapon uses smoother movement blending and cosmetic recoil; reduced motion also attenuates recoil and sprint sway. The connection HUD tooltip includes rolling p95 and maximum frame time, and slow-frame count, rather than relying solely on average FPS. The existing server tick, snapshot rate, gameplay balance and protocol are unchanged.

### Distinct fictional device feedback

Eight cosmetic profiles differentiate muzzle silhouette/color, flash timing, presentation recoil, synthetic firing/reload/impact audio, and hit particle patterns in both modes. Offline training adds reusable colored solid, dashed, dual and halo beam strips using actual ray endpoints. Remote avatars use matching short flashes; online confirmed-hit effects remain server-event driven. Reduced motion suppresses flashes and uses a single short thin training trace. No weapon statistics, gameplay recoil, hit logic, protocol, or server capacity changes. The existing particle pools and audio voice limits remain intact.

### Same-origin hosting fallback

If direct server health is accessible but the GitHub Pages game cannot make cross-origin requests, the existing game server can serve the built client from its own origin. On Render, use the free service's build command `npm ci --include=dev && npm run build` and retain `npm run server` and `/health`. After successful deployment, open `https://arnaim-browser-fps-server.onrender.com/online.html`. This is an alternative entry point for the same rooms and rules, not another service. A manually created Render service must have its build command updated in its dashboard; editing render.yaml alone does not change its configuration. Local verification: build, then run the server and open http://localhost:2567/online.html.

Original free-to-play browser arena FPS. Temporary project name; arena game with guest multiplayer. No accounts or paid assets planned.

## Prior foundation — v1.0.0 and arena artwork

**Layout lab:** [Try the experimental Orbital Hangar structure](https://arnaim.github.io/browser-fps/?map=hangar-layout). This completed layout now measures 60 × 60 m (expanded from 48 × 48 m based on playtest feedback). It has eight named zones, ten open doorways, a central hall, six connected side rooms and a live schematic. See [the design references and staged plan](docs/HANGAR_LAYOUT.md). The expanded Hangar is now shared between offline training and online matches; 4.2B.1 adds a ground-level Kenney cargo craft, industrial fixtures with shared collision, painted lanes, wall panels, docking equipment and a clearer central hall. 4.2B.2 adds twelve original solid freight, loader, maintenance, shelving and locker fixtures, fitted CC0 generator/vent/barrel details and marked routes across the three west rooms. 4.2B.3 completes the east-wing rooms with twelve solid flight-control, comms, server, reactor, battery, sleeping-pod, locker and mess fixtures, original instrument screens, marked routes, and seven fitted CC0 model placements. 4.2B.4 unifies the wall and ceiling details with six instanced batches and reduces offline HUD updates. Protocol 7 uses the new shared geometry; refresh your browser after deployment. The original layout lab link still works.

Crimson Relay now features a 48 × 48 m shared outpost with a central reactor, connected sectors, bulkheads, solar lanes and purpose-built terminals, generators and cargo art. Offline training is preserved. The online arena adds Colyseus public matchmaking, invite-code rooms, guest names, server-owned movement, jumping, firing, ammo, health, eliminations, respawns, scoreboards, smoothed snapshots, ping and a short reconnect window. Up to eight players per room and four rooms per process (configuration limits, NOT measured capacity). Four-minute free-for-all and team rounds, score limits, result intermission, optional private room bots and arena rotation are implemented. A public-only room directory, device-local preferences, reduced-motion option and an original provisional emblem improve the lobby and accessibility. A browser-local career grants XP for training and played online rounds, unlocking original HUD colors and suit trim. It is device-only, not a trusted global ranking or synchronized account, and uses no database. Optional touch joystick, look, hold and action buttons support mobile browsers; Eco and adaptive resolution modes reduce rendering cost without changing simulation, and scoreboard writes avoid unchanged state and outbound display snapshots are rounded to millimetre-equivalent game precision without changing simulation. Physical phone/UHD 630 validation is still needed. Bounded movement prediction reconciles the local view with authoritative acknowledged inputs; the server still owns collisions, scoring and combat. No ranked mode, persistent accounts or lag compensation yet. Choose Orbital Hangar or Crimson Relay for offline training, public matchmaking or private rooms. The server selects the authoritative map on room creation and sends its ID to all participants. Both maps share collision, spawn and hit-occlusion rules with the client. Original textured floors, modular wall panels, lighting, overhead structures, articulated armored avatars and an enhanced carbine are included. Version 0.4.1 integrates a curated Kenney/Quaternius CC0 bundle: eight models, original license notices, SHA-256 validation and procedural rendering fallbacks.

### Local test

Node.js 22.14+ (24 LTS recommended), WebGL 2 browser.
```sh
npm install
npm run dev
# Separate terminal:
npm run server
```
Open the Vite URL. Select Online Multiplayer, leave the local server URL as http://localhost:2567, enter a nickname and create an invite room. Join the code from another browser session. WASD move, Shift sprint, Space jump, mouse/arrows look, F/left click fire, Q/right click aim, R reload, Esc opens the menu (online play continues). Offline mode also supports K to reset.

### Deploy the free backend on Render

The frontend remains on GitHub Pages. The included render.yaml describes a **free** Node Web Service in Singapore with /health and no database. In Render Dashboard, create a Blueprint from this GitHub repository on main, verify the Free plan, and apply. Alternatively choose New Web Service and set region Singapore, runtime Node, build command npm install --omit=dev, start command npm run server, health path /health and NODE_VERSION=24. Do not select paid resources. Copy the assigned HTTPS service URL into the online lobby's Server URL field. The public client defaults to https://arnaim-browser-fps-server.onrender.com. Local development defaults to localhost:2567. Share the invite link, which includes the server URL and room code. The free service may sleep; join again if the cold start causes a timeout. Never expose credentials; no secret key is required. Free-tier limits and actual concurrent-player performance must be tested. Rooms and scores are ephemeral.

### Verification and release

See [release checklist](docs/RELEASE.md). The local bounded capacity smoke is included in npm test; it verifies the configured four-room/eight-player caps, not a guaranteed hosted concurrent-player capacity. Perform a two-client hosted smoke and optional isolated public CPU lifecycle check after Render and Pages have both deployed the release.

```sh
npm test
npm run build
npx playwright install --with-deps chromium
npm run test:browser
```
Checks cover controller/combat math, malformed input, cover occlusion, live multi-client server integration, offline browser gameplay, and independent browser sessions joining a local backend. GitHub Pages only publishes the static production build after the test workflow passes. The committed lockfile makes CI dependency installation reproducible.

### Credits
[Credits](CREDITS.md) and [roadmap](docs/ROADMAP.md). Original arena, avatars, carbine and synthesized cues; Three.js and Colyseus open-source dependencies. The supplied CC0 asset archive is verified by scripts/prepare-assets.mjs and extracted before Vite dev/build. Keep browser-fps-assets.zip at the repository root. See CREDITS.md and the vendor manifest. MIT project code; third-party assets retain their licenses.

The original game collision and combat rules remain unchanged; the imported scenery is cosmetic. The astronaut has articulated limb nodes animated by the existing snapshot-driven client. The carbine retains existing recoil, flash, aim and reload animations. Eight fictional energy devices are available, including the original Pulse Carbine, Spark Projector and Ion Caster. They use server-validated game-only loadouts with unique visual and sound cues, and short fixed-budget cosmetic energy bursts.
