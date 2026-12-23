# Offline cuisine atlas
 
- **Geometry source:** Natural Earth, 1:50m Admin 0 Countries, available from https://www.naturalearthdata.com/downloads/50m-cultural-vectors/50m-admin-0-countries-2/ .
- **License:** Public domain. Natural Earth's published terms are https://www.naturalearthdata.com/about/terms-of-use/ . They explicitly permit modification and redistribution of its raster and vector map data.
- **Source snapshot:** https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson, SHA256 3e458fc036ad0a66411f2c1e6cac49c5d7bfb81cb1123bc513b22511a2b7fdeb.
- **Geometry changes:** equirectangular screen-space projection (960 × 480), Ramer–Douglas–Peucker simplification at 0.38 screen px, two-digit coordinate quantization, tiny insignificant separate islands below 0.08 square screen px omitted unless largest available ring. Small countries use a visual marker derived from the polygon centroid. All marked regions are source matches, not invented locations.
- **Recipe data:** existing Fridge of Disappointment recipe catalog, retain its existing CC BY-SA 4.0 source attribution. The atlas groups existing recipe IDs; does not create or alter recipe data. Unknown origin records stay list-only and are counted separately. The source label Korea is not divided into North and South; its geography is the grouped two Natural Earth Admin-0 areas and a note explicitly disclaims specific state assignment. Cartographic groupings do not imply any political position.
- **Metric:** regional personal disappointment is the unweighted mean of actual missing/required distinct canonical ingredient IDs across the source region's recipes; no online/community metric is implied.

## Integration

Add `atlas-geometry.js`, `atlas.js`, `atlas.css`, and this source notice to the offline bundle. Load geometry first, then module before app code invokes `FridgeAtlas.open(ctx)`. The JSON twin is provided for native rendering. It contains `viewBox:[0,0,960,480]`, and `countries`: objects with `name`, `code`, `rings` (projected coordinate list), `recipes` (source label exists), `center`, `marker`, optional `sourceGroup`. Polygon fill uses even-odd winding. Mapping count is derived dynamically at runtime; no external runtime fetch or map service.

Run `node test-atlas.cjs` in this build directory against the current 3332-recipe source.
