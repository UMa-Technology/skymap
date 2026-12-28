# Changelog

## 2026-12-28 — v1.5.0

1. **Illustrations for the Chinese sky culture, in two sets.** `chinese` now has 18 illustrations covering the Twenty-Eight Mansions, redrawn from the star maps of Han dynasty tombs in flat colours and ink. The new sky culture `chinese-new` has the same lines, names and constellation ids with a realistic set of the same figures, like `western` and `western-new`. Its id has to start with `chinese`: that prefix is what enables the Chinese star names in the engine. Hosts select it with `setSkyCulture('chinese-new')`.
2. **One illustration can cover several constellations.** `image` in a sky culture's `index.json` takes an optional `shared_with`, the ids (at most 8) of the other constellations drawn by the same image. Selecting any of them lights the image up. The Azure Dragon spans six mansions, the Vermilion Bird four. The two western cases (Carina with Puppis and Vela, Ophiuchus with Serpens) stay hard-coded, and moving the selection between the constellations of a shared image no longer dims it for a moment.
3. **Wide illustrations stay on their stars.** An illustration was always drawn on a 4×4 grid, which put an 82° wide image up to 1.4° away from its stars. The grid now follows the size of the image on the sky, one cell per 6°, between 4×4 and 16×16.

## 2026-12-07 — v1.4.1

1. **Mosaic panes can be drawn unaligned.** `showMosaicLayout` takes a new boolean `aligned` (default `true`, the previous behaviour). With `aligned: false` the pane centres stay on the rigid grid but every pane frame is drawn at the same sky position angle (`gridPa`), so on screen each frame turns by the meridian convergence at its own centre. This is what a camera without a rotator actually captures; near the pole the panes visibly fan out. Hit areas, labels and the selection corners follow each pane's own angle.
2. **Covered rectangle.** With `aligned: false` and the new boolean `crop: true`, the page shades the largest rectangle along the grid axes that the enabled panes cover completely, and labels its size in degrees. It is display only, is recomputed when the layout changes, and is hidden while the grid is being dragged. `crop` is ignored when the panes are aligned.
3. **Pane frames no longer lose an edge.** Frames were CSS dashed borders on rotated, composited elements with fractional sizes; WebKit sometimes skipped a whole side, and which side changed as the sky drifted. They are now stroked with SVG.

## 2026-11-26 — v1.4.0

1. **Editable mosaic pinned to the sky.** New action `showMosaicLayout` draws a mosaic whose grid centre is a fixed sky position (`center: {ra, dec}`) instead of the screen centre, so panning the map no longer drags the grid along. Each tile is listed by the host (`tiles: [{ key, col, row, dx, dy, enabled, label, state }]`) and can be skipped (drawn with a red ⊘ and a red dashed frame, colours set by `colors`), nudged by a fraction of a step, or added outside the regular grid. The page only draws and reports gestures: a tap on a tile posts `mosaicTileTap`, a drag on the grid moves the anchor and posts `mosaicMove` (`phase: 'move'` throttled to 10 Hz, then `'end'`), a long press with `tileEdit` posts `mosaicTileLongPress` and the following drag moves only that tile (`mosaicTileMove`), and a click on empty sky while a tile is selected posts `mosaicBackgroundTap` and is not used to select an object. With `ring: true` the framing ring is drawn around the anchor and posts `mosaicRotate`. Tiles shorter than 44 px leave gestures to the map and post `mosaicHittable`. `hideMosaicLayout` hides it, `centerMosaicLayout` points the view at the anchor (optionally locked), and `getMosaicCenters` returns only the enabled tiles, with their `key`, ordered by label. `getState` reports `showMosaicLayout`. `showMosaic` is unchanged and the two are mutually exclusive.

## 2026-11-16 — v1.3.1

