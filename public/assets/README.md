# Asset conventions

Use models/ for GLB/GLTF; textures/, audio/, animations/, and environments/ for other resources. Add source/license details alongside production assets. Use lowercase versioned names and keep mobile budgets measured.

The current scene is procedural and has no external model dependency. `ModelAsset` supports asynchronous GLTF loading and a caller-supplied procedural fallback for loading or failed requests. Its shared useGLTF cache owns model resources; instances clone the scene graph without disposing shared geometry/materials.
