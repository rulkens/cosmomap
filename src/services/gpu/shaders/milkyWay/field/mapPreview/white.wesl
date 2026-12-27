// mapPreview/white.wesl — the value 99% of a map's lit area lies below, from a
// histogram of log bins: eight per octave from 2^-24.

const SHARE: f32 = 0.99;
const BINS: u32 = 320u;
const PER_OCTAVE: f32 = 8.0;
const LOWEST: f32 = -24.0;
// The coarse mip measured is the first no wider than this.
const MEASURED_SIDE: u32 = 256u;

var<private> counts: array<u32, BINS>;
var<private> lit: u32;

fn countTexel(value: f32) {
  if (value > 0.0) {
    let bin = u32(clamp((log2(value) - LOWEST) * PER_OCTAVE, 0.0, f32(BINS - 1u)));
    counts[bin] += 1u;
    lit += 1u;
  }
}

fn whiteLevel() -> f32 {
  let wanted = u32(ceil(SHARE * f32(lit)));
  var seen = 0u;
  for (var bin = 0u; bin < BINS; bin++) {
    seen += counts[bin];
    if (lit > 0u && seen >= wanted) {
      return exp2(f32(bin + 1u) / PER_OCTAVE + LOWEST);
    }
  }
  return 1.0;
}
