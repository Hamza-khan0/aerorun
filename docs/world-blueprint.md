# Sunskip Valley world blueprint

The Phase 6 world is 1,600 × 1,600 metres, centered on the original raceway. X/Z are east/south, Y is up; all values use metres. `src/game/openworld/data.ts` is the authoritative navigation/content configuration. The original driving/flight test area remains at the center.

| Region          | Center X/Z  | Identity and routes                                             |
| --------------- | ----------- | --------------------------------------------------------------- |
| Sunskip Raceway | 0 / 0       | Original circuit, drift pad, ramps, takeoff and H landing zone  |
| Coral City      | 400 / -400  | Pastel modular buildings, connected city block, beacon tower    |
| Peach Peaks     | 400 / 400   | Winding climbing pass, 70 m class terrain, observatory clearing |
| Mint Meadows    | -400 / 400  | Open fields, vegetation, windmill, room to land                 |
| Lagoon Lookout  | -400 / -400 | Quiet western approach, hidden lookout, Mint Tunnel             |

A rectangular highway loop connects the four outer districts; four spokes lead from the hub. The mountain detour and city grid reconnect to this network. Sunrise Viaduct raises the southern highway over its supports with cosine approach slopes. Mint Tunnel has open ends, side walls, roof and inexpensive emissive light strips; its floor follows terrain. Road widths are 14–18 m. A side launch ramp and the original stunt area support jumping. Six ordered ground gates and six larger air gates establish reusable exploration routes. Six landmarks contain temporary discovery/collection markers; events are data records for future challenges.

## Streaming and collision ownership

64 static JSON sectors cover an 8×8 grid of 200 m squares. Run `node scripts/build-world.mjs` after changing placement rules. Deterministic seeded props avoid roads, hub and landmarks. Vite hashes sector URLs; only requested files are fetched. The manager prioritizes predicted position (up to 160 m ahead), with altitude/preset-dependent radii, two new fetches per update, cancellation and bounded eviction. Responses are validated; missing/invalid sectors use the same deterministic placement fallback.

The coarse terrain and road support meshes/colliders remain resident across the whole compact world. This intentionally keeps essential ground independent of scenery downloads and avoids falling through an unloaded sector. It is not a system that streams all terrain geometry from the network. Detail sectors use shared box/cone geometry, instanced props and nearby-only obstacle collision; leaving sectors releases instance buffers/materials and colliders. Shared geometry is disposed with the world. Distant terrain, roads and landmarks provide continuity; fine detail disappears with the loading radius and frustum culling. A larger map should partition the baseline collision mesh only after safe handoff is measured.

Surface classification exposes asphalt/rock/grass for future traction and sound tuning; current handling is preserved. Ambient region accents reuse the user-activated audio engine and its volume/pause lifecycle. No external audio files are fetched. Region, landmarks, event markers, road polylines, air route and gate data can support future AI, races and minimap synchronization. Discovery/collection state is session-only. No accounts, missions, AI or networking are implemented.

## Navigation and recovery

MAP toggles a top-down road/landmark/player view. Coral marks the next ground gate, cyan the next air gate. It reports discovered locations, sector/loading/fallback counts and collected markers. Diagnostics retains frame/draw/triangle/geometry counts. Soft flight correction starts at ±755 m, hard recovery at ±830 m; ceiling is 180 m with a higher emergency recovery threshold. Edge warnings guide return. RESET returns to the selected safe hub zone.

## Acceptance and limits

Use `world.test.mjs` to validate deterministic exports, route clearance, bounded predictive selection, terrain slopes and surface classification. `world-check.mjs` tours sector loading using paused telemetry, then flies beyond the old arena with actual controls and tests blocked-download fallback. The paused tour is a streaming/visual test, not a substitute for collision traversal. Run the existing arcade and flight route regressions separately to avoid competing software-rendered browser loads.

The world is an expandable prototype with simple stylized city/vegetation meshes, coarse resident terrain and a first navigation layer. Sustained Android 30 FPS, thermal behavior, GPU compatibility and long-duration memory pressure require physical 4 GB Android testing. Browser tests do not certify those targets. Distant object LOD currently uses residency/range reduction and primitive silhouettes rather than multiple artist-authored variants for every prop. Further content density should follow device measurements.
