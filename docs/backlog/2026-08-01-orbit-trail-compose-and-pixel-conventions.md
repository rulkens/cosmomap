# The orbit-trail ribbon measures pixels two ways

An entanglement-radar finding from the orbit-trail ribbon-impostor work
(2026-08-01), deliberately left unfixed: not a correctness bug today.

- `ribbon.wesl`'s `pixelBasis` produces **framebuffer** pixels: origin
  top-left, y down, what the fragment's `@builtin(position)` gives.
- `ribbon.wesl`'s `clipToPixel` produces **centre-origin, y-up** pixels.

The ribbon is correct only because every quantity the vertex stage derives from
those pixels is a _distance_ or a _perpendicular_, and the two conventions
differ by an isometry (translation + y-flip), which preserves both. As of
2026-08-01 that invariant is stated in a comment on `clipToPixel`; it is not
asserted anywhere.

The failure mode is a future change, not current code: introduce any
y-asymmetric quantity into the vertex stage — a directional cap, an anisotropic
width, a screen-space gradient, a dash phase keyed to screen position — and it
breaks silently, with a mirrored artifact that reads as a math error rather than
a convention mismatch.

Direction: make `clipToPixel` emit framebuffer pixels so both stages measure in
one space. Small diff, but it touches the sag/normal derivation that four
rounds of hardware regressions were fought over, so it wants its own commit and
its own hardware pass at the galactic-centre and solar-system poses.

## Why deferred rather than dropped

The subsystem absorbed five rounds of hardware fixes, and the ones that bit
hardest were exactly the places where separable concerns shared a formula.
