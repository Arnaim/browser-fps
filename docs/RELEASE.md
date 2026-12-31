# Release checklist — Browser FPS 1.2.3
- Static client: https://arnaim.github.io/browser-fps/
- Free Singapore backend: https://arnaim-browser-fps-server.onrender.com/health
- Expected version 1.2.3, protocol 13. Refresh older 1.2.2 clients for matching balance display. Cached 1.2.1 clients use protocol 12 and must refresh. The previous 1.0 release uses protocol 7; cached tabs must refresh after the upgrade.
- Temporary Browser FPS name, original portraits, original map/art and CC0 model bundle with license notices; no paid services or accounts.
- A1–A6: four operators, eight fictional energy devices, separate primary/secondary magazines, ready/warmup/round/intermission, public FFA/team quick play, invite rooms, human-triggered CPU fill, bounded in-game CPU navigation, ally-only minimap, local cosmetic career and device-local statistics.
- Before deploying, run `npm ci`, `npm test`, `npm run build` and `npm run test:browser`. The capacity test exercises four local rooms of eight independent clients and rejects an additional room; it is not a hosted SLA. Browser tests exercise independent sessions, assets, touch emulation and renderer statistics.
- Before merging, preserve the 1.0 main commit and verify the integrated release candidate CI. Pages publishes only after its main build/tests pass; Render auto-deploy may complete at a different time. The client health preflight and server protocol rejection prevent incompatible joins. A brief compatibility window during rollout is possible; do not declare completion until BOTH public endpoints report the new version.
- After both deployments, run `npm run smoke:hosted -- https://arnaim-browser-fps-server.onrender.com --public`. The smoke opens exactly two temporary QA clients in a private room, verifies ready-up, shared state and remote movement, operator and slot switching, then leaves. The optional third, isolated public QA room checks CPU fill, active in-game bot movement and directory removal on last human exit. Do not stress or enter existing players' sessions.
- Low-end hardware goal 30–60 FPS on Intel UHD 630 remains unmeasured physically; Auto/Eco and reduced motion are available. Browser software renderer samples are not physical benchmarks. Touch is emulated in CI and needs a real phone playtest. On poor frame rates, offline simulation substeps are bounded instead of clamping each rendered frame to 50ms.
- Free backend may sleep, all active rooms and match data are ephemeral; career remains on the browser, not a global account. Actual hosted concurrent player capacity beyond small smoke remains unverified. No ranked matchmaking, synchronized accounts or full lag compensation.
- If rollout fails, keep the previous main commit available for a coordinated rollback and do not report a successful release.

### V7 coordinated release
Version 1.2.0 uses protocol 12 for the new Control snapshot and purchase event. Wait for the matching hosted server and Pages builds; smoke-check `/health` and a two-client Control room, confirm shop purchase, active-phase lock, capture result and next round before declaring live verification complete. Older cached clients must refresh. Objective prices and timing are initial playtest values.

### V8 acceptance
Verify V8 CI including active four-room test and frame-budget checks. Compare both deployed endpoint versions and run small hosted smoke; use the existing Eco preset on real low-end hardware and record FPS in both maps and multiplayer. Review alternating Control sides and credit economy through real play. Do not treat headless software-rendered tests as a hardware benchmark or the local room test as a hosted SLA.

### Hosted connection recovery
The connection panel provides a reset, a direct /health link, and a check-only action. The client retries transient health failures or startup responses up to three attempts, with a 35-second request timeout, and distinguishes health and matchmaking failures. It never silently retries a room creation or join. Save a custom server address only after a successful join. A hosted browser smoke is required before claiming public multiplayer readiness.

### Class update
Verify each class's maximum health, movement speed, reserve and reload rules in training and private matches, including bots and respawns. Confirm ally-only radar, Scout range, Specter audio and swap timing, and unchanged damage/hitboxes. Confirm class-aware prediction and Control round resets. Manual playtesting remains required.

### Combat balance 1.2.3
Verify server-owned per-hit health and elimination count, all 32 class/device combinations survive three individual hits from full health, and both human and bot participants use the same damage catalog. Timing and physical play feel still need manual testing. Training drone damage is separate and unchanged.
