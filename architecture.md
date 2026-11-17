# 3D Open-World Flying Racer — Project Architecture

## Status and purpose

Concept reference prepared on 2026-11-16. The project folder was empty when inspected; no game implementation or deployment exists yet. This document guides future implementation and should be updated as decisions are validated.

Sources: the user's supplied development-plan text and `game_system_architecture.png`. These describe the intended product; embedded recommendations, links, timelines, and example tasks are source material, not separate instructions to execute. The current authorized work is to understand the concept and write this document. Implementation starts after the user's next instruction.

## Product vision

A mobile-first, cartoon-style 3D open-world racer that opens from a shared HTTPS link without an app download. One transforming vehicle drives on roads, launches from ramps, deploys wings, flies through aerial checkpoints, and lands back into driving. The central experience is a fun, seamless drive → fly → land loop.

Target a real Android phone with 4 GB RAM and a mobile browser. Desktop keyboard controls will support development and desktop play. Touch controls are always available; tilt and camera gestures are optional input methods. Start with a compact explorable world and grow only within measured device limits.

The eventual product includes free roam, ground races, flight challenges, solo bots, saved progress, and later 2–4-player online races. Camera steering is a distinctive optional feature, not a dependency for playing.

## Architecture decisions

| Concern            | Planned choice                                | Responsibility                                       |
| ------------------ | --------------------------------------------- | ---------------------------------------------------- |
| Application        | React + TypeScript + Vite                     | Menus, loading, settings, HUD, build                 |
| Rendering          | Three.js through React Three Fiber            | Scene, vehicle visuals, chase camera, effects        |
| Physics            | Rapier 3D + custom arcade controllers         | Ground contact, collisions, vehicle forces, flight   |
| Assets             | Low-poly GLB models, optimized textures/audio | Cartoon presentation with small downloads            |
| Camera input       | MediaPipe, worker inference where supported   | Local hand landmarks, later pose gestures            |
| Distribution       | Vercel static web application                 | HTTPS entry point and versioned assets               |
| Offline reopening  | Optional service worker / PWA cache           | Previously downloaded game and selected world assets |
| Multiplayer, later | Colyseus on a persistent Node.js service      | Rooms, authoritative races, WSS synchronization      |
| Accounts, later    | Optional Supabase                             | Authentication, progression, leaderboards            |

These are planned choices, not installed dependencies. Verify current APIs, compatibility, hosting capabilities, and library versions when implementing each integration. In particular, do not rely on the source document's dated claim about Vercel WebSocket support; the design uses a separate persistent multiplayer service regardless.

## Runtime boundaries and data flow

```mermaid
flowchart TD
  Host[Vercel: application and assets] --> Shell[React shell and loading]
  Host --> World[World sectors and asset lifecycle]
  Cache[Optional offline cache] --> World
  Touch[Touch / keyboard / optional tilt] --> Input[Control adapter]
  Camera[Opt-in camera frames] --> Worker[MediaPipe worker]
  Worker --> Gestures[Calibration and gesture mapping]
  Gestures --> Input
  Shell --> Game[Fixed-step gameplay simulation]
  Input --> Game
  World --> Physics[Rapier and arcade vehicle forces]
  Game <--> Physics
  World --> View[Three.js / React Three Fiber view]
  Game --> View
  Game --> HUD[HUD snapshot]
  Game <-->|Online mode only| Rooms[Colyseus authoritative rooms]
  Rooms --> Results[Optional persisted verified results]
```

The browser owns solo gameplay: input, simulation, rendering, bots, world loading, and local saves. A game server is unnecessary for solo play. Initial loading still needs connectivity; reopening with no network requires a completed cache of the application and required assets. Do not describe uncached content as available offline.

React owns interface state and lifecycle. High-frequency simulation state lives outside React component state. Rendering reads simulation snapshots and interpolates between fixed steps. HUD updates should be bounded rather than forcing a React render on every physics update.

## Core systems and contracts

### Input

Every input source produces the same normalized control frame: steering, throttle, brake, boost, pitch, roll, and transformation request. Axes have documented ranges, buttons distinguish held values from one-shot actions, and frames carry sequence/timing information where needed for networking.

Keep source-specific calibration, smoothing, dead zones, and permissions inside input adapters. Select an active control source explicitly; avoid competing sources unexpectedly controlling the vehicle. Clear held inputs on interruption, focus loss, or tracking loss. Keep touch fallback accessible.

