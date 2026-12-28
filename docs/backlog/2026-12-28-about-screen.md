# A fuller About screen, with the keys and gestures

Owner, 2026-12-28: the next piece of work after the layer rail.

The layer rail removes the Navigation panel, which listed the mouse gestures and keys. They get no new place in the rail or in View settings: they belong in a more extensive About screen. Until that exists, the app itself doesn't list them; the website's [controls page](../../packages/website/src/content/docs/reference/controls.mdx) does.

## What the old panel said

- In space: drag to orbit, wheel to zoom, `H` home view, `F` focus selected, `Esc` close the card, then clear, `⌘K` / `Ctrl+K` / `/` search.
- Standing under a sky: drag to look around, wheel for the field of view, wheel out at 120° to lift off, `Esc` close the card, then leave.

## To settle

- What else the screen holds. Today it is the splash, reopened by the About button (`src/components/Splash/`).
- Whether it shows only the controls that work where you are, as the panel did, or both sets.
- One source for the lists: `KEYBOARD_SHORTCUTS`, `CONTROL_BINDINGS` and the website's `docsControls.ts` each hold part of it.
- Touch gestures: the old panel never listed them.
- The hide-the-interface key (`Tab`) was on no list in the app.