1. **Sky coverage outline.** New action `toggleSkyCoverage` draws the outer outline of an alt-az region on the sky map, projected with the current stereographic view and redrawn every frame, so hosts can show the coverage of a wide multi-station shoot (Milky Way arch, fisheye) instead of a screen rectangle. Pass `{ azSpan, altMin, altMax, az?, label? }` in degrees (azimuth from north through east), or `false` to hide it. Without `az` the outline follows the azimuth of the view centre while its altitude range stays fixed; with `az` it stays at that azimuth. `azSpan ≥ 360` draws a band between the two altitudes and `altMax ≥ 90` closes the top at the zenith. It is independent of `toggleCenterFov`. `PROTOCOL` is unchanged; hosts that call it need a base version that has it.
2. **Custom horizon is easier to see.** The custom horizon fill alpha goes from 0.05 to 0.15 and the ridge line from 0.10 to 0.30; the silhouette was barely visible against the night sky.

## 2026-10-15 — v1.3.0

1. **Framing ring can label the angle itself.** `toggleCenterFov` takes a new boolean `absoluteLabel`. When it is true the ring tag shows the target position angle (0°–359°, rounded, then wrapped) instead of the signed difference from the current angle, no difference arc is drawn and the tag never turns green. The hint arrows follow the label: dragging clockwise lowers the position angle, so the clockwise side reads `−` and the counter-clockwise side `+` (the difference label keeps `+` clockwise). Hosts that leave the field out get the previous behaviour. The App uses it to frame a sequence target at an absolute angle without a rotator.
2. **Mosaic grid turns rigidly.** With a mosaic angle other than 0, tile positions used to rotate only with the local north while each tile frame rotated by north minus the angle, so tiles overlapped one another on screen. Tile positions and frames now both rotate by the centre north's screen angle minus the grid position angle (`mosaicScreenLayout`).
3. **Mosaic tile centres use the tangent-plane inverse.** The reported tile centres are the gnomonic inverse of a rigid grid laid on the plane tangent at the grid centre (`mosaicSkyOffset`, `tangentPlaneToRaDec` in `mosaic-math.js`), with a tile step of `2·tan(fov/2)·(1 − overlap)`. The old flat approximation (declination plus the north offset, right ascension plus the east offset over cos δ of the centre) made tiles in one row alternately wide and narrow at high declination and left gaps. The reported tile `pa` is still the on-screen drawing angle; hosts that write a per-tile sky angle should derive it from the grid angle plus the meridian convergence at each tile centre.

## 2026-10-10 — v1.1.7

1. **AR sky opacity can go down to 5%.** `SkyAR.setSkyOpacity` now clamps to `[0.05, 0.8]` instead of `[0.2, 0.8]`. On a phone, a 20% veil of the black sky canvas still hid the real sky in the camera feed; 5% leaves little more than the stars and lines. The upper bound and the fallback for non-numeric input (0.8) are unchanged.

## 2026-10-10 — v1.1.6

1. **Outbound message `panSettled`** — sent once when a single-finger pan has come to rest: right at release if no inertia starts, otherwise when the inertia glide ends (or is cut short by a lock or an animation). A `getState` is pushed just before it, so its `frameCenter` and `locked` are the resting values. Taps and pinches do not send it, and a new pan or pinch cancels a pending one. The engine counts these in the new `movements.pan_settled` property. Hosts that need to act on where the view stopped (e.g. "is the target still in the framing box") no longer have to guess the inertia duration and wait for the 1 Hz heartbeat.

## 2026-10-09 — v1.1.5

1. **`getState` reports `frameCenter`** — the centre of the framing box, in the same shape as `currentLocation`. It equals the selected object only while the view is locked on it; after a pan it is the screen centre. `currentLocation` keeps its meaning (the selected object whenever there is one), so existing hosts are unaffected.

## 2026-10-09 — v1.1.4

1. **New bridge action `toggleDsos(visible)`** — a master switch for the deep-sky layer, extended catalogs included (comets live in their own module and are unaffected). It does not change the single-select catalog, and `setDsoCatalog` with a concrete catalog turns it back on, so "show no catalog at all" is `setDsoCatalog(null)` plus `toggleDsos(false)` in either order. Previously a host had to write `core.dsos.visible` directly and resend it after every `setDsoCatalog`, which reset it. `getState` reports the switch as `toggleDsos`.
2. **`getState` reports `locked`** — whether the view is locked on the current selection. The engine drops the lock on a manual pan; a change of `lock` or `selection` now pushes `getState` at once instead of waiting for the next 1 Hz heartbeat, so a host can reflect it immediately.

## 2026-09-29 — v1.1.3

