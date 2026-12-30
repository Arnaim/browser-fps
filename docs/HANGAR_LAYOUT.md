# Milestone 4.2A — Orbital Hangar layout lab
## Reference research
- [Halo 3 — The Pit](https://www.halopedia.org/The_Pit): connected rooms around a hangar and multiple routes; study the spatial principles, not the original geometry.
- [Noonan Design — Designing a Multiplayer Level from Blockout to Playtest](https://noonan.design/case-studies/designing-a-multiplayer-level-from-blockout-to-playtest/): overlapping loops, adjacent areas, readable landmarks and broken long sightlines.
- [The Level Design Book — Blockout](https://book.leveldesignbook.com/process/blockout): test the shape and movement of a map before committing to art.
- [Josh Foreman — Level Design for PvP FPS](https://joshforeman.artstation.com/blog/PrbL/level-design-for-pvp-fps): landmarks and callouts from the blockout stage.
No game geometry or third-party screenshots are copied into the project.
## Original layout
A 60m × 60m flat floor blockout (25% more width/depth and 56.25% more floor area than the 48m first pass) divided into eight named regions. The 21.25m-wide central docking/arrival hall connects six side rooms via 6m openings; four additional 5m cross-room doors connect the side wings. A central cargo-ship footprint and smaller cover volumes interrupt direct paths. High doorway heads and taller central ceiling establish a recognizable structure. Floor colors and a live schematic are playtest aids, not final art.
## Size revision
The user liked the layout but found the first pass too small. All eight zones and ten doors are retained; the floor plan expands horizontally by 1.25, door widths and wall heights stay fixed, ordinary cover remains the same physical size, and the docking footprint grows to suit the future spacecraft. Movement speed, player height and weapon behavior are unchanged. More space is reserved for recognizable room equipment in the art pass. The original production maps and online protocol are unaffected.
## Playtest
Open `/?map=hangar-layout`. The existing online protocol and both production maps stay unchanged. Six practice targets, current movement and shooting still work. Evaluate how long it takes to cross the map, if rooms connect naturally, whether any corridor is overly exposed, whether signage works, and FPS on target hardware. Tests verify all sampled free-floor cells are connected, door centers/spawns are clear, collision and hits match shared blockout geometry, and a browser can enter a side room.
## Sequenced next steps (do not implement all at once)
1. 4.2A: layout lab, routes and clear room identities; user gameplay feedback.
2. 4.2B: model placement and architectural art pass for this map only; inspect geometry and collisions of fitted models. Replace dock placeholder with cargo craft and modular docking equipment. Keep original room layout stable unless playtesting justifies a revision.
3. 4.2C: balance and online integration of the approved map, protocol update, independent browser tests.
4. 4.2D: repeat the process for Crimson Relay. Do not redesign guns, enemies or combat systems in these layout stages.
