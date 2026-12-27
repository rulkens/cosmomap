// starColour.wesl — which stars the points are: the Gaia BP-RP of a star of a given
// luminosity, shifted so that their mean is the colour of the light they replace. From
// PARSEC 1.2S + COLIBRI isochrones (CMD 3.9, solar metallicity, Kroupa IMF, constant star
// formation; V for L, Gaia EDR3 for colour): young is under 500 Myr, old 0.5 to 10 Gyr.
// Without extinction: dust is per star.

import package::lib::starTint::starTint;

const LUMA: vec3<f32> = vec3<f32>(0.2126, 0.7152, 0.0722);
// Young stars' BP-RP by L in L_sun (V), in nodes a factor of 4 apart: eight equal shares
// by number each. From 480 up the red ones are the supergiants, a quarter of all.
const NODE_L: f32 = 60.0;
const YOUNG_BP_RP = array<f32, 40>(
  -0.18, -0.14, -0.12, -0.1, -0.08, -0.06, -0.03, 0.0,
  -0.29, -0.24, -0.2, -0.15, -0.1, -0.02, 1.13, 1.19,
  -0.41, -0.36, -0.31, -0.25, -0.18, 1.16, 1.32, 1.59,
  -0.47, -0.44, -0.38, -0.31, 0.63, 0.95, 1.63, 1.98,
  -0.48, -0.45, -0.38, 0.0, 0.1, 0.33, 1.36, 2.18);
// The mean of each node's tint at unit luminance (the test recomputes it).
const YOUNG_MEAN = array<vec3<f32>, 5>(
  vec3<f32>(0.919, 1.0, 1.234), vec3<f32>(0.953, 0.997, 1.168), vec3<f32>(0.986, 0.99, 1.141),
  vec3<f32>(1.023, 0.984, 1.092), vec3<f32>(1.012, 0.985, 1.111));
// Each node's share of blue stars, which alone carry the shift to the population's
// colour: the red ones keep their own.
const YOUNG_BLUE = array<f32, 5>(1.0, 0.739, 0.621, 0.539, 0.701);
// Red giants of the old disc, 30 to 120 L_sun: under that they never stand out, over it
// there are next to none (0.6 % as many as at 30 and up).
const OLD_BP_RP = array<f32, 8>(0.08, 0.34, 1.1, 1.13, 1.19, 1.23, 1.26, 1.45);
const OLD_MEAN: vec3<f32> = vec3<f32>(1.101, 0.987, 0.835);
// Their number per L_sun of old light, and dN/dL ~ exp(-L / scale) over the range.
const OLD_GIANTS: f32 = 6.85e-3;
const OLD_GIANT_MIN: f32 = 30.0;
const OLD_GIANT_MAX: f32 = 120.0;
const OLD_GIANT_SCALE: f32 = 21.0;
// Share of that exponential under the top of the range.
const OLD_GIANT_HELD: f32 = 1.0 - exp((OLD_GIANT_MIN - OLD_GIANT_MAX) / OLD_GIANT_SCALE);
// Clusters' integrated BP-RP, eight equal shares of their light.
const CLUSTER_BP_RP = array<f32, 8>(-0.29, 0.33, 0.39, 0.41, 0.42, 0.46, 0.5, 0.68);
const CLUSTER_MEAN: vec3<f32> = vec3<f32>(0.993, 1.001, 1.007);

fn unit(bpRp: f32) -> vec3<f32> {
  let tint = starTint(bpRp);
  return tint / dot(tint, LUMA);
}

// Where 'draw' falls between eight equal shares: the lower share and the way to the next.
fn share(draw: f32) -> vec2<f32> {
  let spot = clamp(8.0 * draw - 0.5, 0.0, 7.0);
  let low = min(floor(spot), 6.0);
  return vec2<f32>(low, spot - low);
}

// A young star of 'luminosity', at unit luminance, among a population of colour
// 'population' at unit luminance: draw.x picks its BP-RP, draw.y which of the two
// luminosity nodes about it, so that the mean stays exact between them.
fn youngStarColour(draw: vec2<f32>, luminosity: f32, population: vec3<f32>) -> vec3<f32> {
  let level = clamp(0.5 * log2(luminosity / NODE_L), 0.0, 4.0);
  let node = min(u32(level + draw.y), 4u);
  let spot = share(draw.x);
  let low = node * 8u + u32(spot.x);
  let bpRp = mix(YOUNG_BP_RP[low], YOUNG_BP_RP[low + 1u], spot.y);
  let blue = saturate((0.6 - bpRp) / 0.3);
  return unit(bpRp) + (population - YOUNG_MEAN[node]) * (blue / YOUNG_BLUE[node]);
}

fn oldStarColour(draw: f32) -> vec3<f32> {
  let spot = share(draw);
  return unit(mix(OLD_BP_RP[u32(spot.x)], OLD_BP_RP[u32(spot.x) + 1u], spot.y)) / OLD_MEAN;
}

fn clusterColour(draw: f32) -> vec3<f32> {
  let spot = share(draw);
  return unit(mix(CLUSTER_BP_RP[u32(spot.x)], CLUSTER_BP_RP[u32(spot.x) + 1u], spot.y)) / CLUSTER_MEAN;
}

// An old giant's luminosity from a uniform draw.
fn oldGiantLuminosity(draw: f32) -> f32 {
  return OLD_GIANT_MIN - OLD_GIANT_SCALE * log(1.0 - draw * OLD_GIANT_HELD);
}
