# Node parameter sections — complete audit (1.41.0)

All **206** registry types were inspected. The UI sweep created and removed every type.
**131** types have explicit registry-control layouts. Two additional custom bodies (Image media and Audio EQ) use shared sections, giving **133 nodes with sections**.
**73** nodes remain flat in the actual UI: they expose at most three simple fields or no fields. Image retains its one Max resolution field flat alongside grouped Media/Playback.
There are **413** shared sections in the default all-node UI sweep (including contextually hidden groups).

## Taxonomy and preservation

Groups are effect-specific: source/detection, geometry/transform, tone/lighting, palette/ink, texture, distortion, animation, compositing/output, seed/quality, and specialized effect modules.
No generic keyword classifier is used. `NODE_CONTROL_LAYOUT` explicitly lists every type and every parameter key.
Existing authored SEC titles and tooltips are preserved; World’s oversized preamble is split by effect. Hidden stored fields are audited but remain hidden.
Parameter descriptors and registry order are untouched; within each UI group the original registry order is retained.

## Complete per-node table

Names below come from the actual Chromium-created DOM. The exact per-key assignment is in `NODE_CONTROL_LAYOUT` in `index.html`.

| Registry type | Title | Sections / intentional flat reason |
|---|---|---|
| `image` | Image / GIF / Video | Media; Playback; Max resolution intentionally flat |
| `fill` | Fill | Fill and Gradient; Gradient Transform; Canvas |
| `artboard` | Artboard | Flat: 2 simple field(s) |
| `holo` | Holographic sticker | Foil; Watermark |
| `vetor` | Vector generator | Shape; Transform; Color and Outline |
| `blNoiseTex` | Noise Texture | Noise; Distortion; Coordinates; Resolution |
| `rampa` | Color Ramp | Ramp; Palette |
| `palette` | Palette | Palette; Export |
| `paletteFromGradient` | Palette From Gradient | Gradient; Palette and Export |
| `paletteFromImage` | Palette From Image | Extraction; Card and Export |
| `paletteRemap` | Palette Remap | Remapping; Mask and Output |
| `applyLut` | Apply LUT | LUT; Output |
| `fresnel` | Fresnel | Surface; View and Gloss |
| `mapeamento` | Mapping | Transform; Boundary |
| `tangente` | Tangent | Direction |
| `mix` | Mix | Blend; Blend If |
| `brightness` | Brightness / Contrast | Tone and Color |
| `colorGrading` | Color Grading | Color Grading |
| `monochrome` | Monochrome | Flat: 3 simple field(s) |
| `duotone` | Duotone | Flat: 3 simple field(s) |
| `threshold` | Threshold | Threshold; Colors |
| `invert` | Invert | Flat: 1 simple field(s) |
| `grain` | Grain | Grain |
| `sharpen` | Sharpness | Flat: 3 simple field(s) |
| `pastel` | Pastel | Flat: 3 simple field(s) |
| `vintagePrint` | Vintage Print | Print Tone |
| `xerox` | Xerox | Flat: 3 simple field(s) |
| `receipt` | Thermal receipt | Flat: 3 simple field(s) |
| `gameboyCamera` | Gameboy Camera | Flat: 3 simple field(s) |
| `thinPaperPrint` | Thin paper | Flat: 3 simple field(s) |
| `collage` | Collage | Instant / Timeline; Position; Appearance; Output |
| `gamma` | Gamma | Flat: 1 simple field(s) |
| `hsv` | Hue / Saturation / Value | Flat: 3 simple field(s) |
| `colorBalance` | Color balance | Flat: 3 simple field(s) |
| `rgbToBw` | RGB to B&W | Flat: no registry controls |
| `levels` | Levels | Flat: 3 simple field(s) |
| `sepia` | Sepia | Flat: 1 simple field(s) |
| `splitToning` | Split toning | Flat: 3 simple field(s) |
| `posterize` | Posterize | Flat: 1 simple field(s) |
| `bandMachine` | Machine | Machine; Tone; Bands and Pattern; Print Texture; Ink and Paper |
| `nodeMachine` | Machine | Machine; Detection; Circuit Geometry; Lighting; Color; Field and Seed; Background |
| `arrayMachine` | Machine | Machine; Glyphs; Placement; Tone; Color; Edges; Background; Shape Shifter |
| `pixelate` | Pixelate | Flat: 1 simple field(s) |
| `mapRange` | Map range | Mapping |
| `checkerGen` | Checker (generator) | Pattern; Colors; Canvas |
| `voronoiGen` | Voronoi generator | Pattern; Colors; Canvas |
| `waveGen` | Wave generator | Wave; Colors; Canvas |
| `bumpNormal` | Bump (normal) | Flat: 3 simple field(s) |
| `mathOp` | Math | Flat: 3 simple field(s) |
| `vectorMath` | Vector Math | Operation; Vector |
| `sunBeams` | Sun beams | Position; Beams |
| `aoProxy` | Ambient occlusion (proxy) | Flat: 3 simple field(s) |
| `twistBend` | Twist / bend | Distortion |
| `patternGen` | Pattern Generator | Source; Tiling Transform; Canvas |
| `lineweight` | LINEweight | Lines; Pressure and Variation; Ink; Silhouette and Segments |
| `minimalDots` | Minimal Dots | Grid / Dots; Color; Texture; Output |
| `spiderVerse` | SpiderVerse | Style; Halftone & Texture; Glitch & Chroma; Doodles; Output |
| `pcbEffect` | PCB | Source; Traces; Components; Color; Output |
| `worldEffect` | World | Source; Extrusion; Flame Shape; Flame Animation; Flame Tone; Drips; Output; Reflection; Metallic; Surface; Color; Bevel |
| `magicGen` | Magic texture (generator) | Pattern; Canvas |
| `kernelFilter` | Filter (kernel) | Flat: 2 simple field(s) |
| `spinHalftone` | Giro Halftone (spin) | Spin; Halftone; Color and Output; Texture |
| `spinFocus` | Spin Focus Light Leak | Focus; Light and Output |
| `transform` | Transform | Transform; Dimensions |
| `warpPuppet` | Warp / Puppet Warp | Warp |
| `perspectiveWarp` | Perspective Warp | View and Sockets; Perspective; Local Warp; Output and Data |
| `flip` | Mirror | Flat: 1 simple field(s) |
| `lensDistortion` | Lens distortion | Flat: 2 simple field(s) |
| `colorKey` | Color key | Flat: 3 simple field(s) |
| `lumaKey` | Luminance key | Flat: 2 simple field(s) |
| `setAlpha` | Set alpha | Flat: 1 simple field(s) |
| `vignette` | Vignette | Flat: 2 simple field(s) |
| `chromaticAberration` | Chromatic aberration | Flat: 1 simple field(s) |
| `bloom` | Bloom | Flat: 3 simple field(s) |
| `halation` | Halation | Halation |
| `glitch` | Glitch | Slices and Signal; Halftone; Wind; Tint; Texture and Glow; Output and Seed |
| `paperTexture` | Paper texture | Paper; Lighting and Tint; Output and Seed |
| `oilPainter` | Oil paint | Brush and Surface; Lighting and Color; Output |
| `liquidGlass` | Liquid Glass | Frame Transform; Refraction; Tint; Surface Lighting; Output and Seed |
| `gradientMap` | Gradient map | Palette; Spatial Gradient; Tone and Output |
| `mosaicEffect` | Mosaic | Tiles; Surface; Output and Seed |
| `graphite` | Graphite | Paper and Pencil; Drawing; Source and Seed |
| `minimumEffect` | Minimum (neighborhood) | Filter; Tone and Edges; Output and Seed |
| `overprint` | Overprint (CMYK) | Inks; Tone; Screen and Registration; Texture; Output and Seed |
| `echo` | Echo (copies) | Echo |
| `compressionFailure` | Compression failure | Boundary; Displacement; Scatter; Color Failure; Output and Seed |
| `astraHeroPoster` | Hero poster (thermal) | Composition; Thermal Color; Frame; Typography; Texture and Output |
| `dittherTexture` | Dither Labs | Style; Grid and Tone; Distortion; Color and Output; Seed |
| `displacement` | Displacement | Input maps; Vector control; Advanced shader options; Mask & shading |
| `pixelSort` | Pixel sort | Sort; Spans; Refine; Advanced |
| `halfmode` | HalfMode Studio | Ink Colors; Presets; Screen; Paper and Ink; Levels and Curves; Inks; Ink 1 Settings; Ink 2 Settings; Ink 3 Settings; Ink 4 Settings |
| `distressor` | Distressor | Style; Shape erosion; Interior & grit; Fade & contrast |
| `topog` | Topog | Contours; Color and Output |
| `vandal` | Vandal | Palette Warehouse; Render Settings; Paint Effects; Spray Texture; Spray Scatter; Blend and Tone; Local Mask |
| `ascii` | ASCII generator | Source and Engine; Characters and Grid; Enhanced Colors; Tonal Ranges; Retro Effects and Output; Animation |
| `chromaticSplit` | Chromatic split | Chromatic Split |
| `sharpness` | Sharpness (with threshold) | Flat: 3 simple field(s) |
| `starGlow` | Star glow | Compositing; Highlight Detection; Streaks; Color |
| `fadedCopy` | Faded copy | Copy Transform |
| `layerMix` | Layer mix | Blend; Blend If |
| `hueCurves` | Hue curves | Flat: 3 simple field(s) |
| `thermal` | Thermal | Palette; Heat Mapping; Surface; Output and Seed |
| `glowEffect` | Glow | Glow |
| `invertGhost` | Inverted ghost | Mask; Grain; Palette; Pattern; Output and Seed |
| `tron` | Tron (hologram) | Hologram; Signal; Scene and Output |
| `highlightStarburst` | Highlight star | Detection; Rays; Glow and Output |
| `crtScreen` | CRT screen | Screen style; Phosphor mask; Scanlines & sync; Color & interference; Glow & exposure; Module; Output |
| `blobTracker` | Blob Tracker | Compositing & Detection; Detection; Visualization; Box Visualization; Center & Captions; Labels; Connections; Colors; Spawn (PRO); General (PRO); Shape (PRO); Lines (PRO); Data (PRO); Transform (PRO); Presets (PRO) |
| `glassStudio` | Glass Studio | Mode and Texture; Frame Transform; Output and Seed; Fluted Glass; Film Reflection; Pixel Glass; Tint; Reflection; Facets and Refraction; Liquid Ribs; Rib Pattern |
| `blurStudio` | Blur Studio | Mode; Directional Blur; Radial Blur; Spin Blur; Lens and Gaussian; Output; Texture; Motion Blur; Depth of Field; Field and Focus |
| `mirrorEffect` | Mirror | Flat: 2 simple field(s) |
| `kaleidoscopeEffect` | Kaleidoscope | Flat: 2 simple field(s) |
| `rippleEffect` | Ripple | Distortion |
| `funnyEffect` | Funny | Distortion |
| `wavesEffect` | Waves | Wave; Output and Seed |
| `meltEffect` | Shape melt | Distortion |
| `liquidEffect` | Liquid | Distortion |
| `stretchEffect` | Stretch | Stretch; Output |
| `lightWind` | Light wind | Wind; Output |
| `trailEffect` | Trail | Trail; Output |
| `shadowEffect` | Shadow | Shadow; Output |
| `acidMotion` | Acid Motion | Palette; Motion; Color and Texture; Output and Seed |
| `curveField` | Curve field | Curves; Color and Output |
| `cameraShake` | Camera Shake | Shake |
| `depthExtrusion` | Depth extrusion | Extrusion |
| `tileShuffle` | Shuffle blocks | Tiles |
| `datamosh` | Datamosh | Datamosh |
| `slitScan` | Slit Scan | Scan |
| `reshaper` | Geometric shapes | Copies; Stroke; Lighting and Output |
| `kineticMotion` | Kinect Motion | Motion; Ghosts |
| `sortedEffect` | Sorted | Sort; Spans; Refine; Advanced |
| `astraPathRemix` | Astra Path Remix | Path; Tiles; Slices; Color and Output |
| `lensMaskAberration` | Lens-mask aberration | Mask Transform; Background; Lens; Lighting and Output |
| `waterdropEffect` | Waterdrop Studio | Mode and Frame; Drops; Refraction and Lighting; Fog and Beads; Drips; Caustics; Tint and Output |
| `jpegGlitch` | JPEG Glitch | Compression; Corruption; Decoder; Master Curve; Channel Curves; Displacement Map; Glitch Transform; Channel Shift; Output and Seed |
| `blExposure` | Exposure | Flat: 1 simple field(s) |
| `blGamma` | Gamma | Flat: 1 simple field(s) |
| `blToneMap` | Tone mapping | Flat: 2 simple field(s) |
| `blPosterize` | Posterize | Flat: 1 simple field(s) |
| `blSepia` | Sepia | Flat: 1 simple field(s) |
| `blUnsharp` | Unsharp mask | Flat: 3 simple field(s) |
| `blSensorNoise` | Sensor noise | Flat: 2 simple field(s) |
| `blKuwahara` | Kuwahara | Flat: 2 simple field(s) |
| `blChromaKey` | Chroma Key | Flat: 3 simple field(s) |
| `blColorSpill` | Color Spill | Flat: 2 simple field(s) |
| `blDistanceKey` | Distance Key | Flat: 3 simple field(s) |
| `blDilateErode` | Dilate / Erode | Flat: 1 simple field(s) |
| `blBilateral` | Bilateral (smooth) | Flat: 2 simple field(s) |
| `blKeying` | Keying | Key Color; Matte |
| `blTuneImage` | Fine tune (Tune Image) | Tone and Detail |
| `blAntiAlias` | Anti-aliasing | Flat: 3 simple field(s) |
| `blConvolve` | Convolution | Flat: 2 simple field(s) |
| `blDespeckle` | Remove speckle noise | Flat: 3 simple field(s) |
| `blMaskToSDF` | Mask to SDF | Flat: 2 simple field(s) |
| `blNormalize` | Normalize | Flat: 1 simple field(s) |
| `blSplit` | Split | Flat: 3 simple field(s) |
| `blSwitch` | Switch | Flat: 1 simple field(s) |
| `blRotate` | Rotate | Flat: 1 simple field(s) |
| `blScale` | Scale | Flat: 1 simple field(s) |
| `blTranslate` | Translate | Flat: 2 simple field(s) |
| `blFlip` | Mirror | Flat: 1 simple field(s) |
| `blGlare` | Glare | Glare |
| `blColorCorrection` | Color correction | Shadows; Midtones; Highlights |
| `blHueCorrect` | Hue correct | Hue Correction |
| `blRGBCurves` | RGB curves (levels) | Channel Levels |
| `blDifferenceKey` | Difference key | Flat: 2 simple field(s) |
| `blKeyingScreen` | Chroma key (auto) | Flat: 2 simple field(s) |
| `blCrop` | Crop | Crop |
| `blChannelKey` | Channel key | Channel Key |
| `blCornerPin` | Corner pin | Corner Pins |
| `blMapUV` | Map UV | Flat: 1 simple field(s) |
| `blInpaint` | Inpaint | Flat: 1 simple field(s) |
| `blMovieDistortion` | Lens distortion (film) | Flat: 2 simple field(s) |
| `contour` | Contours (contour) | Contours |
| `stripe` | Stripes (stripe) | Stripes |
| `gridSplit` | Split grid | Grid; Line Color; Surface; Output |
| `sobelEffect` | Sobel (ink) | Edge Detection; Color and Output |
| `blocksEffect` | Blocks (grid) | Blocks |
| `dotMatrix` | Dot matrix | Flat: 3 simple field(s) |
| `coloredBitmap` | Color bitmap | Palette; Gradient Mapping; Dither and Cells; Tone and Edges; Print and Output |
| `lofiEffect` | Lo-fi | Lo-fi; Output and Seed |
| `fractureEffect` | Glass fracture | Fracture; Position; Crack Outline; Lighting and Output |
| `linearHalftone` | Linear halftone | Lines; Tone; Wave; Ink and Paper; Texture and Output |
| `stippling` | Stippling | Dots; Tone; Ink and Paper; Output and Seed |
| `risoPrint` | Risograph (riso print) | Ink and Paper; Registration; Texture and Output |
| `photoScanSmudge` | Smudged copy / scan (photoscan) | Scan Tone; Smudge; Print Texture; Ink and Output |
| `foldedPaper` | Folded paper | Flat: 3 simple field(s) |
| `scribble` | Scribble (brush texture) | Strokes; Distortion; Layer and Palette; Output and Seed |
| `shapeGrid` | Shape grid | Grid; Palette and Output |
| `cutSubject` | Cut out object (subject + background) | Flat: 1 simple field(s) |
| `effectStack` | Effect stack | Effects |
| `maskBlend` | Mask (brush) | Painted Mask |
| `layers` | Layers (position) | Layers |
| `text` | Text | Text and Font; Typography; Fill and Outline; Shadow; Transform and Output |
| `cloneStamp` | Clone stamp | Clone Brush |
| `paintColor` | Color brush | Color Brush |
| `brush` | Brush | Painting; Brush Tip; Dynamics; Blend and Canvas |
| `audio` | Audio (pulse) | Audio File; Source; Pulse Detection; Playback |
| `audEq` | Audio EQ (12 bands) | Equalizer |
| `audComp` | Audio compressor | Flat: 1 simple field(s) |
| `audDist` | Audio distortion | Flat: 1 simple field(s) |
| `audSpread` | Stereo width (spread) | Flat: 1 simple field(s) |
| `audGate` | Audio gate | Gate |
| `audFaixa` | Band separator | Flat: 1 simple field(s) |
| `audPan` | Audio pan | Flat: 1 simple field(s) |
| `output` | Output | Flat: no registry controls |
