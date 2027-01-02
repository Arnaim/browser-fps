# Browser FPS — home playtest (v1.4.2)

The automated release gate verifies all three maps with real multiplayer connections. This checklist covers what CI cannot: your browser, connection, display, GPU and feel of the game.

## Quick start

- **Pages multiplayer:** https://arnaim.github.io/browser-fps/online.html
- **Direct server multiplayer:** https://arnaim-browser-fps-server.onrender.com/online.html
- **Offline practice:** https://arnaim.github.io/browser-fps/

The direct server link runs the same client and game protocol but from Render's origin. If Pages cannot complete `/health` yet direct hosting can, report that distinction. The direct version does not need a separate API key or account.

## 10-minute check

- [ ] Open Pages multiplayer. Under **Connection**, choose **Reset server address**, then **Check server**. It should say **Server reachable and compatible**.
- [ ] Choose **District 07**, create an **Invite room** with 2 CPU players, and enter. Walk, jump, shoot, swap weapons and confirm the bots move. Leave the room.
- [ ] Repeat a short match on **Orbital Hangar** and **Crimson Relay**. On Relay, try stairs, ramps, raised platforms and ground underpasses.
- [ ] In training, try **Eco (50%)**, **Low (75%)**, and **Auto** graphics. The map geometry and sight lines must stay the same. Note the FPS and whether movement feels smooth.
- [ ] On a phone (optional), check the touch controls, viewport scaling and menu readability.
- [ ] If Pages fails, click **Play multiplayer on the game server** in its connection section and repeat the same room test. If both work, prefer the Pages URL for normal sharing.

## What to send when reporting a problem

Give the map, game mode, graphics preset, browser, what you clicked, the exact visible error and whether the direct-hosted link worked. For network errors, open [Render health](https://arnaim-browser-fps-server.onrender.com/health) in a regular tab and say whether it shows JSON with `status: ok`, `version: 1.4.2`, `protocol: 17`, and `multiplayer: true`. No screenshots of private passwords or account settings are needed.

## What automated checks do not prove

CI Chromium uses a virtual/software graphics stack, not your physical integrated GPU. It does not guarantee a particular FPS, assess competitive balance or prove that every ISP/privacy extension can reach Render. The Render free plan may also sleep after inactivity. The server and Pages releases must share protocol **17**.
