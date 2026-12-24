# Grid positioning reference — analysis before implementation

## Source and extraction

User-supplied Google Drive file `1AcecrLQaM2ld1tcnj-gXUBwSNOeechnK` downloaded successfully with the authorized Drive connector. Stored MP4: 1,039,093 bytes, 18.13 seconds, 720×1280, H.264 at 30 fps, AAC audio. FFmpeg (imageio-ffmpeg binary) extracted 72 frames at 4 fps across the entire clip. Overview and all 72 sampled frames inspected, with enlarged panel crops at 4/5/7/9/10/11/12/13/14 seconds. Download and frames are not deliverable assets and must not be committed.

## Confirmed mechanism

The footage shows an Illustrator plugin named **GRIDLASER**. It creates composition guides on a portrait artboard, not a node-graph alignment system. Cyan guide geometry overlays a blue artboard. A selected grid preset is applied on click and updates live as numeric controls change. Modular grids have rows/columns, an outer margin, and paired guide boundaries separated by gutters. Columns are vertical subdivisions; the modular option adds horizontal subdivisions. Preset demonstrations include circles, radial spokes, rectangle armatures, nested frames, bento subdivisions, hierarchical subdivisions, dense triangular/isometric marks, hexagons and diagonals.

No footage demonstrates dragging artwork onto guides, snapping thresholds/anchors, fill/distribute, element X/Y controls, or grid-based automatic object movement. Such functionality would be an **added interaction**, not an observed reconstruction. The final poster is introduced by a cut; the video does not show how its elements moved into place.

## Progression

- 0–3.75 s: rapid montage of Columns, Modular, concentric circles, radial spokes, crossing rectangle armature, nested frames, spiral-like construction and diagonal guides.
- 4–5.5 s: plugin panel visible; Columns then Modular then Concentric selected.
- 5.75–6.75 s: blank blue artboard; choose a grid and click.
- Around 7 s: Modular appears on the artboard with margins and gutters.
- 8.75–10.75 s: quick preset examples: Rectangle Armature, Golden Frames, Bento, Hierarchical, Isometric, Hexagonal, other orthogonal construction, then Modular.
- 11–14 s: Modular numeric controls edited; guide boundaries update immediately. Sampled readable counts include 8 columns / 9 rows, then 10 columns / 9 rows, then 10 columns / 8 rows. Margin reads 50 pt and gutter 23 pt in several frames. Intermediate changing numbers are not defaults or ranges.
- 14.25–end: finished PEAK poster with diagonal/armature guides. No placement gesture is shown.

## Readable reference UI (not implementation commitments)

Tabs/buttons: **GRIDS**, **ARTBOARDS**, **All grids**, **Custom**, **Copy**, **Paste**; an eye icon; **Save Custom Grid** disclosure; checkboxes **Create as strokes**, **Add second grid** (not available in every sampled panel state).

Visible named preset buttons: **Columns**, **Modular**, **Concentric**, **Radial**, **Rectangle Armature**, **Golden Frames**, **Bento**, **Hierarchical**, **Rule of Fifths**, **Ratio Frame**, **Villard's Diagram**, **Dot Grid**, **Isometric**, **Triangular**, **Hexagonal**, **Diagonal**. The clip claims **28 grids**, but does not reveal every preset name or its full construction/settings.

Readable numeric/spinner controls:

| Context | Label | Readable example value(s) | Notes |
|---|---|---|---|
| Columns | Columns | 6 | Initial visible state, not proven factory default |
| Columns | Gutter (pt) | 25 | No range shown |
| Columns | Margin (pt) | 0 | Chain/link icon beside margin |
| Modular | Columns | 8, 10 | Changed during demo |
| Modular | Rows | 6, 8, 9 | Several visible states |
| Modular | Margin (pt) | 50 | No visible allowable range |
| Modular | Gutter (pt) | 23 | No visible allowable range |
| Modular | Grid style | Lines | Select control; menu/options not opened |
| Golden Frames | Frames | 6 | Ratio/construction not established numerically |
| Golden Frames | Margin (pt) | 0 | No range shown |
| Isometric | Spacing (pt) | 24 | No range shown |
| Isometric | Margin (pt) | 0 | No range shown |

Artboard readout appears approximately **381.0 × 476.3 mm**; tiny unit/readout text is not reliable enough to use as an exact document-size requirement. Illustrator's upper toolbar includes unrelated Stroke / 3 pt Round / Opacity 100% / Style / Document Setup / Preferences controls; these are not Gridlaser parameters.

## Uncertainty and scope decision required

The video supports an artboard/canvas guide system, not graph-node snapping. No snap toggle, snap radius, anchor preference, element X/Y, free/constrained movement toggle or distribution command is visible. Their names/defaults/behavior must be explicitly described as added if implemented. Fields' minimum/maximum ranges and most preset settings are not visible. A precise reproduction of all 28 presets is unsupported by the footage.

