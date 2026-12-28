# Layer rail: first real version

> **Shipped.** Part A as #1295 to #1297, Part B as #1299. Where this text differs from those PRs, the code is right.
> Changed while the owner reviewed it live: the arrow stays pointing right and lights up, names linger 300 ms, the wide
> rail's button says "Hide names", and phone rows are 36 px with their options on a page that slides in from the right.
> Why each choice was made: [the design session](../../../grill-sessions/layer-rail-2026-12-28.md).

**Goal.** Replace the desktop Navigation and Settings panels with a small icon rail that lists only the
layers that can draw from where the camera is. The owner reviews and tweaks this version live, so it is a
base to iterate on, not a finished feature.

**Architecture.** A rail row IS a layer: icon and name from its `layerRow`, presence and order from its distance
bands, on/off from its one switch, options from its existing settings section. Nothing about a row is written twice.

**Decisions and open cases:** the design session above. **Reference look and behaviour:** the mock,
`src/dev/mocks/calm.tsx` + `src/dev/mocks/calm/` (gitignored; loose types, do not copy its shortcuts or its row list).

**Constraints**
- The owner approved exactly one Layer contract change: the `layerRow` slot replaces `main` and `labelsAndGuides`.
  Any other new or widened `Layer`, `ContentPass`, `LayerUiSlots`, `ReconcileEffects` or `SagaContext` member: STOP and report.
- Leave everything uncommitted. Do not push. Do not touch `src/dev/mocks/` or `.claude/desk/`. Do not stop the server on 5176.
- Follow `docs/superpowers/conventions/ui-ux.md`, `comments.md`, `.claude/rules/*`, the `create-component` skill.

# Part A: ground, no visible change

Report after Part A, with test results, before starting Part B.

## Task 1: one slot per layer row

```ts
// src/@types/engine/layer/LayerRow.d.ts, replaces LayerToggleRow
export type LayerRow = {
  readonly toggle: ShowKey;                                  // the show entry the row switches
  readonly title: string;                                    // the one place the row's human name is written
  readonly Icon: ComponentType<{ readonly size: number }>;
  readonly Component?: ComponentType;                         // its options, no header; absent = nothing to set
};
// LayerUiSlots: `layerRow: LayerRow` replaces `main` and `labelsAndGuides`
// src/compositions/appLayerRows.ts
export const APP_LAYER_ROWS: readonly LayerRow[]             // layerUiContents(layers, 'layerRow'), sorted (Task 5)
```

