# AERORUN — Sunskip Valley

A mobile-first browser driving playground built with React, strict TypeScript, Vite, Three.js / React Three Fiber / Drei, and Rapier. Includes raycast driving, drifting, nitro, jumps, deployable wings, assisted takeoff, powered flight and safe landing/retraction.

Production: https://aerorun-lilac.vercel.app
Private repository: https://github.com/Hamza-khan0/aerorun

## Run

Use Node.js 24 and npm.

```sh
npm ci
npm run dev -- --host 0.0.0.0
npm test
npm run lint
npm run format:check
npm run build
npm run preview -- --host 0.0.0.0
```

Open the printed URL. Phones on the same network can use the LAN URL if the firewall permits it. Use production HTTPS for public testing. No backend, account or installation is required. Offline reopening is not implemented.

## Controls

| Action                | Keyboard                        | Touch                      |
| --------------------- | ------------------------------- | -------------------------- |
| Accelerate            | W / Up                          | GO                         |
| Steer                 | A/D / Left/Right                | Arrows                     |
| Brake                 | Space                           | BRAKE                      |
| Reverse after slowing | S / Down                        | REV                        |
| Handbrake / drift     | Shift + steer above 18 km/h     | DRIFT + arrow              |
| Nitro                 | N + throttle                    | NITRO + GO                 |
| Jump                  | J, once per press on ground     | Tap JUMP                   |
| Air correction        | I/K pitch, Q/E roll, arrows yaw | GO / REV pitch, arrows yaw |
| Recovery              | R                               | RESET                      |
| Pause                 | Escape                          | Pause button               |

Holding jump cannot repeat jumps on landing. Nitro lasts approximately four seconds at full capacity; regeneration takes about eleven seconds, with a small reward from scored slides. After depletion, release nitro and regain at least 12% before activating again. Boost applies wheel propulsion only on the ground; jumps and ramps preserve ballistic momentum under gravity.

Test zone selects the circuit, drift pad or ramp lane and resets the car there. Reset clears local stunt scores and restores energy. The drift pad has an entrance from the circuit's first straight. The ramp lane rises to an elevated platform with a descent; the circuit also has a shorter launch ramp.

Settings adjusts steering, camera response, visual effects, shake, volume, and swapped control sides. Preferences persist locally when browser storage is available. Zero shake disables shake; zero visual effects disables particles, exhaust and FOV effects. Browser audio is initialized by Play/Resume and suspended outside gameplay. Sounds are lightweight procedural synthesis, not recordings.

## Architecture

- `src/App.tsx`: loading/menu/game/pause/error lifecycle and multi-touch controls.
- `src/game/input`: normalized controls shared by keyboard, touch and future adapters.
- `src/game/vehicle/Vehicle.tsx`: one rigid body, four wheel rays, force/torque integration and post-step telemetry.
- `src/game/vehicle/arcade.ts`: fixed-step drift, jump and energy transitions.
- `src/game/vehicle/tuning.ts` and `arcadeTuning.ts`: SI-unit tuning, handling, suspension, boost, drift, air and landing constants.
- `src/game/vehicle/state.ts`: transient telemetry, compatible state flags and recovery zones.
- `src/game/camera`: speed/boost FOV, drift look-ahead, air follow and obstruction queries.
- `src/game/rendering`: canvas, diagnostics, bounded smoke/dust/skid pools.
- `src/game/audio`: user-activated Web Audio engine and short effect voices.
- `src/game/settings`: versioned optional local preferences.
- `src/game/world`: circuit, instanced barriers, drift pad, convex ramps and elevated platform.
- `src/ui`: HUD and settings controls.
- `src/game/assets`: reusable async GLTF loading/fallback; `public/assets`: future models/textures/audio/animation/environment files.
- `architecture.md`: product and development reference.

Rapier runs at 60 Hz with interpolation. React does not own per-step vehicle state; the HUD samples at 10 Hz. Grounded, jumping, airborne, landing and recovery are movement states; braking, drifting and boosting are compatible flags. Drift reduces rear grip gradually and restores it gradually. Scoring requires speed and a controlled slip angle, with score banking when grip recovers.

Phase 3 replaces the Phase 2 pitch/roll locks with low chassis mass placement, angular damping and soft upright torques. Air control is weaker than ground stabilization. Landing compression and vertical damping use real contact transitions. Severe crashes are possible; RESET is always available. Group 2 barriers/obstacles collide with the chassis but are excluded from group 1 wheel-support queries to prevent wall climbing.

