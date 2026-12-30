# Development roadmap

Working repository name: browser-fps. Final name and branding remain undecided.

1. Foundation: rendering, movement, test arena, client/server/shared boundary, tests, asset inventory.
2. Core FPS: sprint, jump, player controller, fictional weapons, hit feedback, health and respawns.
3. Multiplayer: Colyseus rooms, authoritative input simulation, snapshots, interpolation, prediction, reconnection, server-side validation. Start with 2–8 players.
4. Artwork: two original themed arenas, shared authoritative map layouts, original animated armored avatars and improved weapon. Verified CC0 models are integrated (4.1). 4.2A adds a separately playable offline Hangar layout lab. Iterate the layout first, then art, then multiplayer integration; repeat for Relay. See [Hangar layout plan](HANGAR_LAYOUT.md).
5. Combat polish: weapon variety, audio, particles and balancing.
6. Matches: free-for-all, team deathmatch, bots, practice mode, scoring and rotation.
7. Presentation: branding, lobby browser, room codes, settings, accessible controls, in-game credits.
8. Progression: XP and cosmetics; persistent storage only if suitable free hosting exists.
9. Optimization: graphics tiers, low-end PC benchmark, bandwidth, touch controls and browser compatibility.
10. Public release: separate static client and authoritative backend, real independent-client testing, free-tier capacity tests, release documentation.

## Constraints
- Free initial hosting and assets; no payment without owner approval.
- Mobile support is a later milestone, not a claim for the M1 keyboard prototype.
- Low-end target: UHD 630, 30–60 FPS as a goal, not measured yet.
- No multiplayer status until independent clients have actually exchanged server state.
- All imported art/audio has documented attribution and redistribution rights.
