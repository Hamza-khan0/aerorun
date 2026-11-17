# Browser art asset pipeline

Run `npm run assets:build` to regenerate the original procedural assets with Three.js GLTFExporter. Source authoring lives in `scripts/build-vehicles.mjs`; outputs live in `src/assets/vehicles` and `src/assets/environments`. These generated models require no external assets. Photographic world materials have a separate free CC0 pipeline documented in `realistic-graphics.md`. Commit source and generated GLBs together.

## Export contract

Units are meters, Y is up and the vehicle faces negative Z. Preserve `Chassis`, `Wheel_FL/FR/RL/RR`, `Spin_FL/FR/RL/RR`, `Wing_L/R`, `Flap_L/R` and `Jet_L/R` names and local pivots. Export `DeployWings` and `RetractWings` clips for reuse. Runtime binds visual deployment to physics progress instead of running an independent animation clock. Keep the one existing Rapier chassis and wheel controller unchanged.

Geometry is merged by material within each animated part and welded. All buffers are embedded; there are no external texture dependencies. Painted surfaces use shared named materials. Props use vertex colors for inexpensive baked base shading. A tiny generated checker texture serves the start gate. Future textured assets should use atlases and evaluate KTX2 on actual devices before adoption.

| Asset               | Raw bytes |               Triangles | Gzip bytes measured locally |
| ------------------- | --------: | ----------------------: | --------------------------: |
| Kestrel detail      |   942,088 |                  47,942 |                     370,919 |
| Kestrel hero        |   334,192 |                  15,550 |                      95,648 |
| Kestrel mid         |   163,276 |                   6,418 |                      24,623 |
| Kestrel far         |    59,364 |                   1,034 |                       8,444 |
| Nomad concept       |   174,456 |                   6,526 |                      27,316 |
| Vector concept      |   163,312 |                   6,418 |                      24,633 |
| Shared valley props |    26,484 | Shared instanced meshes |       Measure after changes |

`manifest.json` and `art.test.mjs` check the generated contract, embedded buffers, animation names and budgets. Standard vehicles must remain below 400 KB raw and 20,000 triangles. The optional High-only detail variant has a separate 1.1 MB / 50,000-triangle limit. These are initial project guardrails; revise using physical-device profiling. The already small mid asset compresses to about 24 KB with gzip, so a Draco/Meshopt decoder is not currently justified. Reevaluate if asset complexity grows. Local gzip measurements are not a claim about CDN transfer encoding.

## Runtime and ownership

Vite URL imports produce content-hashed files. Vercel serves `/assets/*` with immutable caching. useGLTF caches shared geometry; vehicle instances clone and dispose their own materials. Scenery batches own their instance buffers/materials and preserve shared GLB geometry. Local Suspense and error boundaries show a procedural vehicle if its model fails, and omit unavailable scenery while gameplay continues. Loading is visible in the app.

Low loads the mid vehicle, caps DPR at 1, disables mapped shadows and uses 24 particles. Medium loads hero; High loads the separate detail model, falling back under sustained load. Both use DPR caps 1.4/1.8 and 40/64 particles. Far vehicle LOD switches beyond 52 m and returns below 44 m. Instanced fir trees use six-triangle silhouettes; scenery counts and distance follow the preset. Skid pools cap at 32/56/80. The newer baked cloud sky has no per-frame cloud simulation. See `realistic-graphics.md` for current texture provenance and selective terrain detail.

Adaptive graphics reduces resolution in 0.1 steps after six seconds above 39 ms, waits ten seconds between changes and recovers slowly after eighteen seconds below 27 ms. Scale stays between 0.65 and 1. It also reduces scenery/effects at lower scales. Users may disable it. Diagnostics report sampled frame time, draws, triangles, cached geometry/texture counts, resolution scale and vehicle LOD. JS heap is not total device/GPU memory.

Initial scene browser guardrails are under 160 draws/80,000 triangles on Low and under 300 draws/200 cached geometries/16 textures after quality switching. These checks catch regressions, not phone performance. Measure 30 FPS, memory pressure, shader warmup, repeated play, thermal behavior and real touch input on a representative 4 GB Android phone before certifying mobile acceptance.

## Validation

Run `npm test`, lint, format check and build. With a fresh Vite server, run `art-check.mjs` for paint, quality switching, caching, wing deployment, layouts and blocked-model fallback. Run `arcade-check.mjs` and `flight-route-check.mjs` to preserve driving and the full four-ring/landing route. Set `DEV_URL` when needed. `verify-production.mjs` tests the public build with `BASE_URL` override available.
