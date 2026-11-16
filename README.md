# AERORUN — Phase 3 arcade racing prototype

A mobile-first browser driving playground built with React, strict TypeScript, Vite, Three.js / React Three Fiber / Drei, and Rapier. Includes raycast suspension, drifting, nitro, jumps and limited air correction. Wings and sustained flight are Phase 4.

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

Low quality caps DPR at 1 and disables shadows; balanced caps at 1.5 with 1024px shadows. There are 48 pooled smoke/dust particles and 80 reusable skid marks, with no unbounded particle spawning. Frame-rate diagnostics update once a second; reported memory is JS heap where exposed, not total GPU/device memory.

## Verification

`npm test` runs state tests for boost depletion/rearm, jump edge/cooldown rules, drift/boost overlap, score banking and fixed-step resource consistency. GitHub CI runs these tests, lint, format and production build on pushes/PRs.

`arcade-check.mjs` checks the actual browser simulation: acceleration with/without boost, jumping, air correction and landing, drift/recovery, ramps, audio lifecycle, simultaneous touch input, settings, and phone layouts. Start a fresh dev server and set `DEV_URL` if not using port 5173. A fresh server avoids timestamped hot-reload module duplicates in telemetry imports. Install Playwright Chromium first (`npx playwright install chromium`). `driving-check.mjs` retains Phase 2 handling checks; `verify-production.mjs` checks the public build.

Actual 4 GB Android touch handling, sustained 30 FPS, memory pressure and thermal behavior still require physical-device testing. Automated desktop/mobile layouts do not certify phone performance. Current JS is approximately 1.18 MB gzipped; further download/graphics budgets should follow phone measurements. Dependency deprecation warnings are known; no new page errors were observed in the Phase 3 automated flow.

## Deployment and future work

Vercel builds `main` for production and other pushed branches for previews. Output is `dist`; configuration is `vercel.json`. No environment variables are required. Use focused feature branches for further work. Physics/input changes must preserve pause, focus-loss cleanup, touch cancellation and recovery. Keep asset ownership explicit and record future asset licenses. Profile before increasing scene complexity. Consult `architecture.md` before adding wings/flight, races, streaming, accounts or multiplayer.
