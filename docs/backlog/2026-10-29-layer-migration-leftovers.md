# What core still holds that Layers could own

**Readiness:** J2 `ready` (a pure move). Other J-items `needs-design` (each needs a consented
contract member). Surveyed at `742f6e21b`; J-items and S1 re-checked 2026-12-27.

**Answer.** About **800 lines can move with no contract change** (J2), and about **1k lines sit
behind missing joints**. About **13k lines (including ~6k WESL) stay in core for a legitimate
reason**: shared infrastructure or shaders by rule.

**Method.** An import graph over `src/`, `tools/` and `tests/`. Each core file got an _owner set_:
the Layers and core roots that reach it through core-only import chains. One Layer and no core root
means a pure-move candidate. Core-reached files were then swept by content keywords and per-kind
`switch`/`Record` tables. LOC is raw lines, excluding `.wesl` unless a row says otherwise.

## Summary table

| # | Item | Layer | Class | LOC | Blocker / joint |
|---|------|-------|-------|-----|-----------------|
| J2 | Galaxy card helpers and math behind `buildGalaxyInfo` | galaxyCatalog | MOVE-NOW | ~820 | none |
| J5 | `bodyFacts.generated` (card facts incl. `sgr-a-star`) | body, missions, blackHoles | NEEDS-JOINT | 529 | one table; `LayerBody` has no `facts`; core's `trailCentres` and `formatBodyMass` read it; `BodyDetailCard` is in the body Layer |
| J7 | Palette famous/alias/structure arms | galaxyCatalog, structure | NEEDS-JOINT | ~250 | `LayerSearchEntry` lacks thumbnail and description |
| J10 | Earth places palette (`earthPlaces`, flyTo action) | body | NEEDS-JOINT | ~140 | `LayerSearchEntry` is focus-only; second core reader `nearestEarthPlace` (sky view) |
| J12 | `starSphereRangeM` in core `deriveView` | starCatalog | NEEDS-JOINT | 38 | NEAR0 range is core-sized; no Layer range contribution |
| J13 | `bodySlabRosterIds` (which bodies draw on a slab) | body | NEEDS-JOINT | 14 | core assumes every planet or mesh body has a slab; per-body slab on `LayerBody` (backlog) |
| S1 | v2 analytic Milky Way field + `galaxyField` renderer | milkyWay | DONE | n/a | moved into `src/layers/milkyWay/field/` (#1099), drawn by default (#1227) |
| S2 | Tool-shared formats/registries (catalog, star, structure, filament, shell-mesh formats; body texture + surface-tile registries) | 9 Layers | DONE | n/a | the formats live in their Layers |
| S3 | Octree stack (`gpu/octree`, `services/octree`, `utils/octree`, `data/octree`, `@types/octree`) | starCatalog today | STAYS | ~2,600 | engine infrastructure; GLADE octree (#932) is not merged |
| S4 | `galaxyGenerator` v1 + `shared/` | milkyWay + tools | STAYS | ~2,140 | shared with `tools/galaxy-renderer`; v1 slated for deletion |
| S5 | Generic helpers whose only user today is one Layer | various | STAYS | ~2,200 | `utils/` convention |
| S6 | Shaders for Layer content | all | STAYS | ~6,000 WESL | README rule |
| S7 | Body infrastructure per spec §4, shared places, labels/markers/selection ring, tours, featured tabs, tier | shared | STAYS | n/a | shared by ≥2 Layers or engine infrastructure |
| S8 | Receding focus mode (`recedingFocusSubsystem`, was J6) | shared | STAYS | ~190 | generic over `RecedingFocusRow`; `structure` and `stellarStreams` supply `focusRegion` |

Totals: MOVE-NOW ~820 (J2). NEEDS-JOINT ~970. STAYS ~13,100 including ~6,000 WESL (S3 to S6 not
re-measured on 2026-12-27).

Known items, refined:

1. **Four core exhibits**: three moved to `compositions/exhibits/` (cross-Layer content); Observable Universe went with the horizon shell into the `cosmicHorizon` Layer.
2. **`near0SphereBodies`** filters through `bodySlabRosterIds` (`SCENE_PLANETS` + mesh bodies) (J13).
3. **blackHoles' "anchor" read** is a core _place_ (`galactic-centre`, shared with the S-stars, regions and Milky Way framing) and legitimately stays. The real content leak is the `sgr-a-star` row in `bodyFacts.generated` (J5). `sgrAStarMassSolar` has 3 readers, so it stays.

**Ruled 2026-10-29:** `tools/` may import a Layer's format and registry files.

## MOVE-NOW

### J2. Galaxy card helpers: 824 lines in 20 files
`buildGalaxyInfo` already lives in `src/layers/galaxyCatalog/records/present/`. Every file below is
read only by the galaxyCatalog Layer (or by another file in this list), checked with `git grep` over
`src/`, `tools/`, `packages/` and `tests/`. Tests move with them.

- `services/engine/helpers/famousDisplayName` 36.
- `utils/format/`: `formatMorphology` 43, `formatLookback` 17, `famousWikipediaTitle` 22.
- `utils/math/`: `iauName` 43, `iauRaDecSuffix` 77, `sdssExplorerUrl` 19, `sdssThumbnailUrl` 50,
  `sdssNavigateUrl` 28, `dssThumbnailUrl` 49, `aladinLiteUrl` 32, `nedNearPositionUrl` 32,
  `nedByNameUrl` 35, `galaxyThumbnailFovArcmin` 29, `lookbackTimeGyr` 40, `earthEraForLookback` 56,
  `hubbleVelocityKmS` 45, `cartesianToRaDecZ` 86, `formatRaSexagesimal` 43,
  `formatDecSexagesimal` 42.

The fact selectors in `state/engine/selectors.ts` stay: the palette and the remote read
`selectFamousGalaxiesMeta` too.

## NEEDS-JOINT: a contract member or seam is missing. Each one needs the user's yes.

### J5. `bodyFacts.generated`: 529
One table of card facts for 46 ids: planets, moons, craft and `sgr-a-star`. `BodyDetailCard` now
lives in the body Layer (`earthScenes`, `missions` and `probeSpheres` reuse it), and
`blackHoles/markers/ui/BlackHoleDetailCard` reads the table too. Core also reads it:
`data/bodies/trailCentres` takes `massKg` for the Hill radius, and `utils/format/formatBodyMass`
takes Earth's mass. **Joint:** per-row facts (`LayerBody.facts?`), or one generated facts file per
Layer. Either way the seed and generator split, and the core readers need another source.

### J7. Palette famous / alias / structure arms: ~250
`ScoredRow` kinds `famous` / `alias` / `structure` in `utils/palette/rankPaletteMatches` and
`CommandPalette/paletteRows` use thumbnails (`/images/famous/<id>.webp`, `structureShotUrl`),
description matching and capped lists. **Joint:** widen `LayerSearchEntry` (`thumbnail?`,
`description?`).

### J10. Earth places palette: ~140
`data/palette/earthPlaces` 141 + the `flyTo` palette action. `LayerSearchEntry.id` is a focus id
only. **Joint:** a search-entry action. `EARTH_PLACES` has a second core reader,
`utils/places/nearestEarthPlace`, which `placeLabel` uses for the sky view, so the data may have to
stay.

### J12. `starSphereRangeM` in core `deriveView`: 38
`deriveView` and `slabs` bracket the star-sphere range themselves. **Joint:** a Layer range
contribution to the NEAR0 row. This is small and may reasonably stay as slab infrastructure.

### J13. `bodySlabRosterIds`: 14 (known item 2)
The roster is derived from the Layers' body rows: `SCENE_PLANETS` is `APP_BODY_REGISTRY` filtered by
`isPlanetBody`. What remains is core's implicit rule that every planet or mesh body draws on a slab.
It breaks on a planet body without a slab row. Backlogged as `2026-10-28-per-body-slab-declaration.md`.

---

## STAYS: shared or infrastructure

- **S1. v2 analytic MW field.** Moved into `src/layers/milkyWay/field/` (#1099) and drawn by default (#1227).
- **S2. Tool-shared formats and registries.** Moved into their Layers. `scalarFieldPalettes` is in `packages/shared` (several readers) and `starPhotometryLut` is still in `src/data/starCatalog/`.
- **S3. Octree stack: ~2,600.** starCatalog is the only user. GLADE galaxy octree (#932) would add galaxyCatalog and is not merged.
- **S4. `galaxyGenerator` v1 + `shared/`: ~2,140.** Shared with `tools/galaxy-renderer`; v1 is slated for deletion.
- **S5. Generic helpers with one user today: ~2,200.** `utils/math/{cubeSphereMesh,annulusMesh,mortonDecode3,…}`, `utils/camera/{composeBodyMvp,camPosLocal,frustumPlanesFromViewProj,…}`, `rampLut`, `PaletteSelect`, `jsonFetcher`, `mulberry32`. They stay in `utils/` by convention.
- **S6. WESL for Layer content: ~6,000.** The README rule keeps shaders in `src/services/gpu/shaders/<family>/`.
- **S7. Shared and engine infrastructure.**
  - Spec §4 body infrastructure: the position solver, the body tables and fold, `bodyPickRenderer`, `meshBodyRenderer` (the one renderer core owns; each drawing Layer's mesh slots load into and clear from it through `deps.meshBodies`, and passes draw through it; mesh asset rows are declared by those Layers from `meshAssets.generated`), `orbitTrail*`, `bodyGlintRenderer` (4 Layers), the `satellite`/`meshBody` makers (2 Layers each), `sceneEarth`, `utils/scene/*`.
  - Shared places and constants: the `galactic-centre` place, `sgrAStarMassSolar`, `galacticCenter`.
  - Labels, marker lines, selection ring, debug lines.
  - Tours, `featuredTabs`, the tier slice, and `SettingsAction`, which names flow and galaxyCatalog actions for tour beats: cross-Layer editorial composition.
- **S8. Receding focus mode: ~190.** `subsystems/recedingFocusSubsystem` and its type. It is generic over `RecedingFocusRow`, and the `structure` and `stellarStreams` Layers both supply `focusRegion`, so it is shared core infrastructure.

## Quality debt noted in passing

- Layer-to-Layer `initialState` imports exist while the "Layer dependency DAG" item says a Layer may never import another; the rule and the code disagree and one needs a ruling.
- `src/utils/math/sdssName.ts` (82 lines) has no reader in `src/`, `tools/` or `packages/`, only its test and a convention debt list. Removable.
