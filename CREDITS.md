# Credits and asset licensing

## Shipped content — milestones 1–4
Two themed arenas, original floor textures, modular environment props, training drones, original articulated multiplayer avatars, fictional energy carbine model, interface elements and synthesized audio cues are original procedural work for this project. No third-party art, fonts, sound recordings or music have been imported. Project code is MIT licensed.

## Runtime library
- [Three.js](https://threejs.org/) — Three.js contributors (MIT). Distributed through npm; preserve package license notices when releasing.
- [Colyseus](https://colyseus.io/) — Colyseus contributors (MIT); server core, WebSocket transport and client SDK. Preserve package license notices.
- Development tools: TypeScript, Vite, Playwright, Node.js and type definitions, under their respective licenses.

## Candidate asset packs — not imported yet
The Kenney Space Kit creator page identifies the pack as CC0; the actual archive could not be retrieved (HTTP 403 on GitHub Actions). No third-party models were imported. Do not mark any pack as shipped until the archive and exact files have been inspected.
Before importing, verify the actual downloaded archive, license, author, permitted redistribution and exact file names. Credit the creator even when CC0 does not require attribution.

| Pack | Creator | Intended use | Source |
| --- | --- | --- | --- |
| Modular Sci-Fi Megakit (free subset only) | Quaternius | Environments | https://quaternius.com/packs/modularscifimegakit.html |
| Ultimate Modular Sci-Fi Pack | Quaternius | Environment pieces | https://quaternius.com/packs/ultimatemodularscifi.html |
| Ultimate Space Kit | Quaternius | Characters and props | https://quaternius.com/packs/ultimatespacekit.html |
| Sci-Fi Essentials Kit (free subset only) | Quaternius | Robots and props | https://quaternius.com/packs/scifiessentialskit.html |
| Sci-Fi Modular Gun Pack | Quaternius | Fictional weapon models | https://quaternius.com/packs/scifimodularguns.html |
| Animated Guns Pack | Quaternius | Fictional weapon models | https://quaternius.com/packs/animatedguns.html |
| Blaster Kit | Kenney | Sci-fi props | https://kenney-assets.itch.io/blaster-kit |
| Sci-Fi Sounds | Kenney | Sound effects | https://kenney.nl/assets/sci-fi-sounds |
| Interface Sounds | Kenney | UI feedback | https://kenney.nl/assets/interface-sounds |
| Impact Sounds | Kenney | Impacts | https://kenney.nl/assets/impact-sounds |
| Weird Sci-Fi SFX | ognomo | Sound effects | https://ognomo.itch.io/weird-sci-fi-sfx-pack |

## Import requirements
Record each used file in `public/assets/manifest.json`: creator, pack, original URL, license identifier, retained license path, asset path, modification notes. Bundle only required assets. Keep original notices under `public/assets/licenses/`. Never include paid-only content or assets without confirmed redistribution rights.