### Simulation and vehicle

Use a fixed simulation timestep independent of rendering. Begin within the proposed 30–60 Hz range and select the actual rate through device benchmarks. Cap catch-up work after stalls and handle page visibility changes so backgrounding does not cause a large simulation jump.

One vehicle entity owns its physical body and movement state. Suggested states are `grounded`, `deploying`, `flying`, and `landing`; explicit transition rules prevent duplicate bodies, abrupt velocity resets, or inconsistent controls. Ground contact can be lost without automatically granting powered flight. Tune takeoff eligibility, wing timing, lift, thrust, banking, drag, boost, and landing recovery through the prototype.

Ground mode supplies arcade steering, grip, braking, suspension, drifting, and ramp handling. Flight mode applies custom forces through the physics body. Physics owns movement and collision resolution; visual wing animation and camera effects follow simulation state without directly moving the physical body.

### Gameplay and camera

Gameplay owns mode selection, spawn/reset, ordered checkpoints, laps, timers, score, completion, and pause. Race progress must follow checkpoint order and crossing rules. Keep race definitions data-driven so roads and sky rings can share a challenge system.

The chase camera is separate from vehicle physics. It follows interpolated vehicle state, supports ground/flight transitions, and should avoid terrain clipping. Camera shake and other effects must remain optional and inexpensive.

### World and assets

Build the first track and flight loop with simple geometry before committing to production art. Expand into a small world of sectors containing terrain, roads, ramps, rings, props, collision definitions, and later bot routes.

World streaming owns sector loading/unloading, distance-based detail, visibility culling, and resource disposal. Maintain collision coverage ahead of the vehicle, including at flight speed. Do not unload nearby support surfaces. Use shared assets with explicit ownership so unloading one sector does not dispose resources still in use elsewhere.

### Camera gestures

Request camera permission only after a user action explaining the feature. Start with front-camera two-hand air steering, preferably with the phone on a stand. Calibrate before enabling steering. Add body leaning and gesture boost only after this works reliably.

Start near 320×240 input and 10–15 detections/second. Prefer worker inference where supported and avoid accumulating stale frames. Send landmarks or normalized gestures to the game; keep video frames on-device. Denied permission, unavailable workers, lost tracking, and excessive inference cost must lead to a usable touch-control fallback. Stop camera tracks and inference when disabled.

### Saves and offline delivery

Store solo settings and progress locally with a versioned schema and safe defaults for missing or invalid data. Choose browser storage according to save size when implementing it. Cloud sync and login come later and must not block solo play.

Use versioned asset manifests and explicit cache readiness. Test cache updates, incomplete downloads, storage eviction, and recovery. True offline replay covers only cached content; online rooms and cloud services require connectivity.

### Multiplayer boundary — deferred

Add online play only after the solo drive/fly/land loop is stable. A dedicated Colyseus service owns lobbies, room codes, race ticks, accepted inputs, checkpoint validation, race outcomes, disconnects, and reconnect policy.

Clients submit sequenced inputs and receive compact authoritative snapshots. Plan local prediction/reconciliation for the player and interpolation for remote vehicles. Shared simulation/race contracts should avoid browser-only dependencies, but identical deterministic replay across devices must not be assumed without testing.

The server must validate plausible movement and race progress rather than trust client scores or positions. Persist competitive results through trusted server code. Accounts and leaderboards are optional additions; no privileged credentials belong in browser bundles.

## Proposed source organization

Create these boundaries incrementally as implementation requires them:

```text
src/
  app/                 # Entry point, screens, settings, loading
  game/
    core/              # Fixed-step loop, lifecycle, simulation snapshots
    input/             # Shared controls and touch/keyboard/tilt adapters
    vehicle/           # Ground/flight controllers and transitions
    physics/           # Rapier setup, colliders, queries
    world/             # Sector data, streaming, asset ownership
    gameplay/          # Free roam, races, checkpoints, scores
    rendering/         # Scene, vehicle presentation, camera, effects
    ai/                # Later solo bot controllers
    tracking/          # Later MediaPipe worker and gesture mapping
    persistence/       # Versioned local settings/progress
    networking/        # Later room client and reconciliation
  ui/                  # HUD and reusable controls
  shared/              # Data types and portable gameplay contracts
public/
  assets/              # Versioned models, textures, audio
server/                # Later dedicated multiplayer service
```

## Performance targets

