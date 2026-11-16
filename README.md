# AERORUN — Phase 1 foundation

Mobile-first browser driving/flying game foundation. React, TypeScript (strict), Vite, Three.js, React Three Fiber, Drei, and Rapier. Flight, full vehicle dynamics, races, streaming, tracking, and multiplayer are later phases.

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

Enter Test World from the menu. WASD/arrow keys or touch arrows, GO, and BRAKE move the placeholder. Escape or the pause button pauses; resume continues. Backgrounding or losing focus pauses and clears input. Leaving the test area automatically respawns the vehicle. WINGS is reserved for the later flight phase and has no gameplay effect yet. Settings selects low or balanced graphics. Rotate to landscape for more space; portrait remains usable.

## Architecture

- `src/App.tsx`: loading/menu/gameplay/pause/error lifecycle and interface.
- `src/game/rendering`: responsive WebGL canvas, lighting, diagnostics.
- `src/game/input`: normalized controls; independently keyed sources prevent stuck keys.
- `src/game/vehicle`: placeholder body, basic movement, shared pose.
- `src/game/camera`: smoothed configurable third-person camera.
- `src/game/world`: procedural terrain, road, props and physical test cubes.
- `src/game/assets`: asynchronous GLTF loader with fallback.
- `src/game/config.ts`: physics timestep and graphics presets.
- `src/game/networking`: documented future integration boundary.
- `public/assets`: models, textures, audio, animations, environments.
- `architecture.md`: product plan and future system boundaries.

Rapier owns collision and gravity at 60 Hz with interpolation. Placeholder movement is deliberately simple, not finished driving physics. React owns screen state; per-step movement stays outside React. Diagnostics update once per second. Memory means JS heap only when Chromium exposes it, not total GPU/device memory. Low quality caps DPR at 1 with no shadows; balanced caps at 1.5 with 1024px shadows. Geometry is procedural with no production asset downloads. Physics pauses in menus while rendering continues to display the scene.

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
