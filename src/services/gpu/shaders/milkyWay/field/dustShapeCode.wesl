// milkyWay/field/dustShapeCode.wesl — how the shape volume holds a column: the
// cumulative fraction of its dust by height, layer k at heights k (r) and k+1 (g),
// in half floats. Those are fine near 0 and coarse near 1, and a grazing ray runs
// ~100 H through a level, so the upper layers hold the fraction less one: both
// tails stay fine, and filtering, mips and mixing are linear either way.

// The volume's span either side of the mid-plane in H (512 of 125 recipe pc), and
// the height steps across it.
const SPAN: f32 = 4.096;
const STEPS: f32 = 32.0;
const UPPER_LAYERS: u32 = 16u;

// What a layer's stored values are short of the fraction.
fn layerShort(layer: u32) -> f32 {
  return select(0.0, 1.0, layer >= UPPER_LAYERS);
}

// The share of the column between two heights (in H), filtered over the ellipse
// 'major', 'minor' (in uv). The one read of the volume by height: the ones are
// taken apart from the stored values, so neither tail loses precision.
fn shapeShare(
  shape: texture_2d_array<f32>,
  smp: sampler,
  uv: vec2<f32>,
  low: f32,
  high: f32,
  major: vec2<f32>,
  minor: vec2<f32>,
) -> f32 {
  let levels = clamp(vec2<f32>(low, high) / (2.0 * SPAN) + 0.5, vec2<f32>(0.0), vec2<f32>(1.0)) * STEPS;
  let layers = min(vec2<u32>(levels), vec2<u32>(u32(STEPS) - 1u));
  let blend = levels - vec2<f32>(layers);
  let lower = textureSampleGrad(shape, smp, uv, layers.x, major, minor).rg;
  let upper = textureSampleGrad(shape, smp, uv, layers.y, major, minor).rg;
  return mix(upper.r, upper.g, blend.y) - mix(lower.r, lower.g, blend.x)
    + (layerShort(layers.y) - layerShort(layers.x));
}
