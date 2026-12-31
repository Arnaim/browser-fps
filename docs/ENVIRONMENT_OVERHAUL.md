# Environment overhaul — M1 acquisition and map-production plan
## Acquired and committed
42 self-contained GLB models (1,622,268 bytes of model data) from three original CC0 creator repositories. Existing 15 legacy models remain separate. Model count excludes license texts, textures inside GLB, and candidate packs.
| Collection | Creator | Verified model count | Purpose |
|---|---|---:|---|
| Low Poly City Kit | Kayque Rotondo | 16 | Vehicles, street infrastructure and props |
| Nature & Countryside | Kayque Rotondo | 16 | Trees, desert terrain, rural structures and railway |
| KayKit Space Base Bits | Kay Lousberg | 10 | Trucks, landing pad, drilling rig, modular facility, solar equipment |
Source commits, original file paths, Git blob hashes and original CC0 notices are stored in assets/environment-library. City and nature GLBs are byte-for-byte copies. KayKit glTF files were repacked with their original binary geometry and PNG atlas into GLBs without changing geometry or materials. The build validates source manifest paths, hashes, file sizes, GLB structure, embedded textures and mesh budgets. The asset lab is at /asset-lab.html. It lazily renders a single selected model; the game itself does not load the new library yet.
## Additional candidate packs (not acquired)
The following creator pages explicitly list free CC0 content, but the actual downloadable archives have not been obtained/inspected in this environment. Do not count them as imported. Free tier only; do not copy paid tiers or rely on assets whose licensing is ambiguous.
- [Warehouse Essentials — 40 props](https://akashjikadra.itch.io/warehouse-essentials-40-stylized-3d-props)
- [Factory Simulator FREE Sample — 15 props](https://vuena.itch.io/factory-simulator-kit-free)
- [PSX Industrial Props Vol. 1 — 32 props](https://bigfatcaracal.itch.io/psx-industrial-props-vol-1)
- [Low poly household goods — 25 props](https://mastjie.itch.io/low-poly-household-goods)
- [Quaternius Sci-Fi Essentials — Standard](https://quaternius.itch.io/sci-fi-essentials-kit)
- [Quaternius Modular Sci-Fi MegaKit — free tier](https://quaternius.com/packs/modularscifimegakit.html)
- [Kenney Conveyor Kit](https://kenney-assets.itch.io/conveyor-kit)
Only use assets with confirmed redistribution rights. Download official free archives normally, preserve the license, select useful models, reject duplicate or incompatible styles, normalize transforms, fit the collision footprint, and use the same manifest integrity checks. Some packs intentionally contain scenery-only models; don't pretend sealed buildings are playable interiors. Other free packs may be added once the license and actual files are verified. Current total is an initial 42, not the eventual 100–150 target.
## Planned milestones
M2: Orbital Hangar 72 × 72 m; retain readable layout, replace box-like fixtures with equipment, make new rooms functional; separate collision walls and decoration. M3: Crimson Relay 64 × 64 m; enterable garages/warehouses, courtyards, desert rocks, solar/communications and actual vehicles. M4: vertical gameplay only after shared movement, collision, bot navigation, line-of-sight and server synchronization support ramps/stairs/platforms correctly. M5: District 07 original urban arena, enterable interiors using modular walls, furniture, streets and vehicles. Blackwood is a future candidate. M6: cross-mode collision, reachability, bot navigation, objective balance, network and renderer testing. Keep initial maps compact for eight participants; no changes to gameplay balance or server cost in M1.
## Performance and acceptance
No runtime third-party fetches, no new dependencies, no real-time shadows, no blanket loading of the entire library; reuse geometry/materials, avoid draw-call-heavy repeated props, measure physical UHD 630 and mobile separately from software-renderer CI. All 42 models are stored in the repository, but only assets selected by a map will be loaded into that scene. Visual verification of every model and actual FPS remains pending. Existing gameplay remains version 1.2.3 and protocol 13 in M1.
