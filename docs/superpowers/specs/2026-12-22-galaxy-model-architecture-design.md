# Galaxy model architecture

**Status:** approved by the owner on 2026-12-22, decisions at the end. Being built by
[the plan](../plans/2026-12-22-galaxy-model-architecture.md) (steps 1 to 5). Written against `3331c6294`, brought up to date at `e14052951`.
Builds on the [structure model](2026-12-22-galaxy-structure-model-design.md) (arms are curves)
and [dust fidelity](2026-12-22-galaxy-dust-fidelity-design.md) (measured dust maps, refined by a small network).

## Problem

A galaxy has no home. Its facts sit in two loose objects, mixed with how it looks and how fast it draws. Three
results follow:

- **Which model draws is still guessed in the engine** from which data is present, though the workbench now has a model choice
  with its own panels. So a hidden model still costs time.
- **One fact has many homes.** Size has seven, dust amount five, the bar five. They disagree: six of the ten main presets now draw at
  their measured size while their dust still counts in a 10 kpc disc.
- **"Not measured" still means somebody else's value.** Sizes, warps and types are now measured or typical; the other knobs are
  filled from defaults, and nothing in the file says which is which.

## The idea

Three plain values, one direction:

```
Galaxy   what it is      size, disc, bulge, bar, arms, dust, maps, where each came from
Look     how it is drawn one model (Map, Field or Sprites) + that model's look and quality
View     how we look     camera, exposure, colour strength, overlays

measure · trace · invent · edit ──► Galaxy ──► one model's steps ──► one complete set ──► pixels
                                     Look ────┘                            View ──────────┘
```

Everything left of `Galaxy` is **authoring**. Nothing right of it fills holes, looks up a type's default, or picks a donor.

### One example: M51

```ts
// Load. The file is a complete document; the store holds it, and nothing else describes the galaxy.
const document = parseGalaxyDocument(text); // documents/m51.json → { version, galaxy, look }
dispatch(documentLoaded(document));

// Every frame, app and workbench alike: run the one chosen model.
const { ready, pending } = rigs[look.model].sync(galaxy, look);
if (ready) rigs[look.model].passes(ready, view).forEach(encode); // M51 appears once dust AND light are done

// Drag "Bulge size". One number changes; dust and light textures are reused; the new bulge shows this frame.
dispatch(galaxyEdited(GALAXY_MEASURES['bulge.radius'].write(galaxy, 1.4))); // → galaxy.bulge.radius

// Drag an arm node. One curve changes and its line moves now. bendMaps sees arms ≠ maps.curves, moves the
// pictures, the network redraws the dust, and dust and light swap in together.
dispatch(galaxyEdited(moveArmNode(galaxy, { curve: 0, node: 40 }, { angle, radius }))); // → galaxy.arms
```

## 1. What a galaxy is

`src/@types/galaxy/`, one type per file. Lengths are in outer radii unless the name says otherwise, angles in radians.
Nothing is optional.

