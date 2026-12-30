# Public playable release 1.0.0

- Static client: https://arnaim.github.io/browser-fps/
- Free Singapore backend: https://arnaim-browser-fps-server.onrender.com/health
- Temporary Browser FPS name and original emblem; no paid assets/accounts/hosting. Runtime dependency notices are included in the generated `third-party-notices.txt`, with credited CC0 artwork notices shipped alongside the asset manifest.
- Two themed arenas, three fictional energy loadouts, offline practice, public and private FFA/team rounds, optional CPU participants in private rooms, private map rotation, public room directory, local career and cosmetic themes, keyboard/mouse or optional touch controls.
- Run `npm ci`, `npm test`, `npm run build`, and `npm run test:browser` in CI. The capacity test exercises four local rooms of eight separate clients and rejects an additional room; it is not a hosted SLA. The browser tests exercise isolated multiplayer contexts, assets, touch emulation and rendering statistics.
- After deployment, verify the public Pages client version and Render `/health` version/protocol. From the repo, run `npm run smoke:hosted -- https://arnaim-browser-fps-server.onrender.com`; this opens exactly two temporary QA clients, checks shared snapshots and movement, then leaves.
- Low-end hardware goal is 30–60 FPS on Intel UHD 630, unmeasured physically; use Eco/Auto and reduced-motion settings if necessary. Touch is emulated in CI and still needs a real phone playtest. Browser software render samples are not device benchmarks.
- Free backend can sleep, and all rooms/score state is ephemeral; local career remains on the browser only. Actual hosted concurrent-player capacity beyond the small smoke is unverified. No ranked matchmaking, synchronized accounts, or lag compensation. Bounded movement prediction is visual-only and reconciles with the server.
- Keep the previous deployment available until the new client and backend are confirmed. Refresh older cached tabs if protocol mismatch appears.
