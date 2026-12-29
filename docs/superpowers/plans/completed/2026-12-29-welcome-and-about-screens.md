# Welcome and About screens

**Goal:** a restyled welcome screen, a separate About screen that holds the keys, and a loading screen that hands over to the welcome screen without a jump.

**Design source:** a live mockup the owner tuned, `src/dev/mocks/` in the worktree `about-screen` (gitignored): `aboutLive`, `aboutTitle`, `aboutParts`, `softBlur`, `welcomeJost`, `welcomeActions`, `logoLink`. Sizes, colours and wording come from there. It is CSS over the old markup, so take its values and not its structure. No spec: the decisions are below.

## Decisions

- Two screens. The welcome screen shows on a first visit; About opens from the top bar's round button, the phone dock and "Read more".
- Closing About after "Read more" returns to the welcome screen. Esc and a click beside the text close it. The interface is hidden meanwhile.
- Text in Jost (`--font-body`) weight 200, `--letter-spacing-tight`; titles in Cormorant. No leading lines, arrows or short underlines.
- Text column left and vertically centred on a desktop, at the bottom on a phone. The view is centred in what the text leaves free (`useViewCover`). An upright window of any width takes the phone layout (`PHONE_LAYOUT_QUERY`): beside the text, Earth was cut off on a tablet.
- The scene is blurred only beneath the text and sharpens gradually; four blur layers, 0.75 / 1.25 / 2.5 / 4 px.
- Welcome: two `ActionPill`s of one size with icons, "Start exploring" (`RocketIcon`) and "Take the tour" (`TourIcon`). On a desktop stacked under Earth, 24 px off its edge; on a phone one row at the bottom of the page, right after the text. The text column has no other buttons, except Reload after an error. Clicking beside the text also starts exploring.
- About: logo, one sentence, four links with icons, "Keyboard shortcuts" (none on a phone), the EOX image credit, "Made by Alexander Rulkens with ♥", version. No tour button, no list of datasets.
- Behind the welcome screen: no names, no structure rings; Earth turns slowly, except on a phone and with reduced motion.
- After exploring starts, the exhibits' `GestureHint` shows until each gesture has been made. Not after the tour.
- The About icon is a plain i.
- `CURRENT_SPLASH_VERSION` stays: nobody who closed the welcome screen sees it again.

## Ground preparation

