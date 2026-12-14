# Registry-wide sections and measured performance — 1.41.0

## Coverage and UI design

- **206/206 registry types audited**; the exact per-node registry definition is
  locked against the 1.40.0 baseline with a SHA-256 contract fixture.
- **131 explicit parameter layouts**, with every field (including hidden data)
  assigned exactly once. The Image media body and Audio EQ editor also use the
  shared section component: **133 types with sections** in the browser sweep,
  **413 section instances** (including contextually hidden sections).
- **73 UI-flat types** intentionally retain at most three simple controls, or
  have no registry controls. Image also keeps its single Max resolution field
  flat. Complex one-field editors (Layers, Effect stack, painted masks/brushes)
  are grouped despite their short descriptor lists.
- Full per-node table: [node-sections-audit.md](node-sections-audit.md).

`NODE_CONTROL_LAYOUT` is an explicit UI-only manifest, not a keyword heuristic
or a modification of NODE_TYPES. `nodeControlParams` returns the **original
parameter descriptor objects**, ordered within each logical section according
to registry order. Names, ranges, steps, defaults, options, saved fields,
connections, renderers and serialization remain unchanged. The small plan cache
is keyed weakly by registry definition (bounded by the 206 definitions).

`buildSection(body, descriptor, node)` is the single shared component. Authored
SEC sections, ASCII, HalfMode (including per-ink panels and the interactive ink
palette), Spraydelic (formerly tabs/details) and Distressor use it. Existing
special controls/listeners, palette import, masks, presets and action buttons
remain available. Supplementary Media, Playback, Audio File and EQ controls
also live in shared sections. Playback hides when the source is not animated.

All section headers start closed on node creation/project load, regardless of
old global localStorage section preferences. Expansion is remembered in a
WeakMap **per node object** during the session, including DOM rebuilds for that
same node. Restoring a project/undo recreates nodes closed. No UI state is added
to params/project JSON or undo. The independent timeline animation/keyframe
editor and its existing saved `animOpen` behavior are unchanged.

Headers are native keyboard-operable buttons with aria-expanded/aria-controls,
focus indication and wrapped English labels. Coarse-pointer targets are at
least 44 px. The old generic `fold` class conflicted with mobile node-button
styles and their enlarged hit areas; section state now uses `is-folded`.
Nested sections fold independently. Header clicks only update classes/ARIA
and schedule **one link-layout refresh per animation frame**, not an effect
render or a project commit. All control builders remain eager so existing
n.ui callbacks and dynamic visibility hooks keep working.

Gallery was deliberately removed before this change (enforced by existing
picker tests). Wheel/category list/search remain intact; Gallery is not
silently reintroduced or represented as tested.

## Measured bottlenecks and safe fixes

Baseline commit: `a6f02f20b849fa0dc498387d4f7bda3904a59d0a` (1.40.0).
Raw compact metrics: [node-sections-performance.json](node-sections-performance.json).

### Graph propagation

Before, `markDirty` scanned **all links for every visited descendant**. It now
builds one local outgoing adjacency and visits descendants once, reducing
O(visited nodes × edges) to O(edges + visited nodes). This is deliberately
rebuilt per call: paste/import/undo/removal cannot leave a stale graph cache.
Glass UI refresh also visits only dirty IDs, not every graph node.

Node 22 microbenchmark, chain graph, 5 warmups, median of 15 calls; excludes
rendering/GPU/DOM work:

| Nodes | Before | After |
|---:|---:|---:|
| 100 | 0.030 ms | 0.048 ms |
| 1,000 | 1.088 ms | 0.385 ms |
| 5,000 | 34.408 ms | 1.365 ms |

The map adds a tiny overhead for small graphs; this is not claimed to accelerate
every graph shape or an isolated effect. There is no persistent adjacency cache.
Dirty/cycle/dedup behavior, live link changes, and the perspective UI callback
are covered by direct tests of the real function.

### Observer lifecycle

Removed/restored nodes previously remained observed by the shared
ResizeObserver. `releaseNode` now unobserves each removed/replaced element,
covering deletion and project restore/undo. Instrumented Chromium run:

| Sequence | Before observed node elements | After |
|---|---:|---:|
| All-node sweep + rendering fixtures + clear | 222 | 0 |
| Same sequence + 500 more creations/removals | 731 | 0 |

These are **observer target counts**, not measured heap bytes or proof that
all possible editor resources are leak-free. Existing texture release paths
remain unchanged. WeakMap section state cannot retain deleted nodes.

### Browser measurements (not physical-device benchmarks)

Headless Chromium 158, software ANGLE/SwiftShader, 1280×900. Three fresh pages
per side, identical harness; cold shader/driver cost makes individual timings
noisy. Medians of the three runs:

