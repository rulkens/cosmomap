# Planet axes guide

Shows a planet's tilt while you point at it: a line through both poles, fading out into space at each
end. Approved by the owner 2026-12-29 from a short design in chat and steered in the running app the
same day; this file is both the design record and the plan.

## Design

- **Owner:** the `body` Layer, concern module `src/layers/body/poleAxes/`. No switch, no rail row and no
  setting: it is hover behaviour.
- **When:** the body under the pointer, and the body being dragged. In over 300 ms, out over 500 ms, each
  body on its own ramp, so moving between planets crossfades.
- **Drag:** a drag clears `selection.hover` on purpose (the hover card must not linger), so the dragged
  body is kept in `selection.held` until release. A mouse release then picks hover again where it rests.
- **Line:** one straight segment per body, tip to tip through its centre. Each tip is 2 datum radii
  from the centre. Brightness is full up to 1 radius (the pole) and falls to 0 at the tip.
- **Occlusion:** `lib/trailOcclusion.wesl`, as the orbit trails: the body hides the inside and the far
  part by its analytic sphere, or by the sampled depth when it is a shape model.
- **Rings:** they write no depth, so the line dims itself where the eye sees it through them, by the
  strip's optical depth along the view. `lib/ringStrip.wesl` holds the one ring crossing, shared with the
  atmosphere shell and the planet's ring shadow.
- **Bodies:** every `BODY_BODY_ROWS` row on an `orbit` position with a pole (`iau-pole` or
  `tidallyLocked`). The pole is column 3 (+Z) of the live `BodyState.orientation`.
- **Size:** in with the body's apparent datum diameter, 12 px → 24 px; out again as the body fills the
  view, on the selection ring's band (`overflowFade`).
- **Look:** stroke width as the sampled trails, tint = the body's orbit colour, additive.

**Approaches considered**

| Approach | Verdict |
| --- | --- |
| Module in the `body` Layer | Picked: poles, live spin and the orbit lines are there |
| Own Layer | No data of its own; it would only read the body Layer's |
| Core's sampled-trail renderer | Worker-built geometry and a fade around one point; needs bending |
| All axes at once behind a rail switch | Built first, then dropped by the owner for hover only |
| Drawing the axis before the rings | The near half must stay in front of them |

**Known limits (accepted):** no north mark, so Venus (177°) looks almost upright; touch has no hover, so
phones never show it; orbit lines still draw over Saturn's rings.

## Ground preparation

None needed up front: the Layer contract takes a new pass and planner as data, and the line and occlusion
shaders are shared libs. The ring lookup had two copies; they were merged before the axis used it
(`refactor(body): one ring-strip lookup and slab law`).

## Tasks

### Task 1: The switch

**Files:** `src/layers/body/@types/PoleAxesSettings.d.ts`, `src/layers/body/state/poleAxes/{initialState,selectors,slice}.ts`
(create, mirroring `state/orbitTrails/`), `src/layers/body/state/slices.ts`, `src/layers/body/visibility.ts`,
`src/layers/body/layer.ts`, `src/components/icons/PlanetAxisIcon/PlanetAxisIcon.tsx` (create, mirroring
`PlanetOrbitIcon`), `packages/website/src/data/docsSettings.ts`, `tests/state/settings/makeSettingsFixture.ts`

- `PoleAxesSettings = { enabled: boolean }`, initial `false`; action `setPoleAxesEnabled`.
- Show entry `{ key: 'poleAxes', bands: { foreground: SOLAR_SYSTEM_TRAIL_RECEDE } }`, straight after `orbitTrails`.
- Rail row `{ toggle: 'poleAxes', title: 'Planet axes', Icon: PlanetAxisIcon }`, straight after "Planet orbits".
- Icon: a planet disc with a tilted line through it, broken where the disc covers it.
- Docs row after "Planet orbits": `Shows the line through the north and south pole of each planet, moon and
  small body, so you can see how far it is tilted. It fades out on both sides.`, first `OFF`, state `poleAxes.enabled`.

- [x] Implement; no new test (existing registry tests cover it).
- [x] `npm test -- appLayerRows docsReference slices` green; commit.

### Task 2: The records

**Files:** `src/layers/body/poleAxes/@types/PoleAxis.d.ts`, `.../@types/PoleAxisRow.d.ts`, `.../data/poleAxisRows.constants.ts`,
`.../data/poleAxis.constants.ts`-style constants files, `.../present/poleAxesOf.ts`,
`tests/layers/body/poleAxes/present/poleAxesOf.test.ts`

**review: yes**

