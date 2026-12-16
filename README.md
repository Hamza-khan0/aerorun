# AERORUN: Sunskip Valley

**A browser 3D driving game where the car grows wings and flies, playable by keyboard, touch or webcam gestures processed on the device.**

[![Quality checks](https://github.com/Hamza-khan0/aerorun/actions/workflows/checks.yml/badge.svg)](https://github.com/Hamza-khan0/aerorun/actions/workflows/checks.yml)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)
![React](https://img.shields.io/badge/React-19-149ECA?logo=react&logoColor=white)
![Three.js](https://img.shields.io/badge/Three.js-React_Three_Fiber-black?logo=threedotjs)
![Rapier](https://img.shields.io/badge/Physics-Rapier-orange)
![MediaPipe](https://img.shields.io/badge/Vision-MediaPipe-0097A7)

**Play it:** https://aerorun-lilac.vercel.app (needs WebGL2; camera controls are optional)

[Why](#why-this-exists) · [Features](#what-it-does) · [Architecture](#architecture) · [Communication](#how-the-components-communicate) · [Setup](#getting-started) · [Controls](#controls) · [Testing](#testing) · [Limitations](#status-and-limitations)

## Why this exists

Open-world racers normally mean a large install. AERORUN explores how much of one can run from a shared link: a continuous drive, take off, fly and land loop in a mobile-first web page, designed with a 4 GB Android phone as the target. Camera steering is an optional extra, so the game always remains playable by touch or keyboard.

The project was built in phases: a driving prototype, arcade physics, flight, art, an open world, camera controls and a graphics revision. [architecture.md](architecture.md) records each phase; its opening sections are the original plan, not the current state.

## What it does

- **Drives** a four-wheel raycast vehicle with suspension, drifting, nitro, jumps and ramps.
- **Transforms and flies** using the same physics body: wing deployment, assisted takeoff, banking, climb and descent, and guarded landing.
- **Covers a 1.6 × 1.6 km world** with five regions, connected roads, landmarks, ground gates and air rings.
- **Streams scenery** in 64 sectors, predicting where the player is heading.
- **Accepts camera input** by tracking two hands or upper-body lean, with calibration and automatic braking when tracking is lost.
- **Adapts rendering** through three quality presets, automatic resolution scaling and vehicle levels of detail.
- **Synthesises audio** in the browser rather than playing recordings.

There is no backend, account or multiplayer. Everything runs in the player's browser.

## Architecture

```mermaid
flowchart TD
  K["Keyboard (App.tsx)"] --> C["controls store (controls.ts)"]
  T["Touch (HybridControls.tsx)"] --> C
  CAM["Webcam + CameraControls.tsx"] -->|"ImageBitmap"| VW["vision.worker.ts (MediaPipe)"]
  VW -->|"landmarks"| G["gestures.ts"]
  G --> C
  C -->|"ControlFrame, 60 Hz"| V["Vehicle.tsx"]
  V <--> F["Flight and arcade state"]
  V <--> R["Rapier physics"]
  V -->|"writes after each step"| P["vehiclePose"]
  P --> CC["Chase camera, effects, audio"]
  P --> H["HUD, 10 Hz"]
  P --> OW["OpenWorld.tsx"]
  OW <-->|"fetch"| J["64 sector JSON files"]
  P --> DT["DetailedTerrain.tsx"]
  DT <-->|"postMessage"| TW["terrain.worker.ts"]
```

## How the components communicate

There are no AI agents and no server. Components communicate through two shared in-memory objects and two Web Workers:

- **`controls`** collects every input source and exposes a normalised `ControlFrame`.
- **`vehiclePose`** is a mutable telemetry object. Physics writes it; the camera, effects, audio, HUD, streaming and terrain read it.
- **Workers** exchange messages with the main thread using `postMessage`, transferring image and geometry buffers instead of copying them.

| Component                                              | Job                                       | Receives                           | Produces                          | Hands off to                                              |
| ------------------------------------------------------ | ----------------------------------------- | ---------------------------------- | --------------------------------- | --------------------------------------------------------- |
| [`controls.ts`](src/game/input/controls.ts)            | Merge input sources                       | Named digital and analogue sources | `ControlFrame`                    | Vehicle                                                   |
| [`Vehicle.tsx`](src/game/vehicle/Vehicle.tsx)          | Run each fixed step                       | `ControlFrame`, Rapier contacts    | Forces, then `vehiclePose`        | Rapier and all readers                                    |
| [`stateMachine.ts`](src/game/flight/stateMachine.ts)   | Decide flight transitions                 | Height, speed, contacts, attitude  | `FlightPhase`, wing deployment    | [`forces.ts`](src/game/flight/forces.ts)                  |
| [`CameraControls.tsx`](src/ui/CameraControls.tsx)      | Own the webcam, worker and calibration    | Video, landmarks                   | `vision` input source             | `controls`                                                |
| [`vision.worker.ts`](src/game/vision/vision.worker.ts) | Detect landmarks off the main thread      | `init`, `frame`                    | `ready`, `result`, `error`        | `CameraControls`                                          |
| [`gestures.ts`](src/game/vision/gestures.ts)           | Turn landmarks into steering and gestures | Landmarks, calibration             | `Observation`, confirmed pulse    | `CameraControls`                                          |
| [`OpenWorld.tsx`](src/game/openworld/OpenWorld.tsx)    | Load and evict scenery                    | `vehiclePose`, sector JSON         | Instanced props, nearby colliders | Scene and physics                                         |
| [`terrain.worker.ts`](src/game/art/terrain.worker.ts)  | Subdivide nearby terrain                  | `{ level, x, z, key }`             | Typed geometry buffers            | [`DetailedTerrain.tsx`](src/game/art/DetailedTerrain.tsx) |

### The fixed-step loop

Rapier runs at 60 Hz with interpolation, independently of the display rate:

1. **Before the step**, `Vehicle` calls `controls.sample()`, advances the flight and arcade state, then applies wheel forces or flight impulses.
2. **Rapier** resolves movement and collisions.
3. **After the step**, `Vehicle` writes position, speed, wheel contact, ground clearance and flight status to `vehiclePose`.
4. **Readers** use that telemetry. React state is not updated per physics step; the HUD takes a copy every 100 ms.

Flight moves through `driving → deploying → takeoff → flying → descending → landing → retracting → driving`, with a `crashed` state recovered by RESET.

### From a hand gesture to the car

```mermaid
sequenceDiagram
  participant U as Player
  participant C as CameraControls
  participant W as Vision worker
  participant G as gestures.ts
  participant I as controls store
  participant V as Vehicle
  U->>C: Enable camera
  C->>W: init (hands or pose)
  W-->>C: ready
  U->>C: Calibrate neutral pose
  loop One frame in flight, target 5 to 10 Hz
    C->>W: frame (transferred ImageBitmap)
    W-->>C: result (landmarks, inference time)
    C->>G: observe, then interpret
    G-->>C: steer, confirmed gesture, pulse
    C->>I: analog and set, source "vision"
  end
  V->>I: sample at each 60 Hz step
  I-->>V: ControlFrame
```

### Failure handling

| Situation                            | Response                                              |
| ------------------------------------ | ----------------------------------------------------- |
| Hands or body not visible            | Gesture actions are released and the brake is applied |
| No vision result for over one second | A watchdog applies the brake                          |
| Model not ready after 45 seconds     | Camera stops; touch and keyboard remain available     |
| Window loses focus                   | Input clears, the game pauses and the camera stops    |
| Sector file fails or is invalid      | The same sector is regenerated from its seed          |
| Terrain worker fails                 | The existing terrain mesh stays visible               |
| Vehicle leaves the valid world       | It is reset to a safe spawn                           |

## Tech stack

| Layer             | Technology                                                     | Use here                                    |
| ----------------- | -------------------------------------------------------------- | ------------------------------------------- |
| Interface         | React 19, TypeScript                                           | Menus, HUD, settings and lifecycle          |
| Rendering         | Three.js, React Three Fiber, Drei                              | Scene, instancing and model loading         |
| Physics           | Rapier via `@react-three/rapier`                               | Vehicle controller, rays and collisions     |
| Vision            | MediaPipe Tasks Vision                                         | Hand and pose landmarks in a worker, on CPU |
| Audio             | Web Audio API                                                  | Procedural engine and effect sounds         |
| Build and hosting | Vite, Vercel                                                   | Static build and caching headers            |
| Quality           | Node test runner, Playwright, Oxlint, Prettier, GitHub Actions | Tests, browser scripts and checks           |

## Engineering decisions worth noting

1. **One physics body for car and aircraft.** Transformation changes the forces, not the object, so momentum carries through takeoff and landing. Wings are visual only and have no collider of their own.
2. **Collision terrain never streams.** Coarse ground and road colliders stay loaded while scenery comes and goes. This uses fixed memory but prevents a slow download from dropping the car through the world.
3. **Extra terrain detail is visual only.** The worker adds at most 3.5 cm of relief, fading to zero at cell borders, so physics and neighbouring cells still line up.
4. **Taps are queued as pulses.** A short jump or transform press is kept until a physics step consumes it, even at a low frame rate.
5. **Gestures need confirmation.** A pose must be held for more than 450 ms, and a one-shot action fires once until the pose changes. This trades speed for fewer accidental transformations.

## Project structure

```text
src/
  App.tsx              Game lifecycle and keyboard handling
  game/
    input/             Shared control store
    vehicle/           Driving, arcade state and telemetry
    flight/            State machine, forces and rings
    vision/            Gesture logic and MediaPipe worker
    openworld/         World data and sector streaming
    art/               Terrain worker, materials and adaptive quality
    camera/ audio/ rendering/ settings/ world/
  ui/                  HUD, settings, touch and camera panels
  assets/              Vehicle models, materials and sector JSON
public/vision/         Self-hosted MediaPipe models and runtime
scripts/               Vehicle, world and material generators
docs/                  Design, asset and validation notes
*.test.mjs             Node tests
*-check.mjs            Playwright browser scripts
```

## Getting started

**Prerequisites:** Node.js 24, npm and a WebGL2 browser. There are no environment variables to set.

```sh
git clone https://github.com/Hamza-khan0/aerorun.git
cd aerorun
npm ci
npm run dev
```

Open http://localhost:5173.

| Command                                 | Purpose                            |
| --------------------------------------- | ---------------------------------- |
| `npm run build`                         | Type-check and build to `dist/`    |
| `npm run preview`                       | Serve the production build locally |
| `npm run lint` / `npm run format:check` | Static checks                      |
| `npm run assets:build`                  | Regenerate vehicle and prop models |
| `node scripts/build-world.mjs`          | Regenerate sector JSON             |

To try it on a phone, run `npm run dev -- --host 0.0.0.0` and open the printed LAN address. Browsers block camera access on plain-HTTP LAN addresses, so use an HTTPS deployment to test gestures.

## Controls

| Action           | Keyboard          | Touch                      | Two-hand camera mode    |
| ---------------- | ----------------- | -------------------------- | ----------------------- |
| Accelerate       | W / Up            | GO (THRUST in flight)      | Open hands              |
| Steer or bank    | A/D or Left/Right | Arrows                     | Turn an imaginary wheel |
| Brake / airbrake | Space             | BRAKE / AIRBRAKE           | Two fists               |
| Reverse          | S / Down          | REV                        | -                       |
| Drift            | Shift + steer     | DRIFT + arrow              | One fist                |
| Nitro            | N                 | NITRO                      | Pinch with both hands   |
| Jump             | J                 | JUMP                       | Hold both wrists low    |
| Fly / land       | F                 | FLY / LAND                 | Hold both wrists high   |
| Climb / descend  | U / O             | CLIMB / DIVE               | Raise / lower hands     |
| Pitch / roll     | I/K, Q/E          | NOSE (pitch up, in flight) | -                       |
| Reset / pause    | R / Escape        | RESET / pause button       | -                       |

Open **CAMERA CONTROLS**, enable the camera, hold a comfortable neutral pose and calibrate. Body mode supports steering, accelerating, braking, climbing, descending, flying and landing. See [camera setup](docs/camera-controls.md).

## Testing

```sh
npm test
```

The 24 tests cover driving and flight rules, ring crossings, input merging, gesture logic, world generation, model budgets and terrain limits. All 24 passed locally on Node 24.12 when this README was written. GitHub Actions is configured to run tests, lint, formatting and the build on pushes and pull requests.

Browser scripts need Chromium (`npx playwright install chromium`) and a running dev server. Most read `DEV_URL`; `vision-check.mjs` reads `BASE_URL`.

```sh
# macOS / Linux / Git Bash
DEV_URL=http://localhost:5173 node flight-check.mjs
```

```powershell
# Windows PowerShell
$env:DEV_URL = "http://localhost:5173"; node flight-check.mjs
```

## Status and limitations

- The single-player game is a playable prototype.
- **The 30 FPS target on a 4 GB Android phone is not verified.** Heat, battery use and touch comfort also need physical-device testing.
- **Gesture accuracy with real players has not been measured.** Unit tests use constructed landmarks; the browser check uses a synthetic camera.
- Camera mode needs roughly 20 to 23 MB of model and runtime files (uncompressed), depending on the mode.
- Discoveries and gate progress last for the session only. Settings and the neutral calibration are saved locally.
- Multiplayer, offline play, opponents and missions are not implemented. Nomad and Vector are concept models, not selectable cars.

## Credits

- Surface and foliage images are derived from [Poly Haven](https://polyhaven.com/license) CC0 assets, listed in [docs/realistic-graphics.md](docs/realistic-graphics.md).
- The MediaPipe runtime and models come from Google; see [NOTICE](public/vision/NOTICE.txt) and [LICENSE](public/vision/LICENSE.txt).
- Vehicle and prop models are generated by [scripts/build-vehicles.mjs](scripts/build-vehicles.mjs).