1. **Coordinate targets name their right ascension in 0h–24h.** Pointing at bare coordinates (`gotoAndLock` with `model: 'custom'`) selects a `coordinates` object whose designation read `RA/DE -07h18m09.2s / …` for the half of the sky past 12h, because `vec3_to_sphe` returns the angle in (−π, π]. The designation now wraps it (`16h41m50.8s`), as the `ra` / `ra_j2000` fields of the selection payload already did.

## 2026-09-15 — v1.1.1

1. **Framing rectangles drawn 2px instead of 1px.** The off-centre (orange) and centred (blue) field-of-view frames in `framing-overlay.vue` now match the border width the mosaic outline already used, so the frame stays legible against a bright sky. The dashed mosaic tile grid is unchanged.

## 2026-09-14 — v1.1.0

1. **Deep-sky annotation shapes dimmed to 50%.** The unselected hint alpha in `dso_hint_color` went from 0.7 to 0.5, so circles, ellipses and boxes recede into the sky. Names are unaffected: `dso_render_label` overrides the alpha to 0.95 for unselected labels, and a selected object keeps a fully opaque marker.
2. **New bridge action `toggleStarLabels(visible)`.** Hides the star name labels (Bayer / Flamsteed / proper names) without hiding the stars themselves, for a clean naked-sky view; constellation and deep-sky names are unaffected. The selected star keeps its label so the selection stays identifiable. The engine property it drives (`stars.hints_visible`) already existed; `getState` now reports it under the same key.
3. **New bridge action `setSkyCulture(key)`** switches the sky culture at runtime (constellation lines, artwork and cultural names) without reloading the page, alongside the existing `?sc=` URL seed. `getState` reports the active key as `skyCulture`. Keys are restricted to `[A-Za-z0-9_-]` because they are interpolated into a URL.
4. **New sky culture `western-new`**: the same constellation lines and common names as `western`, with a new set of 85 illustrations. Its `index.json` carries `"id": "western-new"` to match the data-source key, as the engine requires; the constellation ids stay `CON western …`, which is safe because switching cultures clears every constellation object before rebuilding.
5. Corrected the `western` sky culture credit: its illustrations are by 氕氘氚Star, not the upstream author named in the inherited description.

## 2026-09-11 — v1.0.1

1. **Restored the offline cross-language object search** lost in the repository split. The index is built from the eleven shipped `sky-i18n` catalogs plus the English source keys and the western `common_names`, so a name typed in any language resolves regardless of the display language, and catalog designations (`M31`, `NGC 224`, `HIP 91262`) resolve through a normalizing lookup. The pure index and ranking logic lives in `apps/skymap-web/src/assets/sky-search.js` with unit tests; `skysource-search.vue` and the dead `querySkySources` stub were removed.

## 2026-09-11 — Repository split

1. This repository was created fresh (no history) from the team's internal fork tree. Upstream merge base: `be43d6436` (2026-05-09); upstream is not merged after that point.
2. Retired the standard-GUI tree `apps/web-frontend`; the web layer is now `apps/skymap-web` and the tooling targets only that tree.
3. Protocol handshake: `window.SkymapBase`, the `base` field on `initProgress` messages, `skymap-base.json` inside `dist.zip`, and `version` in `dist.zip.json`.
4. Releases: `tools/release.sh vX.Y.Z` tags the commit and publishes the three `dist.zip` files on the orphan `dist` branch (git-lfs); on the GitHub mirror a `v*` tag also produces a GitHub Release via Actions. `tools/sync-github.sh` mirrors `main` to GitHub on demand.

## 2026-07-08 – 2026-07-15 — Optimization sprint

### Offline operation and build
1. **Fully offline app**: disabled the NoctuaSky online API, removed the satellites module, refreshed comet data to the latest MPC orbital elements, fixed the offline geolocation crash; the console is now error-free.
2. **Modernized build chain**: the C engine moved to emscripten 6.0.2 (native arm64, no Docker); the frontend moved from vue-cli/webpack 4 to Vite 7 + Node 24 (`./build-engine.sh` rebuilds the WASM in one step).