- All 18 declarations move over (starCatalog declares two: `starCatalog`, `sStarTrails`; structure's one becomes two in Task 2). Renames at the source: Flow →
  "Galaxy flows", Orbit trails → "Planet orbits", Mission trails → "Flight paths", S-star trails → "S-star orbits".
- Each `*Section` loses its outer `CollapsibleSection`, title, master checkbox and mixed-state code; what is left is the
  `Component` component. The header is drawn once, by `SettingsSections`, from the row: `isShowEntryOn` to read,
  `setVisibilityActionsFor` to write.
- The old panel, the phone sheet and the dome remote keep their groups: rows with `Component` are sections, rows without
  are the switches under Labels & guides.
- Deleted: `LayerToggleRow`, `LayerMainSectionProps`, `layerSwitchRows` (the guess), `appLayerSwitchRows.ts`,
  `appLabelsAndGuidesRows.ts`, `selectLayerSwitchRows` if `selectToggleRows` can serve both, the `title` special case in
  `LayerUiEntry`, and any reducer or selector only the old headers used.
- Icons: the components already made; the two cosmic web rows each need a distinct one.
- Test: every show entry has a row, except `milkyWayDisk` and `probeSpheres`, named in the test.

## Task 2: one switch per row for Galaxies and Structures

`galaxyCatalogs` and `cosmicStructures` gain `enabled: true`, as `satellites` has. `hasSectionSwitch` picks it up. No row then
has a half state, and nothing remembers parts: off and on leave the items alone.

**Structures become two rows**, along the split its bands, its two marker passes and the two structure id lists already make:

| Row | show key | label key | cluster | items |
|---|---|---|---|---|
| Clusters and voids | `cosmicStructure` | `cosmicStructure` | `cosmicStructures` | the `cosmic` ids |
| Clusters and nebulae | `milkyWayStructure` | `milkyWayStructure` | `milkyWayStructures` | the `milkyWay` ids |

Each has its own `enabled`, its own `Component` (the matching half of today's section) and a band without an `items` list.
Each marker pass fades by its own key, so `createStructureMarkersPass` no longer checks which ids are its own; the planner
runs per pass. One layer, one catalog store.

Landmines, each with a failing test first:
- **A scoped "on" under a switched-off section shows nothing** (true for stars today). `setVisibilityActionsFor(…, 'x:item',
  true)` also writes the section on when it is off.
- **The grand tour hides `survey` and `cosmicStructure` whole, then reveals items one by one.** With a section switch the
  first reveal would bring back everything. `parkOpening.ts` and `cosmicWeb.ts` hide each item instead (derive the
  addresses from the entry's `items`). Test by folding the tour's cues: at each beat the visible surveys and structures
  equal what they are on `main`.
- `SURVEYS_OFF` and `GALAXIES_SWITCH`: the famous galaxies stay, the exhibits' button still brings the surveys back. Their
  comments about a missing master are now wrong.
- `layers=` links: links made before this change (`-survey:sdss`, `survey:desiDeep`) read the same;
  the new switch round-trips.
- Readers of `items[id].enabled` must respect the section: `selectVisibleCatalogs`, asset demand, passes, search, selection
  (`selects`). Route them through `visibilitySwitchOf` or the handed fade; do not add a second rule.
- Website docs data (`packages/website/src/data/docsSettings.ts`) and its tests follow the two new switches and the renames.

# Part B: the rail

## Task 3: the engine publishes which rows are in band

```ts
// src/services/engine/frame/readouts/showKeysInBandReadoutRow.ts, in FRAME_READOUT_ROWS
engineShowKeysInBandChanged(keys: readonly ShowKey[])        // engineSlice, dedup-on-write by content
CoreEngineSliceState.showKeysInBand: readonly ShowKey[]      // initial []
selectShowKeysInBand(state)
export const IN_BAND_MIN = 0.15;                             // too faint below this to offer a switch
```

A show entry is in band when any of its items (or itself, with none) has `viewBandOf` >= `IN_BAND_MIN`. This simplifies
the `addressesInBand` version already written; item addresses are no longer needed.

## Task 4: bands that claim more than you can see

| entry | today | becomes |
|---|---|---|
| `orbitTrails`, `missionTrails` | `FOREGROUND_RECEDE` from the origin | `from: 'solar-system'`, out 5,000 to 20,000 AU (one shared constant in `src/data/bands/`) |
| `sStarTrails` | `FOREGROUND_RECEDE` from the origin | `from: 'galactic-centre'`, out 10 to 40 pc |
| `lightTime` | none | `from` Earth, in 1.5 to 2 of the smallest sphere's radius: no lens draws it from closer than 2.1 radii |

At each new edge the content is already at or below a few pixels, so nothing visible changes.
`tests/compositions/appBandValues.test.ts:60` pins the old edges: change it to pin the new ones, plus "at the
Galactic Centre, orbit and mission trails read 0 and S-star trails read 1; near Earth the reverse".
Default of the `nebula` structure's `labelEnabled` becomes `true` (one Labels switch now governs names; the ring's
own switch, off by default, still hides them).

## Task 5: order from the bands

`APP_LAYER_ROWS` is sorted once, when the module loads: by how far out the entry still shows (the farthest any item
reaches; an item's reach is the smallest `out` end among its bands, none = forever), then by where it first shows (the
largest `in` start among the item's bands, none = 0), then composition order. No exceptions. Expected:

satellites, asteroids, orbitTrails, missionTrails, constellations, localBubble, starCatalog, interstellarDust,
milkyWayStructure, stellarStreams, zoneOfAvoidance, survey, cosmicStructure, lightTime, flow, cosmicWebDensity, cosmicWebFilaments,
cosmicHorizon, with sStarTrails first or wherever its own reach puts it. If the computed order differs, report it, do not
patch it. One unit test on the sort with made-up entries; no test pins the app's list.

## Task 6: components

**`.claude/desk/rail.tsx` fixes the data flow and what the browser does, not the number of components.** Split where a
piece has its own job and styles, each in its own folder with its own CSS module, props only: `RailButton` (icon and name,
pressed or opens a panel), `RailPanel` (the native popover), `RailRow` (composes button, arrow and panel), `RailBox` (the
surface around a group of rows), `HudRail` (the two boxes). No custom hooks, refs or effects, no repeated markup or state,
one place for each fact. The store is read in one small container per row. The browser does Esc, outside click, one panel at a time and
giving focus back; CSS does slim/wide and entering/leaving. If something seems to need a hook, a ref, an effect or a util
that the sketch does not have, STOP and say what the browser could not do.

- Esc must close a panel and not also the info card: `createKeyboardListener` skips `escape` while something matches
  `:popover-open`, with a test.
- A closed slot and the hidden HUD set `visibility: hidden`, which an open panel inside inherits.

Look and behaviour, unchanged: slim 42 px, wide 250 px, icons never move; 16 px from icon to name; accent at 16 % behind an
accent icon when on; text `--font-size-md`; arrow target 40 x 32, its icon turns when open; expand button is an icon only
when wide, named "Show names"; Labels and View settings in a second box 10 px below; the popover fades in, and fades out
only in `@supports (overlay: auto)`; rows open space first, then fade in; no title; reduced-motion branches; no layout jump,
no horizontal scrollbar. Two named sections, rows as a list, constant accessible names, `aria-expanded` on what opens;
name and arrow never `visibility: hidden` while their row is in band. No live region.

Delete everything else the first version made: `HudRail/*` as it stands, `LayerToggle`, `LayerParts`, `PresenceSlot`,
`useLayerRows`, `useCaptureEscape`, `utils/layerRows/*`, `@types/layerRows/*`, `layerPartsKept`, `appRailRows.ts`,
`unlistedLayerAddresses.ts`, and their tests.

## Task 7: mount it

`App.tsx`: the rail replaces `.leftStack` (Navigation and Settings) on desktop. It renders nothing while the splash or
the palette is open, and hides with the HUD stack on Tab, tours and exhibits. Delete what only the
desktop panels used: `NavigationPanel`, `SettingsPanel.tsx`, their containers and tests (move `NAVIGATION` key texts nowhere yet;
list in the report what they said). Keep what the phone sheet and the layer sections still use.
Update `App.cinema.test.tsx`'s list with the rail's label.

## Task 8: the phone's Layers sheet

The owner approved replacing it in this round. Desktop and phone share the container and the button; only the row's layout differs.

```tsx
// src/components/containers/LayerRowContainer.tsx (instead of LayerRailRowContainer): the only store access for a layer row
<LayerRowContainer row={row} Row={RailRow} />    // desktop: options in a popover beside the row
<LayerRowContainer row={row} Row={SheetRow} />   // phone: options unfold under the row
// both rows take the same props: { name, Icon, on, onClick, panel }
```

- `SheetRow`: the shared button, then a native `<details name="layer-options">` whose `<summary>` is the arrow, so one layer is
  open at a time without state. Names always shown; targets at least 44 px high. The shared button and slot get neutral names,
  not `Rail…`, and no `phone` or `variant` prop.
- Sheet, top to bottom: layers in band, near to far; Labels; View settings (tier chip, Display, Camera controls) as today.
- A row entering or leaving animates as on desktop, and must not make the sheet jump while it is being touched.
- `MobileSheet`, the dock and how Layers opens and closes stay as they are.
- Delete what this replaces: `SettingsSections`, `LayerRowSectionContainer`, `LabelsAndGuidesSection` and its container, their
  styles and tests, and `CollapsibleSection`'s mixed state if nothing else uses it. The dome remote keeps its own list.

## Verify

`npm run typecheck:fast`, `npm test -- tests/conventions tests/compositions tests/components tests/state tests/services/engine/frame`,
ESLint on touched files. Then shoot the phone sheet at 400 px wide (closed, one layer open, scrolled to the end), and Earth, `#focus=blackhole-sgr-a-star` and `#focus=milkyWay` against port 5176 (no `?mock`).
