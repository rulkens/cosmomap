// milkyWay/field/dustWindowCode.wesl — how a window texel holds its density:
// column share per H of height (relative to the annulus mean column), square-root
// coded so an 8-bit channel keeps the thin parts.

const DENSITY_MAX: f32 = 64.0;

fn encodeDensity(density: f32) -> f32 {
  return sqrt(clamp(density / DENSITY_MAX, 0.0, 1.0));
}

fn decodeDensity(code: f32) -> f32 {
  return code * code * DENSITY_MAX;
}
