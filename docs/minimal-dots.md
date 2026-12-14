# Minimal Dots — 1.40.0

## Reference and scope

The supplied “MINIMAL DOTS Photoshop Action” image shows circular marks on
regular grids, dark and cream/light inks, flat colored paper, grain, and a
coarse/fine detail tradeoff. This is an independently implemented image effect,
not the Photoshop action. All numeric defaults and control names below are
implementation choices, not settings extracted from the image.

## Controls (all four sections initially collapsed)

- **Grid / Dots:** Dot Size 14 (2–100, spacing per 1000 units of short edge;
  larger = coarser); Size Min 0%, Size Max 92% of cell diameter;
  Invert off; Gamma 1 (0.2–3); Contrast 130% (0–300).
  Shape is always a perfect circle; no shape selector or off-grid jitter.
  Reversed size bounds are sorted. A max of 100% touches but never overlaps.
- **Color:** Background `#D96570`, Dot Color 1 `#202723`, Dot Color 2 `#F4E6CB`;
  Color Mode Single Tone / Two Tone (default Two Tone); Enable Dot Color 2 on;
  Highlight Threshold 55% (10–90). Palette is manual, with no auto-extraction.
- **Texture:** Grain Amount 12% (0–100), deterministic monochrome soft-light
  paper across the entire poster. Zero skips grain. Tile is generated once.
- **Output:** Opacity 100%; Normal / Multiply / Screen / Overlay blend;
  Show Source off (when enabled, overlays source at 35% for alignment).
  Opacity/blends intentionally introduce the source; use 100%, Normal, Show
  Source off for the pure limited-palette poster.

## Generation and performance

`mdGrid` computes resolution-relative cell counts (capped at 160k cells).
Canvas high-quality resampling reduces the connected image to one sample per
cell. `mdGeometry` computes alpha-aware luminance, gamma and contrast, then
optional inversion. In Single Tone darkness controls coverage. In Two Tone,
shadows grow primary dots toward black and highlights grow secondary dots
toward white; the threshold separates inks. A square root maps strength to
diameter so circle **area** tracks tone. Fully transparent cells remain empty.

Geometry uses one Float32Array, four floats/cell. Two Path2D batches render
true circular arcs at evenly spaced centers. No original image leaks through
the default output. Grain uses a cached 128² seeded tile in normalized paper
coordinates. Opacity zero bypasses processing. No per-dot canvas allocations,
random objects, full-resolution JS pixel loops, or remote calls. Uses existing
fx7Canvas working-resolution preview/full-resolution export, dirty propagation,
control commit/undo, and standard parameter/connection serialization.

Grid counts, normalized positions, size mapping and paper coordinates use the
same code at both resolutions. Resampling and antialiasing can yield minor
pixel-level differences (particularly tiny source details); this is not a
claim of byte-identical resized preview/export. Full-resolution output still
requires Canvas/GPU memory proportional to output dimensions.

## Integration caveat

Current repository deliberately removed Gallery (see `tests/add-menu.test.mjs`
assertions). Minimal Dots is registered in NODE_TYPES under Style, so the
existing Wheel/category list and keyword search discover it. Gallery was not
reintroduced, and unrelated picker behavior was not changed.

## Validation

`node tests/minimal-dots.test.mjs` tests real extracted core and node definition:
all sections collapsed, defaults/JSON parameter+connection round trip, RUN
wiring, actual category/search functions, tone direction/invert, two inks,
secondary toggle, size limits, gamma/contrast/threshold, alpha, coarse/fine
counts, normalized resolution invariance, extreme aspect ratio cap,
deterministic grain, and portrait/figure/high/low-contrast **synthetic** inputs.
These fixtures are not tests on real photographic portraits or people.

Optional native Canvas tests (also configured in CI):

```
npm install --prefix /tmp/md-canvas @napi-rs/canvas@1.2.1 --no-audit --no-fund
MD_CANVAS_MODULE=/tmp/md-canvas/node_modules/@napi-rs/canvas/index.js node tests/minimal-dots.test.mjs
```

These execute the real Canvas renderer, checking flat background/ink palette,
arc geometry, zero opacity, all blend choices, custom colors, source overlay,
grain, deterministic pixels and full renderer timing. Local measurements:
160k-cell geometry **5.5 ms**; complete default pipeline **43.3 ms at 1024²**,
**126.8 ms at 2048²** (native Skia, not browser/WebGL, excludes GPU readback).
27 checks with native Canvas enabled. The full repository Node test suite also
passes. CI installs Canvas outside the checkout; no dependency/build artifacts
or reference images are committed.

Not validated: real-browser controls/undo/project-file reload, real photographic
input comparisons, visual preview-vs-export comparison, or physical Android
performance. JSON round trip and UI source checks are not substitutes for
those end-to-end tests. Android uses the same index.html effect path, but no
Android device-performance guarantee is inferred from native Canvas timing.
