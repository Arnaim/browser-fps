# Environment overhaul — M1 acquisition and map-production plan
## Acquired and committed
42 self-contained GLB models (1,622,268 bytes of model data) from three original CC0 creator repositories. Existing 15 legacy models remain separate. Model count excludes license texts, textures inside GLB, and candidate packs.
| Collection | Creator | Verified model count | Purpose |
|---|---|---:|---|
| Low Poly City Kit | Kayque Rotondo | 16 | Vehicles, street infrastructure and props |
| Nature & Countryside | Kayque Rotondo | 16 | Trees, desert terrain, rural structures and railway |
| KayKit Space Base Bits | Kay Lousberg | 10 | Trucks, landing pad, drilling rig, modular facility, solar equipment |
Source commits, original file paths, Git blob hashes and original CC0 notices are stored in assets/environment-library. City and nature GLBs are byte-for-byte copies. KayKit glTF files were repacked with their original binary geometry and PNG atlas into GLBs without changing geometry or materials. The build validates source manifest paths, hashes, file sizes, GLB structure, embedded textures and mesh budgets. The asset lab is at /asset-lab.html. It lazily renders a single selected model; the game itself does not load the new library yet.
## User-supplied expansion — 100 additional models
The uploaded browser-fps-environment-expansion.zip contains 100 self-contained GLBs (18,752,344 model bytes), original CC0 notices from seven free packs, and provenance with source archive/file SHA-256 hashes, original dependencies, packed hashes, mesh counts and texture dimensions. Geometry and scene data retained; oversized textures reduced to 256 px maximum. The exact archive SHA-256 is 379be8e26f74a39774e93024cd395a5282466c1c27f4f6a07586ce75050006ae. The build accepts only the reviewed archive, validates each model and emits assets under the existing same-origin catalog.
| Collection | Count |
|---|---:|
| Quaternius Modular Sci-Fi MegaKit (Standard) | 18 |
| Quaternius Downtown City MegaKit (Standard) | 18 |
| Quaternius Sci-Fi Essentials (Standard) | 8 |
| Warehouse Essentials | 20 |
| Household Goods | 12 |
| Kenney Conveyor Kit | 12 |
| PSX Industrial Props | 12 |
The combined curated library now has 142 models across ten collections (approximately 19.4 MiB of model data, excluding the original 15 legacy assets). The missing Factory Simulator sample is not required and is excluded. No paid packs. All models are still preview/library assets; no map collision or placement changes in M1.
## Planned milestones
M2: Orbital Hangar 72 × 72 m; retain readable layout, replace box-like fixtures with equipment, make new rooms functional; separate collision walls and decoration. M3: Crimson Relay 64 × 64 m; enterable garages/warehouses, courtyards, desert rocks, solar/communications and actual vehicles. M4: vertical gameplay only after shared movement, collision, bot navigation, line-of-sight and server synchronization support ramps/stairs/platforms correctly. M5: District 07 original urban arena, enterable interiors using modular walls, furniture, streets and vehicles. Blackwood is a future candidate. M6: cross-mode collision, reachability, bot navigation, objective balance, network and renderer testing. Keep initial maps compact for eight participants; no changes to gameplay balance or server cost in M1.
## Performance and acceptance
No runtime third-party fetches, no new dependencies, no real-time shadows, no blanket loading of the entire library; reuse geometry/materials, avoid draw-call-heavy repeated props, measure physical UHD 630 and mobile separately from software-renderer CI. All 142 models are stored in the repository, but only assets selected by a map will be loaded into that scene. Visual verification of every model and actual FPS remains pending. Existing gameplay remains version 1.2.3 and protocol 13 in M1.

## M2B implementation candidate
The arena now has a 72 × 72 m outer boundary and eight additional solid fixtures (42 total), with extended side rooms and hall ends. Existing ten doors, spawn coordinates and core routes are retained. Outer cladding and utilities move with the perimeter. Shared geometry controls client/server movement and bot navigation; protocol 14 prevents old geometry clients from joining. M2B is not the final art overhaul: new geometry still uses existing fixture builders and awaits runtime visual, reachability and multiplayer verification. Do not publish mixed client and server versions.

## M2D graphics candidate
Both training and online modes have Auto, Eco (50%), Low (75%), Medium (100%), High (125%), and Ultra (150%) render scales. Auto retains the existing 50–100% frame-rate feedback loop. Texture filtering and particle density independently follow the preset or can be overridden; anisotropy is clamped to the device capability, and hit particles retain bounded pools and minimum visible feedback. Settings persist independently for training and online. No cover, material visibility, fog, geometry, network or collision changes. Real-time shadows and post-processing are deliberately not enabled in this step; their performance and visibility impact require separate review. CI tests exercise settings and loaded fixtures but do not establish physical GPU FPS.

## M3A — Crimson Relay expansion candidate
Expanded the arena from 48 × 48 m to 64 × 64 m with 35 shared fixtures, two roofed and enterable 9 × 15 m service buildings (two entrances each), enlarged outdoor yards, a fitted cargo truck and two rock formations. The original central routes, six portals, control point, training spawn and eight multiplayer spawns are retained. Conservative rectangular cover proxies match the existing shared movement and hit-testing architecture; this is not triangle collision. Protocol 15 isolates incompatible map versions. Browser tests verify both structures and three loaded models; shared tests verify room access, bot routing and full floor connectivity. M3B additional industrial props, materials and visual detailing, and hardware playtesting remain pending.

## M3B — Industrial detailing candidate
Four of the existing cover footprints now contain fitted industrial equipment: service drilling rig, cable reel, auxiliary solar equipment and a warehouse conveyor. Their enclosing frames, procedural fallbacks and authoritative rectangular cover remain present at all graphics presets. The garage and warehouse receive distinct floor finishes, lane and threshold markings, overhead light fixtures, corrugated back-wall details, and interior signage. Two sandstone formations, a water tower and a utility pole are loaded as exterior scenery beyond the playable perimeter. Existing five legacy Relay props and three M3A fitted props are retained; eight new fitted placements use seven unique catalog models. Perimeter facade trim and conduits now follow the 64m extent. No shared geometry, movement, hit rules, protocol or spawn changes; collision is still conservative rather than triangle-accurate. Browser checks require all eight new models to load in both clients and retain all detail across Eco/High presets. Physical GPU performance and visual playtesting remain pending.
