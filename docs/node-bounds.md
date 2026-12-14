# Expanded node bounds correction — 1.41.1

## Cause and correction

The new section body used `display:grid` with an implicit `auto` track. Long
nowrap status text (notably the Mask brush's coverage/effect hint) supplied a
large minimum-content width, widening the entire track. Buttons and selects
then extended outside the original node. This was a layout regression, not an
image-processing problem.

Restore the previous `.nbody`-style **vertical flex layout** inside each shared
section, with `min-width:0` / `max-width:100%` on section wrappers and their
direct control children. Existing control fonts, colors, buttons, slider
styles, text ellipsis, node widths, and nested internal layouts are unchanged.
No overflow-hiding blanket is applied to the node: sockets, handles, editors
and popovers are not clipped. Collapsible headers/session state remain intact.
No parameter, renderer, undo, saved project or connection change.

## Complete browser sweep

`scripts/check-node-bounds.cjs` constructs every registry node with real browser
layout, expands **every shared section** (including nested ones), supplies a
long Mask brush hint matching the reported case and long block filename labels,
and checks section/control bounding rectangles against the original node.
Canvas and SVG editors, buttons, fields and custom panels are included.
Intentional sockets, resize handles and animation UI internals are excluded.

Three layouts: desktop default node widths, touch-emulated mobile graph, and
a 350px mobile `in-sheet` node. Camera transforms alone are neutralized. Contextually
hidden controls are not measured. No physical Android hardware was tested.

Baseline: `ed01682ff212d7d76ab965cf8612d332cda25fc3` (1.41.0).

| Sweep | Before: overflowing control rectangles | After |
|---|---:|---:|
| Desktop — 206 types | 66 across 7 types | 0 |
| Mobile graph — 206 types | 66 across 7 types | 0 |
| Mobile sheet — 206 types | 21 across 4 types | 0 |

Desktop affected types: Text, Layers, Audio, Color brush (`paintColor`), Mask
brush (`maskBlend`), Clone stamp (`cloneStamp`), Effect stack. Mobile-sheet affected
ones: Color brush, Mask brush, Clone stamp and Effect stack. Repeated rectangles
in the same node are counted separately; these are not counts of node types.
No page errors in any before/after sweep.

All 74 repository Node test files pass. The existing browser profile also
confirms unchanged signatures for all 206 constructed node parameter sets and
identical pixel hashes for 11 renderers across three before/after runs. Old
project loading, save/load, control changes, undo/redo and header tap checks pass.

A CI browser job now repeats the expanded bounds test, rather than checking
only initially collapsed sections. Shared-section unit tests also require the
flex layout and shrinkable wrappers. Existing parameter contract and renderer
regression tests remain in the full suite.

Run with the same external Chromium/Playwright paths documented in
`docs/node-sections.md`, serving the repo on port 8932:

```
EDITOR_PROFILE_REF=ed01682 node scripts/check-node-bounds.cjs > /tmp/before.json
node scripts/check-node-bounds.cjs > /tmp/after.json
```

Limitations: default-visible modes plus the specified long text fixtures;
not exhaustive combinations of every optional control, all custom node widths,
third-party fonts, native Android device testing or every screen scale.