| Metric | Before | After | Interpretation |
|---|---:|---:|---|
| Navigation until load/test API ready | 576 ms | 506 ms | No startup speedup attributed; cold first runs were 3446/3191 ms |
| Build all 206 node UIs, summed handler time | 164.8 ms | 167.5 ms | Extra section/header DOM is a real UI construction cost |
| Open/search/close adder | 3.5 ms | 3.2 ms | Similar; not an adder rewrite |
| Pair of section clicks, median handler time | 0.1 ms | below 0.1 ms resolution | After worst observed pair: 0.6 ms |
| Request preview + wait two animation frames | 408.7 ms | 268 ms | Includes GPU/RAF scheduling; too noisy to claim causal gain |

Per-node cold render and 100 cached evaluations are included in the JSON for
11 node families. The cache remains effective (100 unchanged eval calls take
roughly 0–0.1 ms). **No rendering kernel, shader, quality, resolution policy,
texture format, preview/export algorithm or worker architecture was changed.**

Instrumented first-page GPU call counts are identical: 228 shader compile
calls, 114 program links, 15 texture uploads, 25 draws and 17 readbacks. JS
submission timers are not GPU execution timings. Synchronous readPixels still
dominates this software-GPU workload (about 1.75 s before / 1.36 s after,
spread across the whole suite). That variation is not attributed to this patch.
An asynchronous/worker rewrite would require renderer/export redesign and
broader visual/device validation; it was not attempted under the no-output-
change constraint. No quality/performance toggles were added.

## Tests and limits

Completed locally:

- 74 repository `.test.mjs` files pass; script syntax and `git diff --check` pass.
- New registry-wide contract/coverage test; original parameter objects and
  per-group ordering, no missing/duplicate fields, no competing details/summary
  accordions, session isolation/rebuild/default-state and ARIA interactions.
- Dirty traversal matches the old algorithm on chains, cycles, diamonds,
  duplicates/disconnected nodes; link edits between calls remain correct.
- Real Chromium created/removed every registry type without page errors;
  every created group initially closed. All 206 constructed node-param
  signatures match baseline (only time-based layer IDs normalized).
- All **11 render fixture pixel hashes match baseline in all 3 runs**:
  Brightness, Transform, Minimal Dots, SpiderVerse, HalfMode, Collage,
  Blob Tracker, Paper Texture, ASCII, Distressor, Spraydelic. Fixtures are
  96×96 gradient input, not an exhaustive visual test of all parameters.
- Actual save/load, old 1.40.0 project fixture, real enum change, undo/redo,
  and no project/history change from section toggles pass in the browser.
- Touch-emulated mobile tap passes on an actual header (44 px); the test
  positions the real node in the viewport to isolate its hit testing.
- The alternate `EE_DOCK_H=false` vertical path also passes the browser sweep.
- 500-node churn passes; this is not an hours-long stress test.

Not exhaustively validated: all rendering combinations of all 206 nodes,
large-image export file downloads/encoding, visual preview-vs-export comparison
at all resolutions, physical Android/WebView/GPU performance, touch sheet
navigation, graph dragging/zooming/scrolling benchmarks, long-task traces or
heap byte attribution. Old and new **full-resolution** evaluation hashes match
for the sampled renderers, not a claim that every possible output was tested.

CI also runs contract, dirty-graph and existing compatibility/GLSL tests. Android
APK build and Pages publication status should be reported separately from these
local browser results; publication is not implied by editing this document.

## Reproducing measurements

```
PROFILE_REF=a6f02f2 node scripts/profile-dirty-graph.mjs
node scripts/profile-dirty-graph.mjs
```

For the optional browser harness, serve the repository on port 8932 and install
`playwright-core@1.66.0` and `@sparticuz/chromium@158.0.1` outside the checkout.
Set EDITOR_PLAYWRIGHT to playwright-core's absolute directory and
EDITOR_CHROMIUM to chromium/build/index.js. EDITOR_URL selects the server.
On minimal Linux images, brotli-decompress Chromium's bundled
bin/al2023.tar.br, untar it, and include its lib directory in LD_LIBRARY_PATH.

```
EDITOR_PROFILE_REF=a6f02f2 node scripts/profile-editor.cjs > /tmp/before.json
EDITOR_PROJECT_FIXTURE=tests/fixtures/grouping-project-1.40.0.json \
  node scripts/profile-editor.cjs > /tmp/after.json
EDITOR_ANDROID_PAYLOAD=1 node scripts/profile-editor.cjs > /tmp/vertical.json
```

The harness injects test hooks into the HTTP response in memory. No test API is
added to the production HTML. External network requests are blocked by the
harness. Browser binaries, traces and intermediate canvases stay outside Git.