Low quality caps DPR at 1 and disables mapped shadows; Medium caps at 1.4 and High at 1.8 with 1024px shadows. There are at most 64 pooled particles and 80 reusable skid marks. Frame-rate diagnostics update once a second; reported memory is JS heap where exposed, not total GPU/device memory.

## Verification

`npm test` runs state tests for boost depletion/rearm, jump edge/cooldown rules, drift/boost overlap, score banking and fixed-step resource consistency. GitHub CI runs these tests, lint, format and production build on pushes/PRs.

`arcade-check.mjs` checks the actual browser simulation: acceleration with/without boost, jumping, air correction and landing, drift/recovery, ramps, audio lifecycle, simultaneous touch input, settings, and phone layouts. Start a fresh dev server and set `DEV_URL` if not using port 5173. A fresh server avoids timestamped hot-reload module duplicates in telemetry imports. Install Playwright Chromium first (`npx playwright install chromium`). `driving-check.mjs` retains Phase 2 handling checks; `verify-production.mjs` checks the public build.

Actual 4 GB Android touch handling, sustained 30 FPS, memory pressure and thermal behavior still require physical-device testing. Automated desktop/mobile layouts do not certify phone performance. Current JS is approximately 1.20 MB gzipped; further download/graphics budgets should follow phone measurements. Dependency deprecation warnings are known; no new page errors were observed in the Phase 4 automated flow.

## Deployment and future work

Vercel builds `main` for production and other pushed branches for previews. Output is `dist`; configuration is `vercel.json`. No environment variables are required. Use focused feature branches for further work. Physics/input changes must preserve pause, focus-loss cleanup, touch cancellation and recovery. Keep asset ownership explicit and record future asset licenses. Profile before increasing scene complexity. Consult `architecture.md` before adding large worlds, aerial missions, streaming, accounts or multiplayer.

## Hybrid flight (Phase 4)

Press **F** or tap **FLY** to deploy wings. Assisted short takeoff is enabled, including from rest; the same Rapier body continues moving throughout deployment. **W / THRUST** accelerates, **A/D / arrows** turns and banks, **U/O / CLIMB/DIVE** changes altitude, **I/K** controls pitch and **Q/E** roll. **Space / AIRBRAKE** slows the vehicle while lift assistance maintains height. **N / NITRO** shares the ground nitro meter and supports aerial boosting. Default flight auto-level, altitude hold and landing assistance can be disabled individually in Settings.

Press **F / LAND** while flying to request a controlled descent. Wings remain deployed until stable wheel contact, acceptable attitude/vertical speed, downward clearance and a confirmation timer permit retraction. F can cancel a descent before touchdown. Hold AIRBRAKE during descent to stop horizontal travel. The marked H landing pad is centered at **(28, 26)** on the ground plane; ordinary drivable terrain and the elevated ramp lane also support landing. Rough landings are classified separately; a severe inverted landing enters a crash state with RESET recovery. Folding interrupted by loss of ground support restores flight instead of leaving the car wingless.

The bright ring is the next checkpoint. Four ordered plane crossings complete a lap; passing through the actual 3D aperture is required. Crossing the wrong way, hovering in a ring, or skipping an earlier ring does not advance the route. Checkpoints replenish some nitro/assist energy. Physical towers, a bridge and a floating obstacle extend the test space. Wing meshes are presentation elements; the existing chassis remains the collision body throughout transformation.

`src/game/flight/stateMachine.ts` owns valid transitions; `forces.ts` applies fixed-step thrust/lift/drag and attitude impulses; `tuning.ts` centralizes speed, altitude, takeoff, landing and banking limits. `src/game/art/VehicleVisual.tsx`, `AerialWorld.tsx` and `checkpoints.ts` own the visual/mechanical presentation, test airspace and swept checkpoint rules. Ground controllers still update suspension contacts, but do not apply engine forces or jump impulses during powered flight.

Normal cruise targets 18 m/s, full thrust 30 m/s and boosted full thrust 42 m/s. Climb/descent targets are bounded near +5/-4 m/s; altitude correction begins near the 48 m operating ceiling. World edges use spring/damper corrections outside ±82 m; severe escapes beyond ±145 m recover to a designated spawn. These are soft control targets rather than instantaneous velocity clamps. Absolute altitude and downward clearance (AGL) are shown separately, alongside vertical speed, wing/jet state, artificial horizon and ring progress.

