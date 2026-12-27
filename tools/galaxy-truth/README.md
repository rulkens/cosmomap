# Galaxy truth sets

Human labels on real galaxies, to train and test the arm tracer and the type finder.

- **Arms:** Galaxy Zoo: 3D volunteer outlines on SDSS images of MaNGA galaxies, turned into `GalaxyTracedCurve[]`
  in the deprojected disc plane (axis ratio and PA from NSA; radius 1 = min(2.5 x Petrosian half-light, 30")).
- **Types:** EFIGI expert types with Legacy Surveys cutouts.

```bash
uv run --script tools/galaxy-truth/fetchGalaxyTruth.py data/seeds/galaxy_truth.seed.json data/raw/galaxy-truth
uv run --script tools/galaxy-truth/buildGalaxyTruth.py data/seeds/galaxy_truth.seed.json data/raw/galaxy-truth
```

About 450 MB of downloads; output in `data/raw/galaxy-truth/truth/`, split by id hash into 60% train, 20% tune and
20% `heldout/`, which only a scorer reads.

## Trust

Two disjoint halves of the volunteers agree on 80% of centre-line length in `clear` galaxies (64% in `usable`), to
about 0.02 disc radii, and on width to about 23%. Width is the _outlined_ width, a median 1.3 x the image's light FWHM.
How width varies along one arm is weak truth (correlation about 0.33 between halves). Volunteers skip faint arms.
