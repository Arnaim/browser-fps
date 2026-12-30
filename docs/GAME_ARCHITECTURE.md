# Next phase: from playable prototype to a complete arena game

The public 1.0 prototype stays working on `main` until the next candidate is tested. The project name remains provisional. The existing GitHub Pages frontend and free Singapore Render backend are retained; no paid infrastructure, accounts, or asset packs without approval.

## Target scope
A low-poly, original science-fiction browser arena FPS with a coherent character roster, meaningful fictional energy-device choices, and human-vs-human free-for-all and team matches. Designed for desktop keyboard/mouse and mobile touch, with honest low-end performance measurements. No real-world firearm simulation. The current server supports rooms but is not a large-scale competitive platform.

## Boundaries
- **Game content (shared):** stable typed IDs for operators, equipment, cosmetics, maps and modes. One catalog is authoritative; clients submit IDs, never stats or constructed player objects. Balance is game-only and versioned. Original art and licensed third-party models are traceable to credits.
- **Player session (server):** sanitized nickname, validated loadout, assigned team, match slot, current combat state and reconnection reservation. Selected operator and equipment are immutable for the active life/match; changes at explicit lifecycle boundaries only. Cosmetics do not alter hitboxes, speed or health.
- **Match domain (server/shared):** a room is not a finished match. Add a lobby, team assignment, warmup/countdown, active timed round, intermission/results, and rematch/rotation. Public queues separated by rule set; private rooms remain invite-only, optional CPU practice opponents explicitly identified.
- **Authoritative simulation:** server owns movement, collision, health, score and match clock; input is bounded and sequenced. Clients predict presentation only and reconcile authoritative snapshots. Reject incompatible protocol revisions. No client-chosen XP, damage, scores or game outcomes.
- **Presentation (client):** roster and equipment selection, readable HUD, match browser and result screen; model/animation lifecycles isolated from server rules. Distinct silhouettes and first-person feedback; no permanent final brand until owner chooses it. Keep fallbacks, low-poly assets, render quality and touch controls.
- **Persistence:** guest sessions and device-local cosmetic career by default. A storage interface and account design can be added later only if a suitable free durable storage service is verified and owner chooses to use it. Never advertise local XP as global or ranked.
- **Hosting and release:** branch candidates, reproducible installs, unit tests, multiple independent browser clients and bounded local capacity. Real hosting checks are low volume. Publish frontend and backend at a compatible protocol once both pass; preserve the last working release.

## Staged architecture plan
| Gate | Outcome | Acceptance |
| --- | --- | --- |
| A1 | Character/loadout contract and roster | 4 selectable named operators with distinct original visual identity, server-side validated stable IDs, remote and first-person representation, shared collision and life-cycle continuity. |
| A2 | Production content and armory | Curated fictional energy-device collection with coherent art, distinct game roles, readable feedback and balance tests; one content registry, no ad hoc per-client rules. |
| A3 | Match lifecycle | Explicit lobby, ready status, balanced teams, warmup, rounds and results; disconnected members do not corrupt match state. FFA and team match policies independently tested. |
| A4 | Real player experience | Quick play and private invitations, active public room directory, round/rematch flow, clearly labeled optional practice bots. Validate via at least two independent clients, then a bounded multi-client test. No false large-scale/ranked claim. |
| A5 | Game presentation polish | Animated operator art, improved environments/audio/UI, coherent menu, settings, mobile controls, accessibility and measured rendering budget. Use original or redistribution-permitted assets with credit. |
| A6 | Progression and release | Cosmetic-only progression; durable retention only if feasible free hosting is verified; release verification, protocol compatibility, physical device test handoff and documented hosting limits. |

No new production release is declared until the relevant gate is actually tested. A1 implements the roster and contract, not a full competitive game. Other features remain at the 1.0 baseline until their gate is complete.

### A2 implementation
Six primaries and two sidearms (all free and fictional), each with a model, named role, mode, game-only resource/reach profile, first-person display and remote model. The active and stowed magazines are separate canonical state; switching preserves cells and cancels only the active recharge. The server validates slot changes and fire edges, enforces cadence and virtual reach, and preserves loadout on respawn. Semi-auto requires a trigger edge; burst consumes at most three cells per trigger. Existing operator appearance is independent from mechanics. Additional model sources and CC0 credits recorded in the verified asset manifest.

### A3 implementation — PvP-first match lifecycle
Public arena matches automatically fill toward four participants (initially 2v2 in team mode) only while at least one connected human is present. Incoming humans replace CPU slots, up to eight real players. A room with zero connected humans has zero CPU participants and no simulation work; disconnected human slots can remain reserved briefly for reconnect. Private practice opponents are opt-in. Public entrants are auto-ready; private entrants explicitly ready up. Server transitions lobby → three-second warmup → timed/score-limited round → intermission/results → lobby, resetting equipment and scores at the correct boundary and rotating private maps if selected. Counts distinguish real humans and CPU. PvE remains optional practice rather than a second primary game.

### A4 implementation — real match experience and proper CPU opponents
CPU agents navigate a bounded graph of each virtual arena's walkable cells, smoothing only across segments verified by shared collision. They patrol, remember a recently observed virtual opponent briefly, react after a delay and generate capped imperfect game input; no X-ray vision or out-of-band simulation. Graphs are cached per map and agents' brains discarded when bots leave or a round resets. Public fill continues to be triggered by connected humans only; bots immediately relinquish slots when humans arrive. A match-phase banner communicates lobby, countdown and results. Private invitations/reconnect semantics and public room directory remain server-owned. Integration tests observe a CPU moving in an active public room, participant replacement/refill, and removal from the directory on the last human leaving.

### A5 implementation — presentation and low-end resilience
Original palette-matched vector operator portraits complement the animated 3D models. Remote operators have layered armor details, eased strides, airborne and recharge equipment poses. The arena's minimap shows shared layout geometry, the local direction marker, and living teammates only (no enemies or FFA adversaries). Original short synthesized match-state cues supplement the existing audio and phase banner. Auto rendering is the default for fresh settings, with existing preferences preserved. Offline simulation now subdivides slow frames into bounded ≤50ms steps (up to 200ms per frame), rather than discarding time on every slow frame. The cap prevents a suspended tab from causing large jumps. Browser renderer evidence is software-only; no claim of physical UHD 630 frame rate.
