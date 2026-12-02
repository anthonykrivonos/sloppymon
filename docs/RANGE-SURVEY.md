# Distant ridge sources

The highland is non-walkable scenery. Route heights, collision, the player camera, near foliage, time of day and exposure are independent. Nothing is downloaded when the game starts or plays.

## Source and placement

- The base is the USGS National Map 3D Elevation Program's **bare-earth elevation** grid around Yosemite, California. This is an adaptation for fictional Kanto, not a map of Yosemite. The original 296×296 crop and its bytes have not changed. The northwest sector also reads a 98×206 strip from the *same* 512×512 grid; it overlaps the original by two columns.
- The old azimuthal projection inflated about 50 survey pixels of radius around a 328-game-metre ring. A few radial vertex rows then won nearly the entire skyline behind the lodge. Its outer boundary at radius 442 was **not** the visible edge. The other sectors retain that original placement. Between azimuths 177° and 260° the new projection feathers in; between 197° and 240° it is fully Cartesian. A source pixel spans 2.53 game metres in **both** horizontal directions, rotated 185°; height is `(elevation − 1160) × .072` before the buried foot and far-side taper. The maximum radius in that sector is 610, rather than 442. The valley foot and backside are adapted terrain, not unmodified survey.
- A separate, registered 608×448 float elevation export covers source pixel edges `[298,294] – [450,406]` at four times the original linear resolution: about **18.09 m** initially sampled per pixel rather than 72.36 m. It is a different measurement, not a bilinear enlargement. Only residuals relative to the original whole-metre heights are packed. Both the mesh and its surface normals sample the reconstructed field. Packing quantizes to the nearest metre at the source sample centres. The original and finer SHA-256 digests are in the generated modules.

Source for both grids: [USGS National Map 3DEP image service](https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer). Original `exportImage`: `bbox=-119.83,37.63,-119.42,37.93`, `bboxSR=4326`, `imageSR=32611`, `size=512,512`. Nested `exportImage`: `bbox=271827.848217,4173818.149287,282826.693119,4181922.561320`, `bboxSR=32611`, `imageSR=32611`, `size=608,448`. Both: `format=tiff`, `pixelType=F32`, `renderingRule={"rasterFunction":"None"}`, `interpolation=RSP_BilinearInterpolation`, `noData=-999999`, `f=image`. These are elevation samples, not USGS imagery, vegetation labels, textures or hillshades.

## What is measured, and what is material

A DEM (digital elevation model) describes heights over a horizontal plane. It does not describe the surface down a nearly vertical wall. The local material uses fine measured slopes, topographic prominence, converging drainage and sightlines to the surrounding terrain. It estimates where rock sheds soil and where scree and conifers can collect. Distant crowns are a surface-lighting approximation, not new route trees. Four directional terrain-horizon angles follow the game's changing key light; sky visibility is independent of that direction. Elevated rays through the valley air use the integrated density along their path rather than the old mandatory minimum veil. No other material, exposure or fog density changes.

Steep outcrops also carry **face-plane joint relief**, adapted from the scalar displacement of [Marble Cliff 05](https://polyhaven.com/a/marble_cliff_05) by **Amal Kumar**, [Poly Haven CC0](https://polyhaven.com/license). The source is the 1k, 16-bit displacement PNG, not its colour image, normal, ambient occlusion or lighting. The small tile describes fissure gradients and recesses on three planes so an entire wall is not drawn from one stretched elevation texel. Its use is artistic, not a claim about Yosemite lithology. Its original digest is in `src/render/highland-joints.js`.

## Mesh and authoring

Angular refinement is confined to the new sector. Different numbers of radial samples are joined without cracks; both rings still share a material, do not cast into the game's shadow maps, and use at most two draws. Two copies of the **indices only** permit a visible arc to wrap without per-frame buffer uploads. An ordinary 16:9 camera submits only the arc that may intersect its viewing volume; total unique geometry is not the draw count. The original clearance remains: the nearest radius is 276.

Optional authoring with Python and Pillow (not a game dependency):

```sh
python tools/bake-range-survey.py original.tif src/render/highland-samples.js
python tools/bake-range-survey.py original.tif src/render/highland-east.js --east-strip
python tools/bake-lodge-detail.py original.tif nested.tif src/render/highland-detail.js
python tools/bake-cliff-joints.py original-displacement.png src/render/highland-joints.js
```

`bun test tests/range-relief.test.js tests/lodge-transect.test.js` checks route clearance, angular and radial joins, raw sample anchors, real visible-arc coverage and static texture properties. CPU checks and builds do not substitute for matched gameplay frames.
