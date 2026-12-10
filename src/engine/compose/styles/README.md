# Code-drawn styles

Five looks Meridian draws entirely in code, each with a built-in cookbook (`src/lib/meridian/cookbooks/builtin/coded-styles.ts`). A sixth
cookbook wraps the 8-bit explainer, which the pixel crew already draws (`../pixel/`). The first five cookbooks are the best five of the 51
styles on Applied AI's "Claude animation styles" page, chosen for Meridian (owner request 2026-11-09); the case file was added on request
(2026-12-10, below):

| Cookbook | Style | Good for |
| --- | --- | --- |
| `ck_isometric_explainer` | A route of labelled stages on an isometric ground, with a packet travelling it | Tech and process explainers |
| `ck_paper_cut_story` | Cut-paper layers lit back to front, a slow parallax push-in, the light finding the hero | Story intros, brand moods, hooks |
| `ck_line_diagram` | A diagram that draws itself in thin lines on navy, with one warm accent | Science and how-it-works |
| `ck_stacked_data_chart` | A bar chart built from stacks of coins, cash or blocks, one token per unit | Data and finance reveals |
| `ck_pixel_explainer` | The pixel crew's directed 8-bit science short | Science shorts |
| `ck_case_file_story` | A true story as a print collage on a paper wall, ending on an evidence board and a stamp | True crime, mysteries, history |

## How the five were chosen

The rest of the list was left out for reasons that would make it a bad fit for Meridian:
- **New dependency:** the physics styles (dominoes, Galton board) need a physics library.
- **Needs Blender:** the Blender styles need Blender.
- **Copies someone:** the styles named after a creator, or a toy brand, copy someone else's look.
- **Backgrounds only:** the remaining looks (synthwave, glass mosaic, product spin) make backgrounds or effects rather than a video that tells something.

Each look was designed from a written description, not copied from footage. Every shape, colour, move and sound is Meridian's own,
drawn or synthesised here (CLAUDE.md rule 6). The look is not measured against a reference video, so these are not style presets
(`../../presets/` holds only measured ones). Each has a style kit in `kits.ts` instead.

## The case file

Added on request (2026-12-10): a sixth look, the documentary print collage. Meridian's version was written from a study of the genre:
a public sample film watched on its page, and a written style guide the owner supplied. No frame, shape, script, code or sound of
either is used. Every cut-out, letter and effect is drawn or synthesised here, and the creator's name is not used.

- **The wall:** a cool grey paper wall with one soft diagonal beam drifting across it and a light vignette. It turns navy-slate for night or
  a storm (rain, one lightning flash). The evidence board is always the brightest scene. There is never a pure black background.
- **The objects:** each is a black-and-white halftone cut-out (a 45-degree dot screen) with a white scissor edge and a soft shadow.
  - It slaps down (scale 1.12, then 0.98, then 1.0 over six frames) and never fades in.
  - It boils (a jitter of about 1.5 px and 0.4 degrees every 8 frames).
  - Content animates on twos; the camera and the transitions are smooth.
- **The type:**
  - Figures land as ransom-note letters, each on its own paper scrap, one every 2 to 3 frames. Red scraps mean a loss.
  - Dates type on in a serif display face, and a yellow highlighter sweeps behind them.
  - Lead-ins are in italic serif.
  - Labels are typed tags on yellow or black paper.
  - Each scene has a FIG card pinned to the screen.
  - The line is typed on a torn paper strip.
- **The marks:** red felt marker (circles, an underline, a question mark) and black dashed arrows draw on and boil in three variants.
  Red string joins the pins on the board. Red is the only accent, with ink (24,24,28) and highlighter yellow (236,214,40).
- **The camera:** always moving, with a slow zoom, pan and tilt per scene plus a handheld drift. On the board it travels from a wide shot
  to the figure, then pushes in on the subject for the red circle and the stamp.
- **The changes:** 16 frames with real motion blur (copies of the frame averaged along the move), never the same twice in a row:
  - a travel along the wall;
  - a new sheet sliding over, settling from a tilt with a shadow;
  - a push into a point.
- **The scenes**, one per script line, ending on the board:
  - `date`: a date and year over a vehicle on its ground.
  - `object`: a close-up with a big serif word.
  - `number`: a ransom figure over a pile of props.
  - `journey`: a vehicle along a dashed marker path.
  - `board`: polaroids, string, the figure, a "?", the circle and the stamp.
- **The sound:** a dark ambient bed (a low D drone, slow minor chords, a sparse low piano) and quiet effects on every event: paper
  slides and slaps, typing, highlighter, tape, marker, pins, thunder, a rubber stamp and one low drum at the end.
- **Honesty:**
  - The spec bounds every field.
  - The lines may not read faster than 3 words a second.
  - The cookbook asks for researched facts with a nameable source and no invented quote or figure.
  - It draws a real person as a generic figure with a typed tag.
- **Fonts:** Playfair Display and Special Elite where installed; otherwise Charter and Courier 10 Pitch. The ransom letters mix both faces.
- **Ending:** the video ends on its stamp rather than looping, so its cookbook checks length and loudness, not the loop.

## The pieces

- **The spec** (`specs.ts`): `specs.ts` holds what a person, a chat or the planner fills in for one video: the words and numbers only.
  - **Limits:** every text field is bounded so it fits its place on a 1080 x 1920 frame.
  - **Chart honesty:** a chart of real figures must name its source, or say on screen that it is illustrative. Every stack is counted from `perToken`, never scaled, so the key is true.
  - **Examples:** `examples/` holds one spec per style.
- **The drawing:** one plain JavaScript module per style draws a frame as a pure function of time. It uses no wall clock and no unseeded randomness, so any frame renders the same every time.
  - **Modules:** `isometric.js`, `paper-cut.js`, `line-diagram.js`, `stacked-chart.js` and `case-file.js`, with shared helpers in `common.js`.
  - **Motion:** moves use the motion kit's curves.
  - **Loop:** the last second returns to the opening frame, so the video loops (the case file excepted: it ends on its stamp).
- **The renderer** (`scripts/engine/applied-styles/render.ts`): draws every frame in the local Chromium, synthesises the style's sound, masters to −14 LUFS and encodes MP4. It then measures the take: its length, its loudness and how far the last frame is from the first. There is no provider call, and the result is labelled "made in agent mode".
  - Bed and cues: the style's own bed, plus a tick, pop, whoosh, thud or chime on the style's cues (and the case file's paper, marker, stamp and thunder effects).
  - Stills: `node --experimental-strip-types scripts/engine/applied-styles/render.ts --spec <spec.json> --stills 0,4,9 --out <dir>`
  - Video: `node --experimental-strip-types scripts/engine/applied-styles/render.ts --spec <spec.json> --out <dir>`

## Not built yet

- **Cloud video engine:** these looks are drawn in agent mode, or by a chat writing a HyperFrames composition from the cookbook's instructions. The cloud video engine's compiler cannot draw them, so the cookbooks offer agent mode only.
- **AI voice:** a chat on the connector can add an AI voice (`meridian_voiceover`) and mix it in itself. In the app, the cookbook offers no voice-over or the person's own recording.