| Area                 | Initial target / constraint                                       |
| -------------------- | ----------------------------------------------------------------- |
| Low-quality gameplay | Stable, responsive 30 FPS on the selected 4 GB Android test phone |
| Simulation           | Fixed 30–60 Hz; choose using profiling                            |
| Camera inference     | Approximately 10–15 Hz at an initial 320×240                      |
| Visual style         | Low-poly geometry, simple cartoon materials                       |
| World memory         | Small progressive sectors; dispose unused resources               |
| Online scale         | Begin with 2–4 players per room                                   |
| Controls             | Touch available even when tracking fails                          |

RAM capacity alone does not establish GPU/browser performance. Record the actual phone, browser, frame times, memory behavior, load times, and thermal behavior. Establish numerical asset, draw-call, texture, and download budgets from the first measured prototype rather than inventing guarantees now.

Use adjustable pixel ratio, view distance, shadows, effects, and camera workload. Avoid expensive post-processing and heavy dynamic shadows on the low preset. Reduce work with sustained frame-time pressure and use hysteresis to avoid rapid quality changes. Performance work runs through every phase.

## Development sequence and acceptance gates

| Phase           | Deliverable                                                        | Completion evidence                                       |
| --------------- | ------------------------------------------------------------------ | --------------------------------------------------------- |
| 0 — Scope       | Technical blueprint, controls, first map, benchmark device         | Direction and immediate prototype scope agreed            |
| 1 — Foundation  | Vite/React/TypeScript, canvas, loading, touch UI, deployment setup | App builds and launches from an HTTPS game link           |
| 2 — Driving     | Vehicle, collisions, ground track, chase camera, checkpoints       | A complete playable ground race                           |
| 3 — Flying      | Wings, transformation, flight forces, landing, sky rings           | Repeatable drive → fly → land loop                        |
| 4 — World       | Small cartoon environment with sectors and exploration             | Free exploration with stable loading and collisions       |
| 5 — Tracking    | Permission flow, calibration, hand steering, fallback              | Camera steering works and failure preserves playability   |
| 6 — Solo modes  | Free roam, ground/flight challenges, bots, local progress          | Complete solo experience; cached replay tested if enabled |
| 7 — Multiplayer | Rooms, synchronization, validation, reconnect handling             | 2–4 phones complete a shared race                         |
| 8 — Polish      | Garage, vehicles/skins, sound, effects, menus                      | Cohesive playable experience                              |
| 9 — Release QA  | Device, thermal, lifecycle, tracking, network checks               | Release candidate meets measured budgets                  |
| 10 — Release    | Production hosting, monitoring, release checks                     | Verified public share link                                |

The initial prototype ends after Phase 3. The solo beta follows Phase 6; the online beta follows Phase 7. Source estimates of weeks/months are indicative only, not project commitments.

## Verification approach

Use focused automated checks for simulation transitions, normalized input, ordered checkpoint progression, and save migration as those systems appear. Use build/type checks for integration. Validate handling and visual behavior through playtesting, then measure on a physical target Android phone; desktop performance alone is insufficient.

Exercise touch input, takeoff/landing, collision recovery, reset, pause/resume, background/foreground, resize/orientation, and context-loss recovery. Later verify camera denial/tracking loss, offline cold reopening and updates, and multiplayer latency/disconnect/reconnect. Each phase needs its own acceptance evidence before marking it complete.

## Open decisions for implementation

- Exact benchmark phone/browser and preferred phone orientation.
- Initial touch layout, transformation action, and optional tilt behavior.
- First track/world theme, vehicle silhouette, and handling feel.
- Exact physics frequency and measured graphics/download budgets.
- Asset sources/licenses and production art pipeline.
- Timing of offline installation, account sync, and multiplayer host selection.

Resolve routine reversible choices during prototyping and record consequential changes here. Do not let later infrastructure block the first playable loop.

## Next work when the user starts implementation

Build Phase 1 and the first driving prototype: minimal web foundation, simple test track, controllable vehicle, chase camera, touch/keyboard input, reset, and a useful HUD. Verify the local build and handling, then establish mobile deployment/device evidence. Add flight before expanding world complexity. No implementation has been started by writing this document.

## Phase 1 implementation status (2026-11-16)