```ts
type Galaxy = {
  readonly id: string;
  readonly name: string;
  readonly hubbleType: string; // as published, or as invented; shown, never read by a drawing step
  readonly seed: number; // of all made-up detail
  readonly radiusKpc: number; // the one real size; every other length is a share of it
  readonly disc: GalaxyDisc;
  readonly bulge: GalaxyBulge; // light 0 = none
  readonly bar: GalaxyBar; // light 0 = none
  readonly halo: GalaxyHalo; // light 0 = none
  readonly arms: readonly GalaxyCurve[]; // arms, spurs, filaments, bar lanes: angle, radius, width, contrast
  readonly dust: GalaxyDust;
  readonly maps: GalaxyMaps; // shapes only, see the rule below
  /** Where each value came from. */
  readonly sources: Readonly<Record<GalaxyValueName, GalaxySource>>;
};
/** 'radiusKpc', 'disc.height', 'dust.meanAv', 'maps.dust', …: derived from the type, one per value. */
type GalaxyValueName = 'radiusKpc' | `disc.${keyof GalaxyDisc}` | `bulge.${keyof GalaxyBulge}` /* … */;
type GalaxySource = {
  readonly kind: 'measured' | 'published' | 'typical' | 'invented' | 'edited';
  readonly from: string; // image, paper or tool
};

/** `light` is a part's own light, 1 = the whole Milky Way's. `gr` is a part's dust-free mean colour. */
type GalaxyDisc = {
  readonly light: number;
  readonly youngShare: number; // of the disc's light
  readonly lineShare: number; // H-alpha, of the disc's light
  readonly gr: number;
  readonly height: number;
  readonly warp: { readonly height: number; readonly start: number; readonly twist: number };
};
type GalaxyBulge = {
  readonly light: number;
  readonly radius: number; // half of its light, seen face-on
  readonly flattening: number;
  readonly gr: number;
  readonly shells: readonly { readonly sigma: number; readonly share: number; readonly gr: number }[]; // shape
};
type GalaxyBar = {
  readonly light: number;
  readonly length: number; readonly width: number; readonly height: number;
  readonly angle: number; // atan2(z, x)
  readonly gr: number;
  readonly blobs: readonly GalaxyBarBlob[]; // shape
};
/** The faint round envelope, 2 to 3% of the light: typical for the type, nobody edits it. */
type GalaxyHalo = { readonly light: number; readonly radius: number; readonly flattening: number };
type GalaxyDust = {
  readonly meanAv: number; // face-on, magnitudes
  readonly height: number;
  readonly rV: number;
};
/** The DISC's light and dust. The bulge's and bar's light has been taken out, always. */
type GalaxyMaps = {
  readonly dust: GalaxyMap;
  readonly old: GalaxyMap;
  readonly young: GalaxyMap;
  readonly lineLight: GalaxyMap;
  readonly colour: GalaxyMap;
  readonly regions: readonly GalaxyHiiRegion[]; // bright HII regions: place, share of the line light, size in pc
  readonly edge: { readonly radius: number; readonly beyond: 'fades' | 'continues' }; // where the light was measured to
  readonly curves: readonly GalaxyCurve[]; // the arms as they lie in these maps
};
type GalaxyMap = { readonly grid: GalaxyMapGrid; readonly bytes: string }; // base64
type GalaxyMapGrid =
  | { readonly kind: 'polar'; readonly columns: number; readonly rings: number; readonly rMin: number }
  | { readonly kind: 'square'; readonly size: number }; // no centre: irregulars
```

### The rule: pictures are made from the structure

Ruled by the owner on 2026-12-22, for invented and real galaxies alike: arms are drawn, a crude picture is painted from them, and a trained
network turns it into the detailed one. Nothing is bent and no galaxy borrows another's picture.

```
structure (arms, centre) + sizes + seed ──► crude old, young, dust ──► network ──► maps
```

- `mapsForArms` is the one place maps are made. Until the generator passes its test it bends the stored maps there; swapping it changes no caller.
- A real galaxy keeps its measured pictures as the thing to compare with and to train on. It is drawn from its structure once the result is
  clearly recognisable as that galaxy: highest match among all measured galaxies, a blind judge, then the owner.
- `structure` is one type for the document and the trace tool: `{ arms, centre? }`, `centre` being at most two outlines. A round one is the
  bulge, an elongated one the bar; the kind is read from the shape and never stored.
- `maps.curves` goes when bending goes: it only says where the arms lay in a stored picture.

### The rule: a shape carries no amount

**Reading a shape takes its mean out.** Over the disc's area, dust and light maps read as mean 1 and colour as mean 0; shells and blobs read as
total 1 and size 1. So a shape cannot hold an amount, and nothing has to keep two numbers in step:

```ts
young light at a cell = disc.light * disc.youngShare * maps.young;       old = disc.light * (1 - disc.youngShare) * maps.old
colour at a cell      = disc.gr + maps.colour;                            dust = dust.meanAv * maps.dust
```

