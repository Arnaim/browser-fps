# Credits and asset licensing

## Shipped content — milestones 1–10
Two themed arenas, original floor textures, modular environment props, training drones, original articulated multiplayer avatars, fictional energy-device models, interface elements, original provisional emblem, cosmetic themes and synthesized audio cues are original procedural work for this project. Original procedural fallbacks are retained. The selected CC0 third-party artwork below is extracted from the verified asset bundle at build time. No third-party music or sound recordings are included. Project code is MIT licensed.

## Runtime library
- [Three.js](https://threejs.org/) — Three.js contributors (MIT). Distributed through npm; the release build includes collected [runtime package notices](https://arnaim.github.io/browser-fps/third-party-notices.txt).
- [Colyseus](https://colyseus.io/) — Colyseus contributors (MIT); server core, WebSocket transport and client SDK. The release build includes collected runtime notices.
- Development tools: TypeScript, Vite, Playwright, Node.js and type definitions, under their respective licenses.

## Architecture candidate A1
Vanguard previously used the credited Kenney astronaut. Tactical visuals V3 replaces all four operators with original low-poly human geometry, shared per-operator mesh caches, articulated limbs and original matching vector portraits. The astronaut remains in the credited asset archive, but is no longer used as the active player model. No new third-party operator assets added.

## Architecture candidate A2
Seven additional selected Quaternius Sci-Fi Modular Gun Pack low-poly GLBs, repackaged from the user-supplied original CC0 glTF archive. Exact original paths, bytes and SHA-256 hashes are recorded in the extended manifest in `browser-fps-assets.zip`. These are visual game models for fictional energy devices; game-only rules are separate.

## Tactical visuals V4
Original procedural fictional device artwork now replaces the older imported weapon models in active first- and third-person presentation. Shared cached meshes, cloth sleeves and gloved hands, and visual power-module animations are original project art. The credited CC0 models remain in the verified asset archive; no new third-party model or texture is required.

## Tactical visuals V5
Original generated PCM game cues and ambient loops, particle effects, stylized flashes and cosmetic impact marks. No recordings, commercial audio libraries or external audio requests.

## Imported models — CC0 1.0 Universal
- Kenney, [Space Kit 2.0](https://kenney.nl/assets/space-kit): astronautA, barrel, satelliteDish_large, craft_cargoA, machine_generator.
- Quaternius, [Sci-Fi Modular Gun Pack](https://quaternius.com/packs/scifimodularguns.html): AR_1.
- Quaternius, supplied space-themed archive ([Ultimate Space Kit page](https://quaternius.com/packs/ultimatespacekit.html); bundled License.txt heading says Ultimate Platformer Pack): SolarPanel_Ground and Roof_VentR.
Original Kenney GLBs are unmodified. Selected Quaternius self-contained glTF models are repackaged to binary GLB with geometry and materials unchanged. Original license notices, exact paths and SHA-256 hashes accompany the generated vendor manifest at assets/vendor/manifest.json. All models are from the user's supplied archives. See [CC0](https://creativecommons.org/publicdomain/zero/1.0/). No attribution is required, but we credit both creators.

## Environment overhaul M1 — CC0 library
42 additional models: 16 from [Low Poly City Kit](https://github.com/kayquer/kit-cidade-lowpoly), 16 from [Nature & Countryside](https://github.com/kayquer/nature-countryside-low-poly-3d-models), both by Kayque Rotondo, and 10 from [KayKit Space Base Bits](https://github.com/KayKit-Game-Assets/KayKit-Space-Base-Bits-1.0) by Kay Lousberg. See assets/environment-library for original notices, exact pinned source paths/commits and original and packed blob hashes. KayKit geometry and texture are repacked as self-contained GLB; city/nature are unmodified. These models are currently for the asset lab and future map placements; the existing playable arenas are unchanged.

### User-supplied expansion (100 additional CC0 models)
- Quaternius: [Modular Sci-Fi MegaKit](https://quaternius.itch.io/modular-sci-fi-megakit) (18), [Downtown City MegaKit](https://quaternius.itch.io/downtown-city-megakit) (18), [Sci-Fi Essentials Kit](https://quaternius.itch.io/sci-fi-essentials-kit) (8), free Standard editions.
- Akash Jikadra: [Warehouse Essentials](https://akashjikadra.itch.io/warehouse-essentials-40-stylized-3d-props) (20).
- samusaa: [Low Poly Household Goods](https://mastjie.itch.io/low-poly-household-goods) (12).
- Kenney: [Conveyor Kit](https://kenney-assets.itch.io/conveyor-kit) (12).
- BigFatCaracal: [PSX Industrial Props Vol. 1](https://bigfatcaracal.itch.io/psx-industrial-props-vol-1) (12).
The pinned browser-fps-environment-expansion.zip includes original license notices and a detailed source/packed hash manifest. Geometry is retained; glTF dependencies are embedded and oversized textures reduced to 256 px. No paid tier content. Combined environment library: 142 models, separate from the legacy bundle.