## Approved scope and implementation

The user approved **composition guides plus optional snapping**, not a graph grid. Implemented in `index.html`:

- **Grid** button at the Preview's top left (also accessible in mobile Preview). Both guides and snapping default off. Opening the settings alone does not alter artwork.
- One guide overlay at a time, drawn on a separate pointer-transparent 2D canvas. It follows Preview zoom/pan, clips to document/margin bounds and is hidden in output-only full-screen view. It is not part of effect evaluation or exported pixels.
- Columns and Modular use column/row boundary guides, margins and gutters. Sixteen named families correspond to the readable names above. **Other preset constructions are approximations**, not a claim of exact GRIDLASER formulas. Rectangle Armature/Villard share a construction; Ratio Frame uses the document aspect; Golden Frames uses nested golden-ratio scales. The unknown twelve presets are not invented.
- Only applicable numeric controls appear for each family. Settings redraw live on a committed field change. Units use the added convention **1 pt = 4/3 document pixels**, not the video's Illustrator document scale.
- Added optional snapping moves the existing Preview transform anchor onto guide geometry. Generic node transforms (including Image, Text and Transform) use the frame center; Layers uses the layer's position anchor, which can differ from its alpha-bounds center. Horizontal/vertical axes snap independently; diagonal segments/dots use nearest-point distance. This does **not** snap text baselines, object edges, rotation, resizing, inspector numeric edits, or graph nodes, and does not rearrange existing objects on enable/type change. The existing layer smart guides remain in use when composition snapping is off.
- Root `compositionGrid` is included in normal project serialization/history/autosave and each artboard snapshot. Restore normalizes input; old projects without the field open with guides/snapping disabled. Artboard migration retains it. Existing node/layer transform persistence is reused.
- No changes to node-registry parameters, existing compact control sections, or effect rendering. No version bump or deployment in this task.

### Chosen defaults and limits (not established by the footage)

| Setting | Default | Allowed UI range |
|---|---:|---:|
| Grid family | Modular | 16 readable families |
| Columns / radial spokes | 8 | 1–64, integer |
| Rows | 6 | 1–64, integer |
| Margin | 50 pt | 0–2000 pt |
| Gutter | 23 pt | 0–1000 pt |
| Spacing | 24 pt | 4–1000 pt |
| Frames / rings | 6 | 1–32, integer |
| Snap distance (added) | 8 screen px | 1–32 screen px |
| Opacity (added) | 45% | 5–100% |

Margin is additionally limited to 45% of the shorter document side and gutter to 90% of its cell allocation so guides remain usable on small documents. Dense spacing adapts beyond the guide budget; lines/dots are capped at 4096 each. These safety limits are additions, not inferred reference behavior.

The video's All grids/Custom filtering, Copy/Paste, multi-grid/stroke creation, custom-preset saving and Illustrator ARTBOARDS UI are **not reproduced**. The editor retains its own artboard/project system. Its Show grid checkbox supplies visibility; its output/export path never receives guide geometry.

## Validation

- `node tests/composition-grid.test.mjs`: all 16 families deterministic, finite, bounded and clipped; normalization including null/unknown type, controls affecting geometry, optional snapping, exact Modular intersections, non-snapping outside tolerance, screen-space tolerance at zoom 0.1/0.5/1/4/20; serialization/restore hooks.
- All **75** `tests/*.test.mjs` files passed locally; new geometry test registered in CI. Full inline JavaScript parses successfully.
- `scripts/check-composition-grid.cjs`: real headless Chromium/SwiftShader, desktop 1280×900 and 390×844 mobile with touch emulation. Fill, Image (built-in generated test image), Text, Transform and Layers each checked at zoom 0.5/1/3 with nonzero pan: snapped anchor error <0.05 CSS px. The multi-type matrix calls the existing drag handlers with pointer capture stubbed; separate real mouse and CDP touch drags exercise pointer capture/events on Fill.
- Browser checks also cover panel mouse/touch operation without forced clicks, viewport containment, relevant fields, legacy defaults, save/load settings and transforms, undo/redo settings and dragged position, output-only hiding, and unchanged rendered image hash with guides enabled/disabled. Zero page exceptions in both layouts.
- **Not verified:** physical Android/WebView or hardware GPU, external image-file ingestion in this new test, actual exported file encoding, every preset's visual parity (explicitly approximate), custom workflow-template persistence, or all combinations of animated/rotated/alpha-cropped layers. Normal project serialization is exercised in memory; this check does not simulate a full browser restart or backup-file download/reimport.

Reference analysis was completed before implementation; the source MP4 was moved outside the repository and is not part of this patch.
