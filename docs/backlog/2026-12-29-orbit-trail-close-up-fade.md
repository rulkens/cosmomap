# A body's own orbit trail fades out close to it

**Why.** Close to a planet its own trail breaks: stray dashes across the disc, a line that starts in
mid-space, pieces missing. The owner wants it faded out before that happens (approved 2026-12-29,
as a follow-up to #1309).

**Measured** (circling each body, 1600×900, dpr 1):

| Body | Camera distance | Distance / semi-major axis | Own trail |
| --- | --- | --- | --- |
| Earth | 27,600 km (2 widths) | 1.8e-4 | breaks |
| Earth | 96,000 km (7.5 widths) | 6.4e-4 | clean |
| Neptune | 371,000 km (7.5 widths) | 8e-5 | breaks |
| Pluto | 17,900 km (7.5 widths) | 3e-6 | breaks, or gone from some angles |

Planet widths do not predict it; the distance relative to the orbit's size does. f32 precision in the
fragment's back-projection is the suspect, not proven.

**Approach.** In `visibleOrbitTrails`, multiply a trail's `fade` by a smoothstep of the eye-to-body
distance over the semi-major axis: 0 at about 3e-4, 1 at about 6e-4. The draw and the pick both read
that list, so a faded trail also takes no clicks. Moon trails have orbits small enough never to
reach the band. Tune both numbers live, on Jupiter too: it fades latest in planet widths (3.5 to 1.5).

**Accepted cost.** A planet you have just flown to shows no trail of its own until you zoom out; its
moons' trails and the other planets' trails stay.

**Not covered.** Dashes in other planets' edge-on trails:
[residual speckle](2026-07-18-orbit-trail-residual-speckle.md).
