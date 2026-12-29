# Orbit-trail fragment math — derivations

The reasoning behind `orbitTrail/conic.wesl` (which point of the orbit a pixel
is on) and `orbitTrail/fragment.wesl`, moved here under the project's comment
budget (`docs/superpowers/conventions/comments.md`).

## The curve is rooted at the point nearest the eye

With `E0` the eccentric anomaly of the orbit point nearest the eye
(`nearestOrbitAnomaly`) and `d = E − E0`, the orbit is

`point(d) = near + sin d · tangent − (1 − cos d) · radial`, `1 − cos d = 2 sin²(d/2)`

with `radial = cos E0 · A + sin E0 · B`, `tangent = cos E0 · B − sin E0 · A` and
`near = centre + radial`. All three are composed on the CPU in f64, in clip
space and in eye-relative km. f32 error then shrinks with `d`, given a sine that
does too: the GPU's `sin` has a fixed absolute error, so the shaders take every
sine of `d` from `sinExactNearZero` (`lib/math.wesl`). Rooted at the
ellipse centre instead, `centre + cos E · A` cancels to a tiny eye-relative
value and the noise shows near the eye.

The ribbon samples `d = r · sinh u` in equal steps of `u`, `r` being the nearest
distance over the semi-major axis: log-spaced near the eye, where the line turns
sharply on screen, and nearly uniform from far off.

## Forward evaluation from the ribbon's own d

The vertex stage takes the basis to homogeneous pixels, `h(d)`. The ribbon
interpolates the `d` of its samples, so a fragment starts at most about a
segment from the orbit point nearest its pixel and refines `d` in three steps,
each clamped to one segment, `sqrt(r² + d²) · du`. The pixel's distance to
`h.xy / h.z` at that `d` is the stroke distance, and `E = E0 + d` gives the
trail brightness and the gap's stretch.

## Why the step uses the homogeneous residual

Each step zeroes `g = h.xy − pixel · h.z` along the screen tangent. `g` is linear
in `d` along a straight 3D line, while the pixel position is projective there: a
Newton step in pixels did not converge in three steps on a stretch running from
near the eye into a sharp turn, and left a break in the line. The denominator is
floored at a fraction of `h.z · |dp/dd|`, because `dg · t` changes sign for a
pixel beyond the line's vanishing point.

## Why there is no inverse projection

Mapping a pixel back into the orbit plane needs the inverse of the plane-to-pixel
homography, which is near-singular with the eye in the orbit's plane, a common
pose (every arrival at the Moon). The back-projected point was then noise: dashed
lines, a trail crossing a disc, wrong occlusion and brightness.

## Why the forward Kepler map (M = E − e·sin E)

The trail fades with MEAN anomaly so the tail tracks the body's real
(equal-area) angular speed. `E` to `M` is Kepler's equation in the forward,
closed-form direction, with no root-find on the GPU.

## Why the off-stroke discard is a `discard`, not a zero write

A degenerate step can leave `d` non-finite, and an additive NaN write paints a
black smear. The keep-form `!(h.z > 0 && dist < halfWidthPx)` is true for NaN, so
it discards both the off-stroke pixels and any non-finite one.

## Why occlusion is an eye→point segment test against the opaque bodies

There is no body depth to test against. Bodies here are analytic spheres, and
the painter chain clears depth per row (spec §7.3), so by the time the trails
draw — after the `foreground:0 → hdr` composite, `HdrPhase 'post-foreground'`
— nothing of the bodies survives but their colour. The fragment therefore
re-derives its own orbit point `x` from the eye-relative 3D basis
(`eyeRelativeOrbitBasisKm`) and tests it against the frame's OPAQUE bodies as
spheres (`sceneOccluderSpheres`).

Opaque, not drawn: the set is the resolved scene bodies with a ground
`surface` (`sceneOccluderBodies` over `sceneBodyPresentation`: the resolved
planets and stars) and Earth — the bodies the `foreground:0` sphere layers
actually paint. A body in
the 1–3 px glint band is drawn, as an additive sprite, and occludes nothing.
Radii are `innerBoundRadiusM` (datum + min relief) — under-occluding is the
safe failure, so a trail only peeks through at the limb instead of vanishing
behind terrain that isn't there; an atmosphere, ring or lens quad is not
opaque.

The test is the SEGMENT eye→`x`, not the infinite ray: the closest-point
parameter is clamped to `[0, 1]`. That clamp is the whole near/far split — a
near-arc point's closest approach is `x` itself, outside every sphere it
passes in front of, while a far-arc point's lands mid-segment, inside the
sphere it hides behind. A body's own trail runs INTO its sphere, but stops
short of it: `bodyGap` fades it by the pixel's screen distance from the body's
centre, only where the pixel's orbit point is near the body in mean anomaly, so
the far side stays whole where it passes behind the body on screen.

Kilometres, because eye-relative Mpc magnitudes are denormal in f32 and some
GPUs flush them to zero (the same landmine that painted a black nadir disc).
The f32 error is sub-pixel at every distance the trails span: everything in
the test is eye-relative, so absolute error grows as `eps · |x|` while the
sphere radius it is compared against grows the same way — the ratio is `eps`
per radian of angular size, i.e. ~6e-8 rad, ~6e-5 px on a 1000-px viewport.
