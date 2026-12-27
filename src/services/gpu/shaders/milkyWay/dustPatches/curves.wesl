// milkyWay/dustPatches/curves.wesl — piecewise-linear curves through tables by r / R, held flat
// beyond their ends (np.interp).

// Between which two of `count` evenly spaced knots `place` (in knots from the first) lies, and how
// far along.
fn gridPlace(place: f32, count: u32) -> vec2f {
  let bounded = clamp(place, 0.0, f32(count - 1u));
  let low = min(floor(bounded), f32(count - 2u));
  return vec2f(low, bounded - low);
}

// Through a table at r / R = .05, .15 .. .95 and 1.
fn atCurve(radius: f32, table: array<f32, 11>) -> f32 {
  var values = table;
  if (radius >= 0.95) {
    return mix(values[9], values[10], min((radius - 0.95) / 0.05, 1.0));
  }
  let place = gridPlace(radius * 10.0 - 0.5, 10u);
  return mix(values[u32(place.x)], values[u32(place.x) + 1u], place.y);
}