### Offline DSS deep-sky survey
3. **Built-in offline DSS color survey** (HiPS orders 2–4, re-encoded at Q90, about 68 MB): gated by FOV and blended smoothly with the Milky Way layer; prefetching removes the black flash on level switches; an order-2 fallback layer eliminates black tiles while loading.
4. **Multi-pass cleanup of plate defects**: satellite/aircraft streaks (about 140 tiles, profile subtraction plus a streak-vs-object discriminator), bright-star diffraction spikes and ring halos, watermarks, and pupil ghosts fixed tile by tile.
5. **All-sky blue-cast cleanup** (`castclean` C module): unified detection and re-synthesis of orange (missing-blue-plate dead channel) and blue (channel imbalance) casts across 377 regions.
6. **Generic "manual annotation + strip-ramp fill" repair pipeline**: scan-and-rank → web annotation → batch fix → pyramid rebuild, all tooling in `tools/`; used to clear 46 tiles with staircase plate seams and 51 tiles with orange plate patches (real texture grain transplanted, background ramped per position on both sides).
7. **"Starless + seam-cleaned" survey enabled by default**: stars are redrawn live by the engine from the catalog, so image quality and labels no longer interfere.

### Performance and phone heat
8. **Thermal optimization, round one**: rendering pauses when the page is hidden; adaptive 60/10 fps; MSAA off on high-DPR screens; internal render resolution capped at 2×DPR (2.25× fewer shaded pixels on DPR-3 phones).
9. **Thermal optimization, round two**: fixed the throttling defect where selecting an object pinned 60 fps forever (locked tracking jittered every frame and fooled the motion check); replaced with an accumulated-pixel-motion model and three tiers — 60 fps for interaction/visible motion, 10 fps for engine animations, and one frame per 3 s minimum for a static sky; host-app API calls wake the render loop immediately; deselecting also releases the tracking lock.
10. **Atmosphere model cache and night-time skip**: the Preetham/sky-brightness model is cached by Sun and Moon position (recomputed only every few tens of seconds at real-time speed); at night, when the whole full-screen atmosphere pass stays under half a color step, it is skipped entirely, with exposure-adaptation bookkeeping unaffected.

### Rendering and engine
11. **Independent star-field exposure** (`star_exposure_scale`) and star-size contrast compression: bright stars no longer glare on high-brightness screens, and the magnitude hierarchy looks more natural.
12. **Sun rendered as a camera-facing billboard**: keeps prominence detail and looks the same on any date.
13. **New custom-horizon module** (`custom_horizon`): renders an occlusion profile supplied by the host app (translucent fill plus a ridge line) without projection artifacts at any FOV.
14. **Smoother horizon fog band**: attenuation is now computed per pixel with dithering, removing the gradient banding visible when zoomed in.

### Deep-sky objects and catalogs
15. **DSO data source replaced wholesale** by the app's real catalog (objects_catalogs): dark nebulae (LDN/Barnard) rendered with a size-plus-opacity scheme (previously invisible), label ellipses regained their position angle and orientation, duplicate proper-name labels de-duplicated.
16. **Single-select professional catalog overlays** (LDN/LBN/SH2/PK/ACO/B): all off by default, one shown when selected; per-catalog brightness compensation, dark nebulae fade in by angular size, reusing the regular DSO FOV fade rules.

### Languages and sky cultures
17. **Constellation names actually translate**: the engine gained a `sys_set_lang` hook (the frontend had never passed the language to the engine, so constellation names were always Latin) plus the missing skycultures translation domain; switchable at runtime.
18. **Chinese star names completed for all 2,658 stars** (following the Chinese asterism system, with Bayer/Flamsteed designations as the fallback for other languages, in Simplified and Traditional) plus a rebuilt CJK subset font and cleanup of trailing markers and Latin contamination in names.
19. **Constellation selection focus**: on selection the lines, name and mythological artwork fade in while everything else fades out; constellations sharing artwork (Vela/Puppis/Serpens) no longer disappear when selected; five artworks fixed for a gray glowing background.

### User interface
20. **Settings and toolbar polish**: star visibility toggle, equator line and J2000 equatorial grid added to settings; reference lines recolored (meridian blue / ecliptic green / equator orange), 1.5× thicker and opaque; catalog dropdown given an opaque background; the language picker trimmed to native names and right-aligned.
