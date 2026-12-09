# Meiji avatars: what every new figure must handle

Lessons from the station master (SPAI-042, SPAI-046) and the carpenter (SPAI-045, SPAI-048). A brief for a new
figure or rig names this file, and its coder checks each point before reporting.

## Source pictures (Antigravity)

- One row of six poses, well apart, a margin of at least 10 px below the feet; otherwise flags, sparkles and
  props reach into the neighbour's cell.
- Ask Antigravity to run no command and only report the path of the generated JPG; the orchestrator copies it
  from `~/.gemini/antigravity-cli/brain/<conversation>/` (its PNG conversions only cause approval prompts).
- Headless (`agy -p`) the image tool needs the `custom` permission, and allow rules (`custom`, `custom(*)`) do
  not grant it. What works: run `agy --dangerously-skip-permissions -p "..."` from a new empty folder in the
  scratchpad, the prompt forbidding any command and asking only for the image path (SPAI-116 @jaroslav).
- Reworking an existing figure: put its current frames, enlarged (`magick ... -scale 1000%`), into that folder
  and tell agy to use them as the design reference; a text description alone invents a new figure (SPAI-118).
- Copy every approved source into `avatars/meiji/source/` (tracked in git); attempts, previews and GIFs go to
  `avatars/meiji/wip/<figure>/` (tracked in git too). Nothing stays only in a scratchpad or temp folder.
- A coder writes its previews and GIFs to `avatars/meiji/wip/<figure>/`, not to its scratch folder.

## Cutting the key poses

- One common scale per figure; the body (headgear to soles) about 68 px of the 72, feet on the bottom line,
  like Velín's robots (70-71 px).
- Crop ranges follow the real gaps between poses, not equal columns; clean the leftovers of neighbours
  (sparkle, plank, flag) with boxes in the source coordinates.
- The station master's output stays byte-for-byte the same when another figure is added: check with
  `magick compare -metric AE` (0).

## Effects

- The rain cloud of the error pose: a head pasted over the key pose covers the old cloud and leaves a grey
  lump. Always erase the old cloud and paste the whole cloud with its drops as an overlay, fully inside the
  cell, beside the head when there is no room above it.
- Z letters (sleep) are white: give them a 1-px dark outline so they read on light and dark themes.
- Before merge the orchestrator looks at a strip of every 4th frame of every sequence (idle blink included),
  enlarged, and the new cell beside an existing robot cell at the same scale: a preview of a few frames
  missed an oversized figure, a broken blink and a square glow (SPAI-121).
- Check event, done, error and sleep frames on a light (`#fdf6e3`) and a dark (`#1a221e`) background.

## Build and generated files

- Run `node tools/robot.mjs D:/01_programovani/velin/src/main/resources/icons` with the path (the default
  path is wrong in a worktree); it must leave the robot PNGs unchanged.
- Raise the pinned R1 count of the generated `sheets.js` in `tools/arch-exceptions.txt` by exactly the
  lines added.
- Stop any background shell before reporting: a running shell keeps the agent `working` for the orchestrator.