```ts
export type PoleAxisRow = {
  readonly id: SceneBodyId;
  readonly radiusM: number; // datum
  readonly color: Vec3; // the type OrbitalElements.color has
};

/** One drawn axis: both tips relative to the eye, Mpc. */
export type PoleAxis = {
  readonly southRelEyeMpc: Vec3;
  readonly northRelEyeMpc: Vec3;
  readonly color: Vec3;
  readonly opacity: number; // the size fade only
};

poleAxesOf(input: {
  readonly states: ReadonlyMap<string, BodyState>;
  readonly eyeMpc: Readonly<Vec3>;
  readonly pxPerRad: number;
}): readonly PoleAxis[]
```

Subtract the eye in f64 before the tips are narrowed. Rows with opacity 0 are left out.

- [x] Test `earth's tips lie 2 radii from its centre along the celestial pole`: at J2000, north − south is
      4 × 6371-odd km long (Earth's datum) and points along +Z.
- [x] Test `uranus lies on its side`: the angle between its axis and its orbit normal at J2000 is
      97.8° or 82.2° within 1° (the published tilt; not computed with `rotationFromIau`).
- [x] Test `a body under the size gate has no axis`: from 1 AU away, Phobos is absent.
- [x] Implement; commit.

### Task 3: The renderer and pass

**Files:** `src/services/gpu/shaders/bodies/poleAxis/{io,vertex,fragment}.wesl`; `src/layers/body/poleAxes/@types/{PoleAxisDef,PoleAxisRenderer,…}.d.ts`,
`.../render/{poleAxisRenderer.ts,layouts/,pipelines/,draw/drawPoleAxes.ts}`, `.../passes/poleAxesPass.ts`;
`src/layers/body/{layer,create,destroy}.ts`, `src/layers/body/@types/BodyRuntime.d.ts`,
`src/data/rendering/frameSections.ts`, `src/@types/weslStructs.generated.d.ts` (`npm run wesl-types`)

**review: yes**

Instance input (offsets come from the generator): `south: vec3<f32>`, `north: vec3<f32>`, `color: vec3<f32>`,
`opacity: f32`. Uniforms at group 0 binding 2 (0-1 belong to `trailOcclusion`): `cam: CameraUniforms`, `widthPx: f32`.

- Vertex: `expandSegmentQuad`, z pinned mid-range as `sampledTrail/vertex.wesl`; varyings `relKm`, `side`
  (`@interpolate(linear)`), `along` (−1 south tip … +1 north tip, perspective-correct), `color × opacity`.
- Fragment: call `trailClearance` before any discard; `stroke` as `sampledTrail`;
  `fade = 1 − smoothstep(0.5, 1.0, abs(along))` (0.5 = the pole, since a tip is 2 radii out).
- Pass `pole-axes`, `fade: 'poleAxes'`, in the post-composite `(hdr, NEAR0)` line right after `'orbit-trails'`.
  `enabled` is false when `poleAxesOf` is empty. The vp is `near0OverlayVpF32(rebaseViewProj(view.slab.vp, view.camPos), near0OverlayClipScale(view.slab.near))`.

- [x] `npm run wesl-types`, implement, wire, commit.
- [x] `npm run typecheck:fast`, the touched tests, `relativeImportsResolve`, `rendererFileHoldsOnlyFactory`,
      `constantsFileSuffix`, `concernFolderShape`, `serviceFilePurity`, eslint + prettier green.

### Task 4: Steered in the running app

Task 1's switch and the "every axis at once" behaviour in tasks 2 and 3 were replaced here.

- [x] Hover only, with fades (`poleAxisFadePlanner`).
- [x] The axis stays while a planet is dragged (`selection.held`, hover picked again on release).
- [x] Saturn's rings dim the far half.
- [x] It fades out as the body fills the view.
- [x] The switch, its setting, icon and docs row are gone.

## Definition of Done

- [x] The line meets both poles, is hidden behind and inside the body, and fades to nothing at 2 radii
      (shots: Earth, Saturn, Uranus, Mars, Phobos).
- [x] Uranus's axis lies nearly in its orbit plane (test).
- [x] Hover and drag fade without a jump (brightness sampled with a real mouse on Saturn).
- [x] Saturn's globe, atmosphere and ring shadow are unchanged by the shared ring lookup (shots differ by
      at most 1/255).
- [x] The axis is gone once the body fills the view (test, and a zoom onto Earth).
- [x] CI is green on the final commit (the merge waits for it).

## Out of scope (deferred)

A north mark, an angle readout, an equator ring, axes for stars or the Milky Way, orbit lines behind
Saturn's rings. None is planned.