What a shape implies is **read, not stored**: scale length, extent of the light, arm pitch, bulge share. Young share says where the light
is, not its colour: the old stars take the tint that keeps the cell's colour, as today. Arms are the one thing in both a shape and a
value, on purpose: `maps.curves` is where the pictures have them, `arms` where they should be. `bendMaps` closes the gap and keeps
every ring's mean, so arms cannot change the radial profile or the amounts.

What else the types settle:

- **Each part carries its own light**, not a share of a total: today a brighter bulge dims the disc. `luminosity`, `fluxScale` and the light table per type go.
- **The disc's flare radius is a constant** (0.153, today's Milky Way): nobody measures or edits it. A map's grid is its own: no slider moves it.
- **Bytes are base64 text** in file, store and worker message: plain data (`intent.md`), compared by content. The Milky Way's maps drop from 627 KB of
  JSON to about 80 KB.
- **No galaxy is a special case.** An elliptical has disc light 0, mostly no dust, and flat maps; an irregular square maps and bulge light 0; a lenticular smooth
  maps and no curves.
- **One frame**: disc plane x right, z down in the image, pole +y. Placement is the app's matrix. The shipped recipe is mirrored against this frame, so its
  adapter carries that mirror. Shaders keep today's unit (1 = 1 666.7 pc); `unitsOfKpc` is its one home.

| Origin | Who makes the `Galaxy` | When |
| --- | --- | --- |
| Measured, photo | `assembleGalaxy`, from measurement files; the photo matcher writes such files | build time, on match |
| Invented | `inventGalaxy(type, seed, library)`: new curves, then maps made from them (bent donor maps until the generator is in), or the S0 / irregular layout | on click, in a worker |
| Edited | `editGalaxy(galaxy, name, value)`: sets the value and its source `edited` together | on drag |

## 2. Sliders: each edits one value

A slider is a row that reads and writes the galaxy. `write: null` means shown, not editable.

```ts
type GalaxyMeasure = {
  readonly unit: 'kpc' | '°' | '%' | 'mag' | '× Milky Way' | 'arms' | 'ratio';
  readonly read: (galaxy: Galaxy) => number | null; // in that unit; null = nothing there (pitch without arms), row hidden
  readonly write: ((galaxy: Galaxy, value: number) => Galaxy) | null;
};
const GALAXY_MEASURES: Readonly<Record<GalaxyMeasureName, GalaxyMeasure>>; // radiusKpc, disc.height, arms.pitch, …
const SHAPE_DISTRIBUTIONS; // landed: per ShapeGroup, keyed by the same names, in the same units; a slider prints pc below 1 kpc
```

**Distributions** (landed) use the same names (`'bulge.radius'`, `'arms.pitch'`) and the row's unit, so the band behind a slider needs no
conversion. `SHAPE_UNITS` stays only inside `fieldParamsOf`. Bands without a slider (scale length, bulge share) show beside the read-out. Randomize draws one number per name,
with the measured correlations, and hands them to `inventGalaxy`. One test covers the
table: `read(write(g, v))` is `v`, and only the named value and its source differ.

**Map**