- `Wordmark` lives in `packages/website` and the desktop app already reaches into it. The app would be the third user, so it moves to `packages/shared` first, as its own commit.
- Both screens are the same thing with other contents: a dialog of text over the live scene. That is one component, `SceneText`, not two copies of a dialog, a blur and a cover.
- Names and rings are switched off and back on by a saga, through the ordinary visibility switches, as an exhibit does [owner: no such logic in the engine's fade code]. A switch the viewer had off stays off. No new field on `VisibilityEntry` or `ReconcileEffects`.
- Jost is a file in `public/fonts/` with an `@font-face` in `fonts.css`, beside `tokens.css`, like Cormorant; no npm font package [owner].

## Constraints

- `npm run move-files -- <from> <to>` for every move, never `git mv`.
- Named test files plus `npm run typecheck:fast` locally; CI runs the rest. No tests for looks.
- Read `docs/superpowers/conventions/ui-ux.md`, `comments.md`, `testing.md` and the rules in `.claude/rules/` for the files touched.
- One commit per task.

## Lane A: the screens

### Task 1: the logo in shared

- [x] Move `Wordmark/`, `data/wordmarkDrawing.ts` and `utils/wordmarkRingArc.ts` from `packages/website/src` to `packages/shared/src` (`components/Wordmark/`, `data/`, `utils/`). Website, desktop, `tools/site` and tests follow. `.word` reads `var(--weight-display, 600)`.

### Task 2: `SceneText` and the welcome screen

- [x] `src/components/SceneText/SceneText.tsx`:

```ts
export type SceneTextProps = {
  /** The id of the title that names the dialog. */
  readonly labelledBy: string;
  readonly describedBy?: string;
  /** Esc, or a click beside the text. */
  readonly onDismiss: () => void;
  /** Must be stable; see `useViewCover`. */
  readonly onCover: (cover: ViewCover | null) => void;
  /** Kept mounted but out of sight and out of reach, so another `SceneText` can stand in front. */
  readonly covered?: boolean;
  readonly className?: string;
  readonly children: ReactNode;
  /** Placed in the middle of what the text leaves free. */
  readonly beside?: ReactNode;
};
```

  It is a native `<dialog>` opened with `showModal()`, so focus containment, Esc, stacking and the inert rest are the browser's; it owns the blur, the column and the cover (`left` on a desktop, `bottom` on a phone). Focus lands on the dialog itself, not on a link. The column scrolls when the window is shorter than it.
  The fade sits on the text and on each blur layer, never on their parent: opacity on a parent cuts `backdrop-filter` off from the scene.
- [x] `Splash` becomes contents for it. The column box is 460 px high on a desktop and the text's own height plus the button row (`233.62px + 8.7 * clamp(16px, 4.5vw, 18px)`), 24 px from the bottom, on a phone: the same box as `#boot .boot-column`. Logo and title have no entrance, the rest one 300 ms fade. The error branch keeps its copy and its Reload. `data-splash-primary` stays on the main button (`loadMarksScript.ts` reads it).
- [x] `ActionPill` gets `size?: 'default' | 'large'`: large is 46 px high with 14 px text and a 20 px icon.
- [x] `SplashProgress` text in `--font-body`, 16 px.
- [x] `app/index.html`: the new loading screen (patch supplied). Its logo and title must land within half a pixel of the welcome screen's at 1728×1000 and 400×850.
- [x] `CoverId` gets `'welcome' | 'about'`.

### Task 3: About

- [x] `ui.aboutOpen: boolean`, `setAboutOpen`, `selectAboutOpen`; `selectUiStackHidden` includes it. Test: opening About hides the stack and leaves `splash` alone.
- [x] `src/components/About/` (`About.tsx`, `AboutLinks.tsx`, `AboutKeys.tsx`) and `AboutContainer`. The version comes from the root `package.json`. The key rows are data; a test checks every key on the list is in `SHORTCUTS_BY_KEY`.
- [x] `AboutIcon`, `GlobeIcon`, `GitHubIcon` in `src/components/icons/`. `InfoIcon` stays for `ParamSlider`.
- [x] `AboutPill` moves to its own folder; pill and dock open About. `reopenSplash` stays for the version alert. `useSplash` loses `reopen` and `dismissTour`, which nothing needs.
- [x] Global shortcuts must not act underneath: `createKeyboardListener` ignores every key while a modal dialog is open, so Esc closes About and nothing else.
- [x] Credit line: "EOxCloudless" (linked to https://cloudless.eox.at) "by EOX IT Services GmbH (contains modified Copernicus Sentinel data 2025)".
- [x] `ATTRIBUTIONS.md` and the website docs and facts that describe the welcome screen's buttons, credits or the About button say what is true now.

## Lane B: the scene behind

### Task 4: no names or rings behind the welcome screen

- [x] `watchWelcomeBackdropSaga` (`src/state/ui/`): after `sagaContextRegistered`, while the welcome screen is up, every label entry and `cosmicStructure` and `milkyWayStructure` are off; `dismissSplash` puts back the ones that were on.
- [x] Tests: a welcome screen reopened before the engine registers stops no saga; a switch that was off stays off; a tour started from the welcome screen snapshots the restored switches.

### Task 5: Earth turns

- [x] `EXHIBIT_SPIN_RATE` moves to a data file as `SLOW_SPIN_RATE`, used by the exhibits and by `watchWelcomeBackdropSaga`, which sets the turn while the welcome screen is up and puts the earlier `autoRotate` back afterwards. Never on a touch device or with reduced motion.

### Task 6: the hint

- [x] `WelcomeHintContainer`: `GestureHint` with `['look', 'zoom']` once the welcome screen has closed, never once a tour has run. Bottom centre on a desktop; on a phone 8 px above the drawer, in `BottomStack`'s `sky` slot, so an opened drawer covers it.

## Joining

- [x] `App` mounts `AboutContainer` and `WelcomeHintContainer`.
- [x] Click through at 1728 and 400: Start exploring, tour, Read more and back, About button, Esc, click beside, hint.
- [x] Measure the welcome screen on the owner's phone: four blur layers while the data loads. Not done: the owner chose to land without it (2026-12-29); it is in `docs/BACKLOG.md`.
