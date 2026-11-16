# Sunskip Valley art direction

Phase 5 establishes an original, sunny arcade racing world. Rounded silhouettes, broad color blocks and visible mechanical joints communicate speed and transformation at phone size. Avoid photographic textures, tiny surface noise and expensive screen effects.

## Shapes and materials

The Kestrel 07 is a compact coupe with oversized exposed wheels, rounded coral body, cream racing stripes, dark teal glass and paired rear jets. Folded wings stay attached at the shoulders; deployed wings form a readable wide silhouette. Dark mechanisms distinguish moving parts from paint. Cream headlamps and coral tail lamps identify orientation. Material names provide paint and accent customization without duplicate textures.

Nomad is the wider off-road concept with a roof rack; Vector is the lower streamlined concept. Their reusable GLBs are design foundations, not additional selectable finished vehicles. Kestrel is the implemented player car.

## Color roles

The exact shared values live in `src/game/art/palette.ts`.

| Role       | Treatment                                                           |
| ---------- | ------------------------------------------------------------------- |
| Player     | Coral, lagoon or volt paint; cream accent; navy mechanisms          |
| Road       | Navy asphalt, cream shoulder and center marks                       |
| Terrain    | Mint grass, layered green trees, warm peach rocks and distant hills |
| Sky        | Blue gradient and pale unlit clouds                                 |
| Checkpoint | Gold active ring, cyan inactive rings                               |
| Propulsion | Cyan outer flame, pale core, emissive nozzle                        |
| Feedback   | Cream dust, smoke, gold contact sparks, dark skid marks             |

## Lighting and animation

Use a warm directional sun, cool sky hemisphere and restrained ambient fill. Vertex shading darkens prop bases as inexpensive baked ambient shading. There are no custom cel shaders or postprocessing passes. Low uses a blob contact shadow; higher presets add a limited shadow map. Keep roads, ramps, rings and the H pad readable above scenery.

Wheel spin, steering and suspension read physics telemetry. Wing deployment follows the existing state machine's normalized progress; smooth interpolation changes presentation only. Wing control surfaces bank and jets lower during deployment. Exhaust bases remain fixed at the nozzle as flame length changes. Paint briefly responds to impacts. Effects respect the user's intensity control and bounded pools.

## Review

Review rear chase view, takeoff, full deployment, banking and landing in portrait and landscape. Check silhouette at small size, contrast against sky/ground, nozzle attachment, wheel contact and readable route markers. Decorative assets never add physics colliders. Preserve the existing circuit and flight route. Browser screenshots are useful visual evidence; physical Android GPU, thermal and 30 FPS acceptance remain required.