| Slider | Edits | Moves | Stays |
| --- | --- | --- | --- |
| Size (kpc) | `radiusKpc` | everything scales; clouds keep their size in parsecs, so more fit | all shares, total light, mean dust |
| Disc thickness (pc) | `disc.height` | stars up and down | dust layer, plan view |
| Young stars (%) | `disc.youngShare` | light from the smooth map to arms and knots | disc light, colour, H-alpha |
| Glowing gas (%) | `disc.lineShare` | H-alpha brightness | starlight |
| Disc colour (g-r) | `disc.gr` | every disc cell by the same step | colour differences, bulge, bar |
| Warp (°), warp twist (°) | `disc.warp.height`, `.twist` | outer disc, stars and dust | everything inside `warp.start` |
| Bulge light, size (kpc), height | `bulge.light`, `.radius`, `.flattening` | the bulge | disc, bar, dust |
| Bar light, length, width, thickness, angle | `bar.light`, `.length`, `.width`, `.height`, `.angle` | the bar | arms, lanes, disc |
| Bulge colour, bar colour (g-r) | `bulge.gr`, `bar.gr` | that body | the other, the disc |
| Arm pitch (°), strength, width | `arms` | arms in light and dust | ring means, total light and dust, bulge, bar |
| Arm count | `arms`: one added between the others, or the faintest removed | arms, and the pictures made from them | sizes, amounts, colours, bulge, bar |
| Dust amount (A_V) | `dust.meanAv` | darkness | pattern, thickness |
| Dust thickness (pc) | `dust.height` | dust up and down | cloud size in plan, stars |
| Dust greyness (R_V) | `dust.rV` | colour of the lanes | darkness |
| Reseed | `seed` | made-up detail | everything measured |
| Fine detail, cloud contrast, network, sharpen, near clouds | `look.map.*` | how dust is finished | the galaxy, mean dust |
| Performance | `look.map.quality.*` | sharpness, cost | the galaxy |

Overlay handles write the same values: an arm node `arms`, the bar's end `bar.length` and `.angle`, the bulge ring `bulge.radius`.

**Every model**: exposure, bloom, threshold, tone mapping and colour strength edit `view.*`. **Field and Sprites**: size, thickness, warp, bulge
size, bar length and young stars are the rows above; every other slider edits `look.field.*`, `look.sprites.*` or their shared `look.recipe`, and
moves only those models. With a `curves` recipe the arm rows apply too. A panel lists only rows its model reads. Fade, compare and debug panels edit workbench state, never the galaxy.

**Dropped, no clean place** in Map: outer cut-off, disc scale length, arm start, arm length variation, clumpiness, waviness, asymmetry, bulge falloff
(all sit in the shapes; drag nodes instead); galaxy brightness (exposure does it); dust reddening (R_V does it);
centre warmth (now two colours); saturation (colour strength does it).
No slider either: `disc.light`, `warp.start` and the shapes themselves, which are measured or invented.

**Arm sliders read and write the curves**, so a dragged node and a dragged slider end in the same place. Pitch stops where the bent maps start to smear
(1.5x the winding they were made with, and 3°; with generated maps only the 3° stays) and strength at 5%, so those drags can be dragged back; removed arms return by undo or reset. The alternative, base curves plus stored knobs, returns to neutral exactly
but gives the arms two homes. Recommended: curves only.

## 3. How it is drawn

```ts
type GalaxyLooks = { readonly map: MapLook; readonly field: FieldLook; readonly sprites: SpritesLook };
type GalaxyModelName = keyof GalaxyLooks;
type GalaxyLook = { readonly model: GalaxyModelName; readonly recipe: OldModelRecipe } & GalaxyLooks;
type MapLook = { readonly dustContrast: number; readonly dustDetail: number; readonly network: boolean; readonly quality: MapQuality };
type GalaxyDocument = { readonly version: 6; readonly galaxy: Galaxy; readonly look: GalaxyLook };
type GalaxyView = { readonly camera: OrbitPose; readonly exposure: number; readonly colourStrength: number; readonly overlays: GalaxyOverlays };
```

`quality` holds the screen divisors and the texture sizes of the maps (the resolution sliders), so a set owns its sizes.
Switching back to a model finds its settings. `colourStrength` is the film's existing dial, the only one. `GalaxyView` is how a host hands
these over; in the app the camera and film settings own them.

One table, one row per model. The host runs exactly one row. Until step 8 brings the workbench's own sprite pipelines in, the table has
the two field models and is called `FIELD_MODELS`:

```ts
// each row opens on first use: (gpu) => Promise<rig>
const GALAXY_MODELS: { readonly [N in GalaxyModelName]: (gpu: GalaxyGpu) => Promise<GalaxyModelRig<N>> } = { map, field, sprites };

type GalaxyModelRig<N extends GalaxyModelName> = {
  readonly sync: (galaxy: Galaxy, look: GalaxyLook) => GalaxySetState<N>; // starts work; { ready: set | null, pending }
  readonly passes: (set: GalaxySet<N>, view: GalaxyFrameView) => readonly GalaxyPass[];
  readonly release: () => void;
};
type GalaxyPass = { readonly name: string; readonly target: GalaxyTargetId; readonly encode: (encoder: GPUCommandEncoder) => void };
```

```ts
// before
if (dust) dispatchDustNetWrite(…) else dispatchIsmMapFluid(…)           // stage row 1, and every row after it asks again
const guide = lightGuideFor(tuning); arms.enabled = !guide && …
// after
GALAXY_MODELS[look.model]
```

- **Hidden means not run**, so timings list only the drawn model.
- **Panels follow the same key**: `MODEL_PANELS: Record<GalaxyModelName, …>` holds each model's header facts, slider names and performance sliders.
- **Shared drawing stays shared**: dust slices, splat and glow renderers, targets, composite. They take values and never ask which model called.
- The stage table, `createDerived`, asset slots and the worker pool stay. The table splits by model.

### The Map model's steps

Each step takes only the inputs named here. That list is its cache key.

| Step | Inputs | Where |
| --- | --- | --- |
| `bendMaps` | maps, arms | worker |
| `dustNetInputs` | dust map, curves, seed, radiusKpc | worker |
| dust column (network) | those inputs, `network` | GPU, over frames |
| finished column | column, contrast, detail | GPU |
| dust shape | column, radiusKpc (cloud size), dust height (vertical) | GPU |
| light pyramid | old, young, colour and H-alpha maps, `disc.youngShare`, `disc.gr` | worker, upload |
| knots and clusters | young and H-alpha maps, seed, radiusKpc | worker |
| disc and centre numbers | the rest of disc, dust (amount, height, R_V), bulge, bar | CPU |
| window, sharpen, march | the set, view | GPU, each frame |

### A set is swapped whole

```ts
// before: textures in slots, their radii in uniforms written from the newest sliders
writeIsmMapGrid(ism, gridOf(geometry)); fieldState.dustColumn.current
// after: one immutable value; uniforms are written from it
type MapSet = { readonly galaxy: Galaxy; readonly dust: { texture; grid }; readonly shape; readonly light: { pyramid; grid }; readonly numbers };
```

One rule for loads and drags alike: **draw the last complete set; finish the work that was started; then start the newest
request.** Steps whose inputs did not change are already done, so a bulge drag on a settled galaxy completes in the same frame and an arm drag
completes when the network has run (reported as about half a second; not measured here). There is no "same galaxy, stand in" test.

While an arm is dragged its line moves at once and the picture follows in steps (recommended). A coarse picture at once would need a second
quality of set and a visible change on release. Price of the rule: old and new textures coexist while a set builds; measure that in step 3.

### Field and Sprites on the same galaxy

Both keep their code and their look. One adapter feeds them: `fieldParamsOf(galaxy, look.recipe): GalaxyParams`.

`recipe` (`arms: 'curves' | SpiralRecipe`, bulge falloff, asymmetry, metallicity, disc scale length) replaces the earlier `fieldArms` and **stays in `look`**:
it is how the old generators paint, Map never reads it, and inside `Galaxy` it would be a second home for the arms.

The app's shipped Milky Way is a document with `model: 'field'` and today's spiral recipe; its `arms` are sampled from that recipe when the document
is made. A test pins `fieldParamsOf(shipped)` to today's `MILKY_WAY_GALAXY_PARAMS`, value for value, so its pixels cannot move. Only these two models
read `GalaxyDescription`, the pattern, the fluid and the clouds, so each can later be deleted as a folder plus one row.