The React/TypeScript/Vite foundation is implemented with Three.js/R3F/Drei and Rapier. It includes a procedural test valley, placeholder car with basic keyboard/touch movement, a 60 Hz physics step, a modular chase camera, menu/loading/pause/error states, low/balanced settings, and once-per-second FPS/frame-time/optional JS-heap diagnostics. Shared controls reserve pitch/roll/boost/transformation fields for future phases. A reusable GLTF component provides asynchronous loading and fallback; production assets are not yet supplied.

GitHub: https://github.com/Hamza-khan0/aerorun (private). Main is the production branch; use feature branches for preview deployments. Local build, strict type checks, lint and format checks pass. Browser smoke checks exercise movement, ground support, pause, pointer cancellation, focus loss, graphics settings, and portrait/landscape resizing. Run `node smoke.mjs` against the local dev server after installing Playwright Chromium.

Vercel production is live at https://aerorun-lilac.vercel.app with Git integration. A production browser check entered gameplay, rendered the canvas and touch controls, and reported no page errors. Pending completion evidence: actual 4 GB Android performance/thermal validation. Do not mark Phase 1 fully complete until these are verified. The initial compressed JS is approximately 1.17 MB; dependency deprecation warnings remain. Driving remains a simple placeholder; advanced driving, flight, world streaming, camera tracking, accounts, multiplayer, and offline reopening remain later work.

## Phase 2 implementation

Driving replaces Phase 1's direct velocity/rotation placeholder with Rapier's native `DynamicRayCastVehicleController`. A single chassis has four wheel rays, configurable suspension, tire grip, smoothed throttle and speed-dependent steering. Forward/reverse engine curves and a dedicated brake share normalized input; `reverse` is now an explicit control field. Wheel animation reads physics telemetry; the HUD samples at 10 Hz. Camera queries fixed colliders and shortens the follow boom at obstructions. The valley circuit adds turns, a minor rise, obstacle boxes, and instanced barriers. Reset returns to a safe start position and clears momentum/input. Vehicle tuning is centralized in `src/game/vehicle/tuning.ts`.

Phase 2 excludes advanced drift, nitro, powered jumping, wings and flight. Normal gravity and suspension response on uneven terrain remain enabled. Physical Android performance/thermal verification is still required; browser automation is not a substitute. Production deployment and verification evidence should be checked before marking Phase 2 complete.

Ground stability deliberately locks chassis pitch/roll while allowing yaw and vertical suspension travel. This prevents arcade barrier impacts from flipping the car; it must be revisited when flight is introduced. Barrier/obstacle colliders belong to group 2; wheel queries accept group 1 surfaces, so walls cannot act as suspension support. All groups still physically collide with the chassis. Browser checks cover forward/reverse steering, stopping, impact stability, recovery, multi-touch hold/cancellation, pause and responsive layouts. Physical-device handling/performance acceptance remains outstanding.

Phase 2 deployment verified: https://aerorun-lilac.vercel.app. Gameplay commit `2f27861` passed GitHub CI and Vercel deployment checks. The public browser check accelerated to a sampled 36 km/h, braked, reversed, recovered, and rendered the HUD without page errors. This verifies the desktop automated flow; actual Android handling, performance and thermal acceptance remain pending.

## Phase 3 — current scope and implementation (2026-11-16)

The user's Phase 3 brief supersedes the original roadmap numbering: Phase 3 is advanced ground racing physics and temporary airborne movement. Wings, sustained powered flight and transformation move to Phase 4. Earlier phase tables are the original concept roadmap, not the current implementation sequence.

Implemented: gradual rear-grip drift and handbrake control; speed/slip/duration-based score banking; nitro resource/drain/regeneration/rearm; smoothed boost force and speed targets; edge-triggered grounded jump with cooldown; limited pitch/roll/yaw air torque; real landing/contact states and damping; dynamic look-ahead/FOV/shake; pooled smoke/dust/skids and exhaust cones; synthesized engine/road/brake/skid/boost/impact/landing sound; expanded track ramps, elevated lane and drift pad; multi-touch stunt controls; persistent sensitivity/effects/audio/control-side settings. See `arcadeTuning.ts` and README for controls and tuning boundaries.

Phase 2's fixed upright rotation constraints are replaced with soft stabilization torques and a lowered chassis collider. Ground/air/landing states coexist with drift/boost/brake flags; propulsion stays ground-based. Camera and visual effects read telemetry, not simulation ownership. Sound starts only from a user gesture and suspends in pause/menu/background. Effects are bounded to 48 particles and 80 skid marks. No sustained upward propulsion, wings or multiplayer are introduced.

