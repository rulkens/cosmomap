# Galaxy dust fidelity plan

Spec: `docs/superpowers/specs/2026-12-22-galaxy-dust-fidelity-design.md`. Streams A, B and C own disjoint
files and run side by side; D follows A and B.

## Shared contracts

```ts
export type GalaxyDustColumnMap = {
  readonly az: number; readonly rings: number;
  readonly rMin: number; readonly rMax: number; // disc-plane radius, 1 = the disc's outer radius
  readonly column: Float32Array; // row-major ring*az + azIdx, mean 1 over the covered annulus
};
// in src/@types/galaxy/, one per file; the evaluated GalaxyStructureCurve is the structure model's
export type GalaxyTracedNode = {
  readonly angle: number;    // radians, unwrapped along the curve, disc plane
  readonly radius: number;   // 1 = the disc's outer radius
  readonly width: number;    // FWHM across the curve, same unit
  readonly contrast: number; // crest over local mean, minus 1
};
export type GalaxyTracedCurve = {
  readonly kind: 'arm' | 'spur' | 'filament';
  readonly parent: number | null;   // index of the arm a spur leaves
  readonly significance: number;    // 0..1, share of noise realisations it beats
  readonly nodes: readonly GalaxyTracedNode[];
};
```

### Task A1: structure tracer
**Files:** `tools/galaxy-renderer/src/matcher/` (new files), matching tests
- [ ] Synthetic benchmark with known truth, then the tracer, to the spec's acceptance numbers.

### Task A2: multi-scale score
**Files:** `tools/galaxy-renderer/src/matcher/` (new files), matching tests
- [ ] Bands, PDF and filament statistics; a reference scored against itself is perfect; halves give the floor.

### Task B1: map-read 3D dust layer
**Files:** `src/services/gpu/shaders/milkyWay/field/dustMap*`, `src/layers/milkyWay/field/`
**review: yes**
- [ ] Column bake with mips; layer integration into the four slices; a setting that selects splats or layer.
- [ ] Substituted-reference score, seven-pose timings, edge-on and in-disc shots.

### Task C1: galaxy dust database
**Files:** `tools/galaxy-dust/` (new), `tools/utils/io/rawDataRegistry.ts`, `data/seeds/galaxy_dust.seed.json`
- [ ] Sources, licences, fetcher, extraction, deprojection; at least eight galaxies, two of them held out.

### Task E1: galaxy structure data model
**Files:** `docs/superpowers/specs/2026-12-22-galaxy-structure-model-design.md` (new)
- [ ] Consumer inventory, target model, migration order; the code tasks are added here once it is reviewed.

### Task D1: generate from a structure description
**Files:** `src/layers/milkyWay/field/ismMap/`, its shaders
**review: yes**
- [ ] Traced curves as forcing; sharper advection; fine filaments; tuned by the A2 score, checked on held-out galaxies.

### Task D2: workbench integration
**Files:** `tools/galaxy-renderer/src/ui/ComparePanel/`, `tools/galaxy-renderer/src/state/`
- [ ] Pick a galaxy or load an image: traced overlay, measured or generated dust, score per band.

## Definition of Done
- [ ] Every acceptance number in the spec is reported with its measured value, met or not.
- [ ] A contact sheet of reference, measured-map render and generated render for every database galaxy.
- [ ] Out of scope: push, merge, changing the app's default look.