## 4. The preset file

A preset **is** a `GalaxyDocument` with an optional `view`. One parser, `parseGalaxyDocument`, in `src/`, for app and workbench.

```
data/raw/galaxy-dust/<id>/measured/
  extent.json   photoLight.json   centre.json   dustMap.json   trace.json   lineLight.json   warp.json
        each: { [value name]: { value, source } }      one file per tool, and no tool writes another's
                          │
              assembleGalaxy <id>    the only writer of a preset
                          ▼  per value: measured → else published (seed) → else typical for the type
              documents/<id>.json
```

- The assembler prints every value that is `typical`, warns when type and measured centre disagree ("Sc" with a bar), and refuses a galaxy without a name
  or type, or with two measurements of one value.
- Maps stay inside the one JSON: a separate `.bin` saves a quarter in size and adds a second thing to keep in step.
- Donors are the same documents; `galaxyDonors.bin` becomes a packed copy, so a new measured galaxy is a new donor.

**Today's files**: measured presets are re-assembled, not converted. Shipped and own saved presets go once through
`convertGalaxyPresets`, which is deleted after the run together with both migrators.

**View links** carry `{ preset, contentHash, edits, view }`, where `edits` is the difference between two documents. They know no slider by name.

## 5. App and workbench

```
                 ┌ app: settings.milkyWay { enabled, labelEnabled, look }, document = asset ┐
GalaxyDocument ──┤                                                                          ├─► GalaxyHost ─► passes
                 └ workbench: one `document` slice, one `view` slice, one `ui` slice         ┘
```

- In the app the document gives `look` its starting value; from then on the setting is its one home.
- `GalaxyHost` is today's shared field host with the model table in it. Loading is one action; reset loads the same document again.
- The workbench adds panels, camera, debug views and compare, and owns no drawing code. Fades, placement and picking stay in the app's Layer.

## 6. What goes

**~1 750 lines deleted** (counted where exact): migrators and key lists 373, the workbench's copy of the cloud pipelines 412, the app-only loader, tuning host
and frame fix 95, model guessing 62, bridge diffing with the seven-step load ~500, second types and codecs for guides and donors ~300.
**~1 200 added** (estimate): types 150, measures 100, assembler 300, bend and arm operations 250, table and host 250, adapter and parser 150.

With the owner's word, later: **Sprites** ~3 600 source lines and ~900 of tests; **Field** ~11 000 and ~2 500. Not proposed now: Field draws the
shipped Milky Way.

## Ground preparation

The ideal diff: a new galaxy = its measurement files; a new model = one table row and one panel row; a new measured quantity = one value,
one tool's file and one step input. Today's code forces bolt-ons instead:

| Touchpoint | Today | Missing joint | Prep |
| --- | --- | --- | --- |
| Which model | half there: a `model` setting and per-model panels, pills and timings in the workbench; the engine still tests for guides | one `model` value down to the stage rows | P1 |
| New measured value | bolt-on: optional key + reset list + migrator | a `Galaxy` with every value | P2 |
| New writer | half there: `shape.json`, `warp.json`, `trace.json`, `lineLight.json`, each also copied into the shared preset | files for the maps, and an assembler as the only preset writer | P2 |
| New slider on a shape | bolt-on: a multiplier, plus the knob value "at which it draws as measured" | amounts apart from shapes, the measures table | P2 |
| New texture | bolt-on: its numbers go in separate uniforms, its size is a constant | the set | P3 |

Stage rows, slots, workers, renderers and curves already grow by adding.

P1 is the rest of the `model` value and Map's own stage rows (plan tasks 2, 3, 9), P2 the `Galaxy`, document and assembler (4, 5, 11 to 14), P3 the set (10).
They land as their own commits on the feature's branch, by the owner's ruling, before the switch-over (18 to 21).

Greenfield check: types derived from the owner's requirements alone, then compared, by the same author (no second agent allowed). `light` per part and
curves instead of knobs replace inherited shapes; the spiral recipe is a real constraint, a frozen look.