Validation: five state tests pass, including nitro exhaustion/rearm, no repeated held jumps, drift/boost overlap, score banking and 30/60 Hz resource consistency. The live browser flow passes boosted acceleration, a ground jump with air correction and stable landing, scored drift and grip recovery, ramp launch/elevated-road/landing, audio suspension/resume, three-point touch hold/cancel, settings and portrait/landscape bounds. Actual 4 GB Android performance, thermal and enjoyment/playability acceptance remain pending. Verify the final production commit after deployment before marking the release delivered.

Phase 3 release evidence: gameplay commit `b28c3fe` is READY in Vercel production and passed GitHub CI. The public browser flow at https://aerorun-lilac.vercel.app exercised nitro energy/acceleration (sampled 67 km/h), brake, reverse, reset, jump and HUD without page errors. Phase 2 browser regression checks also pass with the new controller. A separate live combination test verified simultaneous drifting/boosting with an upright chassis, and settings persistence after reload. Physical 4 GB Android/thermal/play-feel acceptance remains unverified.

## Phase 4 — current hybrid vehicle architecture (2026-11-16)

Phase 4 implements wings and powered flight on the existing chassis. The single Rapier body and wheel controller persist through `driving → deploying → takeoff → flying → descending → landing → retracting → driving`, with a crash/recovery path. Deployment/retraction only animate presentation; forward/vertical/rotational momentum is not replaced. Flight forces run at the fixed 60 Hz step and blend in/out, while suspension continues querying real support contacts. Ground engine/jump/drift forces are gated out during powered flight; nitro accounting is shared.

The flight module separates transition rules, tuning, force/torque math, wing pivots/jet mechanisms, test environment and swept ring checks. Assisted short takeoff, optional auto-level, altitude hold, airbrake and landing assistance keep exploration accessible. Aerodynamic lift depends on speed/orientation, with jet support compensating at low speed. Soft speed, climb/descent, altitude and horizontal-boundary controllers apply forces rather than teleporting/clamping velocity. Basic flight remains unlimited; extra assist energy and nitro are tracked, with optional energy limits disabled by default.

Landing requires downward clearance, wheel contact, upright attitude, acceptable vertical speed and a confirmation interval. Airborne transform requests trigger descent, not wing folding; interrupted retraction restores flight. Touch context changes clean up held sources. Transform/jump tap pulses are consumed once by the physics sampler to avoid dropped short presses. Chassis collisions, CCD, soft stabilization and designated-spawn recovery remain shared with driving. Wings are visual geometry attached to the existing collision body.

HUD adds absolute altitude, clearance/AGL, vertical speed, wing/jet phase, assist energy, artificial horizon and ordered ring/lap progress. Camera distance/height/look-ahead and bank response blend with wing deployment. Jet exhaust/trails and synthesized deployment/ignition/propulsion/wind/landing audio reuse bounded rendering/audio systems. Settings retains effects/shake controls plus separate flight assists.

Controlled airspace includes four ordered rings, towers, a bridge/floating obstacle, ramps/elevated lane and a clear H landing pad at x=28,z=26. Checkpoint crossing uses the fixed-step swept segment across the ring plane/aperture; wrong-way/static/outside passes do not score. Rings restore some resources. A normalized-input test pilot (test script only) completed the full lap and landed within the H zone, then returned to driving without respawn. The general live test confirmed unchanged body/reset identity across the hybrid loop, climb, bank, aerial boost, pause/resume and multi-touch cancellation. The Phase 3 ground regression also passes.

13 state tests pass for arcade resources, deployment guards/repeat suppression, descent/retraction safety, interrupted landings, ring geometry, aerial nitro and short-tap queuing. Build/lint and final deployment/public verification are required before declaring release ready. Physical 4 GB Android FPS, thermal, memory-pressure and touch-comfort acceptance remain pending. Later phases may expand the world, challenges, CV and multiplayer; none are included here.

Phase 4 release evidence: gameplay commit `317186a` passed GitHub CI and Vercel production deployment. Public URL https://aerorun-lilac.vercel.app verified deployment/takeoff (HUD altitude 7.7 m), ordered ring progress, climb, aerial nitro consumption, safe descent/landing/retraction and continued driving with no page errors. The local normalized-input route test completed all four rings, then landed within the H zone at approximately x=24.1,z=27.8 and returned to driving. Phase 3 browser regression also passes. Physical 4 GB Android FPS/thermal/touch-comfort acceptance remains unverified.