Basic flight is unrestricted in the prototype. Nitro is limited; assist energy drains during extra climbing/boosting and regenerates otherwise. `limitAssistEnergy` is disabled by default and can enable energy restrictions for later balancing. Flight is deliberately assisted arcade motion, not a stall-accurate aircraft simulation.

Transform and jump presses are queued until a physics sample consumes them, so brief taps are reliable at low render rates. Touch actions are released when controls change context or unmount. Pause/background still clears input and suspends physics/audio; simulation state and deployment progress remain intact.

`npm test` includes arcade/flight/checkpoint/input, asset-contract and adaptive-quality tests. `flight-check.mjs` checks the live hybrid cycle, body continuity, boost, bank, climb, touch cancellation, pause and phone layouts. `flight-route-check.mjs` uses only normalized control input to fly the four-ring route and land in the H zone; its test pilot is not shipped as a player feature. Both accept `DEV_URL` for a fresh dev server. Ground mechanics retain `arcade-check.mjs` and `driving-check.mjs` coverage. The updated public-flow check is `node verify-production.mjs`.

Physical 4 GB Android frame rate, thermal behavior and touch comfort remain unverified. Desktop automation confirms behavior and responsive layouts, not device performance.

## Sunskip Valley graphics (Phase 5)

The player now drives the original Kestrel 07 cartoon coupe with rounded bodywork, animated wheels/suspension, folding wings, control surfaces and paired jet nozzles. Settings offers Sunset Coral, Lagoon Blue and Citrus Volt paint. Mint vegetation, warm rocks, navy roads, cream shoulders, checker gate, gradient sky and drifting clouds share one palette. Dust, skid marks, sparks and nozzle-attached flames reflect driving and flying.

Low/Medium/High graphics cap DPR at 1/1.4/1.8, active particles at 24/40/64 and skids at 32/56/80. Low disables mapped shadows. Adaptive graphics lowers resolution and detail after sustained slow frames, with cooldown and gradual recovery; it can be disabled. Diagnostics includes draws, triangles, geometry/texture counts and vehicle LOD.

Run `npm run assets:build` to regenerate GLBs; `npm test` includes 15 simulation/asset/adaptive tests. `art-check.mjs` checks paint, quality, caching, animation, responsive layouts and missing-model fallback. See [art direction](docs/art-style-guide.md) and [asset pipeline](docs/asset-pipeline.md). Nomad and Vector are exported concepts for future work. Physical Android frame rate, GPU compatibility and thermal acceptance remain pending.

## Phase 6 — Open-world foundation

The map now spans 1.6 km with five regions, a connected highway/spoke network, city grid, mountain detour, bridge, tunnel and landing/discovery locations. MAP opens the navigation view; ground and air exploration gates have independent ordered progression. Sector JSON downloads stream predictively with cancellation, eviction and deterministic fallback. Essential terrain/road collision remains resident for safety. See [world blueprint](docs/world-blueprint.md) for content, ownership, boundaries and current profiling limits. Run `node scripts/build-world.mjs`, `node --test world.test.mjs` and `node world-check.mjs` (supports `DEV_URL`). Real Android performance and extended thermal/memory acceptance remain pending.

## Camera controls (Phase 7)

Open CAMERA CONTROLS, enable the camera and calibrate a neutral wheel pose on a stable phone stand. Choose two hands or body lean; one model runs at a time. Camera frames remain local. Touch remains available, and STOP CAMERA releases the stream immediately. See [camera setup, gestures and validation limits](docs/camera-controls.md). Real-player accuracy and 4 GB Android performance acceptance remain pending.

## More realistic graphics

Natural terrain and road textures, detailed fir silhouettes, windowed buildings, metallic paint/glass, sloped cabin, soft contact shadows, clouded sky and mountain ridges replace the earlier pastel treatment. All added scans are free CC0 assets, compressed and hosted locally; there are no paid dependencies. Low prioritizes mobile cost; Medium/High add mapped shadows. See [graphics budgets and asset licenses](docs/realistic-graphics.md). Sustained 30 FPS on 4 GB Android remains a physical-device acceptance target.
