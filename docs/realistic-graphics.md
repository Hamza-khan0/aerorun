# Graphics revision — realistic materials within mobile budgets

This revision replaces the earlier pastel art direction with natural colors, photographed CC0 surfaces, textured architecture, detailed fir silhouettes, metallic vehicle materials, clouded sky, distant ridgelines and softer contact shadows. It aims for a more believable mobile game appearance. It does not claim desktop photorealism or certified 30 FPS on untested phones.

## Free assets and ownership

All services and assets used for this revision are free. Four local WebP files total 335,826 bytes (about 328 KiB). Asphalt, grass and stone are 512×512; the fir silhouette is 512×1024. They are reduced/derived from Poly Haven CC0 sources:

- [Asphalt 02](https://polyhaven.com/a/asphalt_02)
- [Grass Ground](https://polyhaven.com/a/grass_ground)
- [Rock Face](https://polyhaven.com/a/rock_face)
- [Fir Tree 01](https://polyhaven.com/a/fir_tree_01): only twig color/alpha images; the large model is not included.
- [Poly Haven license](https://polyhaven.com/license): CC0 assets may be used commercially and modified without payment.

`prepare-materials.mjs` resizes/compresses surfaces and composes a tree silhouette from photographed twig imagery. Original downloads are held in ignored `test-results/material-sources`; derived assets are committed under `src/assets/materials`. No hotlinks, accounts, paid APIs, subscriptions or paid plugins are used at runtime. The car, facade atlas, contact shadow, sky and distant geometry are original project work.

## Rendering choices

`SurfaceLibrary.tsx` owns shared maps and loads the four hashed local images over procedural fallbacks. Failed downloads leave usable materials. Materials are reused across sectors and survive sector eviction; the provider disposes maps at shutdown. Expected total source texture allocation including mipmaps is roughly 11 MiB for these surfaces, facade, sky and contact maps, plus the small prefiltered reflection target. This estimate excludes render buffers, shadows, GLBs and browser overhead.

Roads use world-aligned UVs, consistent asphalt through the drift area and subdued concrete barriers. Terrain blends grass/rock colors by elevation/slope without introducing collision changes. Facade windows, sills and roof detail are baked into one 512 px atlas. Tree foliage uses three intersecting alpha-tested planes (six triangles per tree), instanced by sector, with opaque depth writes; there is no blended forest particle cloud. Geometry remains simple at distance. Near buildings/rocks retain existing simplified colliders.

Vehicle materials distinguish metal paint, reflective glass, rubber and machined parts; a one-time generated environment supplies reflections without per-frame reflection captures. The cabin has sloped glass. Wings and jet mechanisms still follow physics telemetry. Idle jet cores are dark; powered cores glow. Low uses a small soft contact map and avoids dynamic shadow maps. Medium/High use one 1024 px directional shadow map following the vehicle, limited to a 48 m square. Vegetation and ground contacts avoid expensive screen-space ambient occlusion.

The sky uses one small baked cloud texture on a sphere. A distant ridge mesh adds 1,152 triangles in one draw. No real-time clouds, ray tracing, bloom, volumetric lighting or additional rendering framework is required. Rendering presets, adaptive resolution, particle limits, world residency and model LOD remain available.

## Validation

Run `npm test`, lint, build and format checks. `art-check.mjs` exercises Low/Medium/High, paint changes, cached models, bounded textures/geometries, responsive layouts and model-load failure. `arcade-check.mjs` and `flight-route-check.mjs` cover existing mechanics. Software-rendered desktop FPS is recorded only as diagnostic evidence and cannot predict Android FPS. Measure sustained frame time, GPU memory, loading, temperature and camera-on/camera-off play on an actual 4 GB Android phone before performance acceptance.

## Selective polygon increase

High now loads a separate Kestrel detail GLB: **47,942 triangles**, 942,088 bytes raw (370,919 bytes gzip measured locally), versus 15,550 triangles in the Medium model. It keeps the same 37 material/animation draws. The Low model has 6,418 triangles and rounder 14-segment wheels; distant LOD remains 1,034 triangles. High's larger asset is fetched only when selected. At adaptive scale below 0.95 the car returns to Medium, then below 0.75 to Low. Existing six-second slow-frame detection and recovery hysteresis gate these switches.

`DetailedTerrain.tsx` requests visual tessellation from a dedicated worker. It retains the existing collision grid and coarse fallback while work runs. Only cells near the vehicle subdivide: High uses four subdivisions within 180 m; Medium two within 130 m; Low two within 60 m. At the origin this produces 52,208 / 33,224 triangles for High / Low, compared with the old 32,768-triangle terrain. Extra relief stays within 3.5 cm and vanishes at cell boundaries, preserving seams. Focus moves in 100 m increments; only one worker job runs at a time, and replaced GPU geometry is disposed. Automated tests enforce fewer than 60,000 terrain triangles and finite buffers. This increases nearby detail without subdividing the entire 1.6 km map.