## Phase 5 — Sunskip Valley visual architecture (2026-11-17)

The original roadmap numbering is superseded by the user's phase briefs. Phase 5 implements cartoon graphics and vehicle design; the large open world remains future work. Sunskip Valley uses mint terrain, warm rocks, navy roads, cream markings, golden checkpoints and cyan propulsion around the Kestrel 07 coupe. Three persistent paint choices are available. Nomad and Vector GLBs are reusable future concepts, not additional finished selectable cars.

`src/game/art` owns GLB vehicle presentation, instanced scenery, sky, contact shadow, palette, adaptive quality and rendering diagnostics. `scripts/build-vehicles.mjs` deterministically authors and exports original vehicle/prop geometry with named animation pivots and clips. See `docs/art-style-guide.md` and `docs/asset-pipeline.md` for design, asset contracts, budgets and ownership. Hashed Vite assets use immutable CDN caching; local loading/error boundaries preserve gameplay if art fails.

Low/Medium/High replace the earlier low/balanced options, with capped DPR, shadows, particle limits, scenery density and distance LOD. Adaptive graphics has sustained slow-frame detection, cooldown, slow recovery and a user override. Pooled dust/smoke/jet particles, impact/landing sparks and brake/drift skid marks remain bounded. Wheel, suspension, wing, flap and jet visuals read existing telemetry. Physics, colliders, checkpoints and the transformation state machine retain their Phase 4 behavior.

Local art validation passed paint switching, all quality presets, cached GLB reuse, bounded geometry/texture counts, full wing deployment, portrait/landscape bounds and missing-vehicle fallback flight with no fatal page errors. Sampled Low scene: 80 draws and 31,448 triangles; High: 119 draws and 88,986 triangles. These are scene complexity observations, not physical phone frame-rate certification. The four-ring flight route returned to driving within the H pad. Physical 4 GB Android GPU compatibility, sustained 30 FPS, memory/thermal behavior and touch comfort remain acceptance work.

Phase 5 release evidence: gameplay commit `b33bb38` passed GitHub CI and Vercel production checks. Local art checks passed after the portrait menu adjustment. The full normalized-input route completed one four-ring lap and landed near x=23.8,z=28.1 before returning to driving. Isolated arcade regression passed acceleration/boost, jump/landing, drift, ramps, audio and touch coverage. Public browser checks loaded mid and hero vehicles plus props with HTTP 200 and immutable cache headers, changed quality/paint, took off, crossed a ring, boosted, landed/retracted and resumed driving with no page errors. Fifteen unit/asset/adaptive tests, lint, formatting and production build pass. Remaining acceptance: physical 4 GB Android GPU compatibility, sustained 30 FPS, memory/thermal behavior and touch comfort. No mobile performance certification is claimed.

## Phase 6 — world architecture (2026-11-17)

`src/game/openworld/data.ts` defines the 1,600 m map, analytic terrain, regions, road/navigation polylines, landmarks, events, exploration gates, deterministic sector generation and predictive residency selection. `OpenWorld.tsx` owns resident support terrain/roads, nearby streamed instanced decoration, collision activation, request cancellation/fallback/eviction and exploration sampling. `WorldHud.tsx` displays map/navigation/discovery and streaming metrics. The original circuit/stunt/flight route remain available. Bounds expand to ±755 m soft/±830 m recovery with a 180 m flight ceiling. Existing flight forces, transition guards and ground handling remain in place.

64 hashed JSON assets are generated by `scripts/build-world.mjs`. Their content is fetched progressively with a two-request scheduling budget; invalid/unavailable content regenerates deterministically. Shared geometry outlives detail sectors; each sector releases instance buffers, materials and nearby colliders on eviction. Coarse terrain and road colliders remain resident, explicitly trading a small fixed baseline for reliable support during network failure. This is scenery streaming, not fully streamed terrain collision. See `docs/world-blueprint.md` for the design, validation and future expansion constraints. Physical Android performance/thermal/long-session acceptance remains unverified.

Phase 6 release evidence: gameplay commit `58897a9` passed GitHub CI and Vercel production checks. All 18 simulation/art/world tests, build, lint and formatting pass. Existing arcade regression passed; the four-ring flight pilot completed one lap and landed near x=20.9,z=28.4, returning to driving. The streaming tour repeatedly visited outer sectors with 4–8 resident sectors in Low at sampled stationary positions; blocked JSON downloads recovered with six active fallback sectors. Actual control-driven flight reached z≈-426 m at y≈87 m without reset or page error. A separate control-driven ground run reached z≈-480 m, y≈8.7 m with four contacts, upright attitude and no recovery reset. These runs cover the hub/north corridor; they do not certify every bridge, tunnel or mountain-road collision.

