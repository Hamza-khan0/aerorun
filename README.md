# AERORUN — Phase 2 driving prototype

Mobile-first browser driving/flying game foundation. React, TypeScript (strict), Vite, Three.js, React Three Fiber, Drei, and Rapier. Flight, race rules, streaming, tracking, and multiplayer are later phases.

## Run

Node.js 24 and npm are recommended.

```
npm ci
npm run dev -- --host 0.0.0.0
npm run build
npm run preview -- --host 0.0.0.0
npm run lint
npm run format:check
```

Open the printed URL. A phone on the same network can use the computer's LAN IP; Windows firewall may need to allow the dev server. Use the HTTPS deployment for public/device tests.

## Play

Enter Test World from the menu. W/Up or GO accelerates, A/D or Left/Right steers, Space or BRAKE stops, and S/Down or REV reverses after slowing down. R or RESET recovers the car. Escape or the pause button pauses; resume continues. Backgrounding or losing focus pauses and clears input. Leaving the test area automatically respawns the vehicle. The speedometer shows km/h and D/N/R; DIAGNOSTICS shows signed velocity, steering and wheel contacts. Settings selects low or balanced graphics. Rotate to landscape for more space; portrait remains usable.

## Architecture

- `src/App.tsx`: loading/menu/gameplay/pause/error lifecycle and interface.
- `src/game/rendering`: responsive WebGL canvas, lighting, diagnostics.
- `src/game/input`: normalized controls; independently keyed sources prevent stuck keys.
- `src/game/vehicle`: raycast controller, tuning, wheel animation and telemetry.
- `src/game/camera`: smoothed configurable third-person camera.
- `src/game/world`: procedural terrain, road, props and physical test cubes.
- `src/game/assets`: asynchronous GLTF loader with fallback.
- `src/game/config.ts`: physics timestep and graphics presets.
- `src/game/networking`: documented future integration boundary.
- `public/assets`: models, textures, audio, animations, environments.
- `architecture.md`: product plan and future system boundaries.

Rapier owns collision and gravity at 60 Hz with interpolation. Four raycast wheels apply suspension, traction, engine and braking forces. React owns screen state; per-step movement stays outside React. Diagnostics update once per second. Memory means JS heap only when Chromium exposes it, not total GPU/device memory. Low quality caps DPR at 1 with no shadows; balanced caps at 1.5 with 1024px shadows. Geometry is procedural with no production asset downloads. Physics pauses in menus while rendering continues to display the scene.

## Deployment

Vercel uses `npm run build` and `dist` (configured in vercel.json). Connect this GitHub repository to a Vercel Vite project. Production branch is main; pushes to development/feature branches create previews. GitHub Actions checks lint, formatting, and the strict production build. Keep .env files, node_modules, dist, browser reports and .vercel out of Git. No secrets are needed for this client-only foundation.

## Development standards

Use typed contracts and reusable components. Add new input adapters through the controls interface, not inside physics. Keep camera, rendering, physics, and gameplay concerns separate. Document asset licenses. Profile before raising detail. Test lifecycle interruptions and pointer cancellation when changing controls. Preserve touch fallback for future camera controls. See architecture.md before adding later systems.

## Verification limits

A real 4 GB Android device is required to certify the 30 FPS target and sustained thermal behavior. Desktop/mobile emulation does not establish that performance. Offline reopening/PWA caching is not implemented in Phase 1. The interface uses system fonts and needs no font service. No login or game server is required.

## Deployment

Production: https://aerorun-lilac.vercel.app
Repository (private): https://github.com/Hamza-khan0/aerorun

Vercel builds `main` for production and other pushed branches for previews. The `development` branch is available for subsequent work. Build output is `dist`; settings are in `vercel.json`. GitHub Actions checks clean install, lint, format, and production build. Reconnect/import the repository through Vercel if setting up another project. No environment variables are required for Phase 1.

Validation: local interaction checks pass via `node smoke.mjs` (dev server running; `npx playwright install chromium` first). `node verify-production.mjs` checks the public launch flow. Actual Android device/thermal validation remains outstanding. Automated browser FPS varies with host/GPU emulation and cannot certify the phone target.

## Phase 2 controls and vehicle model

The car now uses Rapier's four-wheel raycast vehicle controller: suspension springs and damping, engine forces, braking impulses, and lateral tire grip act on a single 650 kg rigid body. CCD, a lowered center of mass, angular damping and contact-dependent upright assistance support collision stability. Free pitch/roll allow suspension to follow the small test rise. No forced position or velocity steering is used during normal driving.

- W / Up / GO: forward throttle.
- S / Down / REV: brake forward momentum, then reverse at low speed.
- Space / BRAKE: brake without automatically reversing.
- A/D or Left/Right: speed-sensitive smoothed steering, including reverse steering.
- R / RESET: recover at the start straight with velocity cleared.
- DIAGNOSTICS: toggle signed velocity, steering angle, throttle and wheel contacts.

Tune SI-unit parameters in `src/game/vehicle/tuning.ts`. The current engine tapers toward 30 m/s forward and 8 m/s reverse; these are propulsion targets, not hard clamps on impact/downhill velocity. Wheel meshes follow suspension length, rotate with distance and steer at the front axle. The chase camera raycasts against fixed scenery to shorten its boom at obstructions. Track barriers share one instanced draw call and one static body with box colliders.

`node driving-check.mjs` runs local browser driving checks; set DEV_URL to the fresh dev server URL when using a port other than 5173. Start with a fresh dev server so hot-module timestamps do not create a separate telemetry module in the test. Physical Android playtesting and sustained 30 FPS certification remain pending.

For Phase 2 the chassis stays upright through Rapier rotation constraints. This is intentional arcade ground handling; it is not a full vehicle dynamics simulator. Suspension queries ignore barrier/obstacle tops to avoid wall climbing. Flight will need a new rotation policy.