## 7. Order of work

"Same" means a bench render of the ten main presets, three poses each, before and after, with no pixel more than one 8-bit step apart unless the row says
otherwise, plus the shipped Milky Way in the app. Frame time is measured before and after steps 1, 3 and 8. Size in changed
lines, estimated: S ≤ 300, M ≤ 800, L more.

| # | Step | State | Check | Size | Needs |
| --- | --- | --- | --- | --- | --- |
| 0 | What was in flight: bulge radii, cloud size, grid radii, panels, spreads, warps, H-alpha, irregulars | **landed** | their own | | |
| 1 | `model` value; stage rows split by model; the model table | **workbench half landed** (choice, panels, pills, timings); engine half open | same | M | |
| 2 | `Galaxy` types; Map steps read a `Galaxy` made from today's settings by a temporary function | sizes drawn as measured **landed**; the dust's own radius open | same; the dust radius is its own commit, with new shots | L | 1 |
| 3 | `MapSet`, swapped whole | **partly landed**: model and dust column switch together; other textures are still overwritten in place | same at rest; a 60-frame bulge drag and a preset switch show no mixed frame | M | 2 |
| 4 | Measurement files, assembler, `parseGalaxyDocument`, invented galaxies as documents | **partly landed**: shape, warp, trace and H-alpha files | looked at one by one: values change on purpose | L | 2 types |
| 5 | Measures table, one document slice, one load action, `fieldParamsOf`, app on the same parser | `ui.loaded` **landed** | load B after editing A equals fresh B | L | 3, 4 |
| 6 | The look of invented S0, elliptical and irregular in Map; donors as packed documents | open | looked at | M | 5 |
| 7 | `bendMaps`, arm sliders, structure editor | the overlay to look at **landed**; [planned](../plans/2026-12-22-galaxy-curve-editor.md) | neutral edit returns the same bytes | L | first slice 3, the rest 5 |
| 8 | Shipped Milky Way as a document; Sprites in the table; delete the tool's cloud pipelines | open | pinned test; same in the app | M | 5 |
| 9 | View links on documents | open | link round trip equals the state | S | 5 |
| 10 | Delete dead types | | build and tests | S | all |

Changed while planning: `inventGalaxy` moved from step 6 to 4 and `fieldParamsOf` from step 8 to 5, because a store with one document needs both.
The measures table moved from step 2 to 5, to its first user. Steps 3 and 4 run in parallel, then 6, 7 and 8.

## 8. Risks

- **Two arms to four by bending does not work** (settled by the prototype's sheets). Changing the arm count therefore waits for the generator.
- **The generator may not reach the measured pictures' quality.** Then measured galaxies keep their pictures and bending, and only invented ones are generated.
- **Mixed drawing disappears.** A preset with mapped dust under Field's light needs light maps, from its photo or an invented disc.
- **Presets will look different after steps 2 and 4**, on purpose: real sizes and typical values replace the Milky Way's. Each needs a look.
- **Two sets in memory** on a phone; one-step byte rounding where build-time filling replaces the worker's floats.

## Decisions

Ruled by the owner on 2026-12-22.

1. **The three values** (`Galaxy`, `Look`, `View`) are the target.
2. **Arms: curves are the only truth.** Arm sliders read and write the curves.
3. **While dragging an arm** its line moves at once and the picture follows in steps; judged again once it works.
4. **Old saved presets** are converted once; versions 1 to 4 are no longer read after that.
5. **Sprites and Field** both stay for now. Sprites is ruled on after step 8; Field stays while it draws the app's Milky Way.
6. **Everything lands on the current branch**, not in PRs of its own (the recommendation was separate PRs). Changed on 2026-12-23 for the trace tool, which gets its own PR.
7. **All pictures are generated from drawn structure**, real galaxies included.
8. **Bar and bulge are one tool and one list**; the shape says which it is.