The public browser flow loaded vehicle/prop GLBs and 20 hashed sector assets successfully with immutable cache headers, switched quality/paint, took off, crossed rings, boosted, landed, resumed driving and opened the world map without page errors. Physical 4 GB Android 30 FPS, thermal/GPU acceptance and extended memory-pressure testing remain pending. Terrain collision remains resident; detail scenery is streamed. Fully authored terrain LOD, denser landmark art and exhaustive collision playtesting across every outer route remain future refinement, as documented in the world blueprint.

## Phase 7 — optional motion control implementation

`src/game/vision` and `CameraControls.tsx` introduce local camera access, a MediaPipe CPU module worker, two-hand and body-pose modes, neutral calibration, range/dead zone, confirmed gestures, smooth analog steering, tracking-loss braking and immediate touch fallback. Shared normalized input accepts an independently releasable analog source; vehicle physics is unchanged. Worker/stream cleanup covers stop, interruption and background. Model/WASM assets are self-hosted and activation-only. See `docs/camera-controls.md` for gesture mappings, ownership, download cost and validation limits. Real hands/body recognition, phone latency, thermal and sustained 30 FPS acceptance remain pending; synthetic inference is not proof of those properties.

## Natural graphics revision (2026-11-17)

The user's request supersedes the original cartoon palette. The rendering layer now uses free CC0 photographed road/ground/rock surfaces and twig-derived fir silhouettes, original facade/sky maps, shared PBR materials, static environment reflections, following sun shadows on Medium/High, soft contact shadows on Low, and distant mountain geometry. Source provenance and budgets are in `docs/realistic-graphics.md`. Four compressed local WebPs add about 328 KiB. Sector instancing, bounded resources and adaptive presets remain the primary mobile controls. Physics/collision geometry is unchanged. No paid resource/service was used. Actual 4 GB Android 30 FPS, thermal and simultaneous camera/rendering acceptance still require physical-device measurements.

Additional polygon request: a lazy High-only Kestrel GLB adds 47,942 triangles versus Medium's 15,550, retaining 37 draws. Low uses 6,418 and distant LOD 1,034. `detailBudget.ts` reduces car detail as the sustained adaptive scale drops. `DetailedTerrain.tsx` and `terrain.worker.ts` rebuild only visual tessellation near a quantized player focus while resident collision remains unchanged. Localized High terrain at origin is 52,208 triangles, bounded by a 60k test; Low is 33,224. Worker failure retains coarse geometry, only one task runs at a time, and prior geometry is disposed on replacement. This is a measured geometry-budget policy, not device FPS certification.

Graphics release evidence: gameplay commit `86bdf6f` passed GitHub CI and Vercel production checks. All 24 unit/asset/gesture/terrain tests, build, lint and formatting pass. Local art checks covered all three presets, cached models, paint, responsive layouts and missing-model flight fallback. Sampled Low/Medium/High scenes used 89/135/136 draws and 56,100/86,702/171,634 rendered triangles (including shadow passes). Arcade regression passed; the normalized-input flight pilot completed all four rings and returned to driving near x=25.0,z=27.8 on the H pad.

The public check at https://aerorun-lilac.vercel.app loaded Low/Medium/High vehicle GLBs and props with HTTP 200 and immutable cache headers, all four photographic materials, and 24 sector files. It changed quality/paint, took off, crossed a ring, consumed aerial nitro, landed/retracted, resumed driving and opened the map without page errors. Physical 4 GB Android GPU compatibility, sustained 30 FPS, thermal behavior and camera-on performance remain unverified. The desktop software-rendered results establish functionality and geometry budgets, not phone performance.

Camera integration evidence: local built-preview and public synthetic-camera checks reached real worker inference and stopped cleanly in both hand and pose modes, with no page errors. The first public pose startup exceeded the test wait; an isolated retry loaded the pose model and module WASM with HTTP 200 and completed inference. The test now reports model downloads and startup failure explicitly. This confirms packaging/startup/cleanup, not real-person recognition, latency, reliable cold-start timing or Android acceptance. The app retains its 45-second startup fallback to touch/retry.
