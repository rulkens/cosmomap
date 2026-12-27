// The disc's stars as statistics, shared by the composite (unresolved noise) and
// the point pass (clumps and single stars): both must draw the same line between
// them, or light is counted twice or lost. Luminosities in solar, lengths in pc.

import package::milkyWay::field::io::uniforms;

const PARSEC: f32 = 0.0006; // world units
// Solar luminosities per scene unit and pc^2: NGC 4254's map holds 2.05e9
// scene pc^2 and the galaxy shines ~3.5e10.
const LIGHT_PER_SCENE: f32 = 17.0;
// Fluctuation luminosities <L^2>/<L> in V, from the models of Raimondo et al. 2005
// (AJ 130, 2625; solar metallicity) weighted by their light at a constant star
// formation rate: 42 over ages 0.5-5 Gyr (M = +0.75), 2400 over 0-0.1 Gyr (-3.6).
const OLD_FLUCTUATION: f32 = 42.0;
// Young stars: dN/dL ~ L^-2 from 1 to L_MAX, whose <L^2>/<L> = L_MAX / ln L_MAX
// is the 2400. The point pass draws those over STAR_FAINT at the faintest.
const L_MAX: f32 = 2.5e4;
const STAR_FAINT: f32 = 30.0;
// A star stands out this many times its pixel's noise, and never under FLOOR of
// light per pc^2 of its pixel: below that the display holds it black.
const STAND_OUT: f32 = 3.0;
const FLOOR: f32 = 10.0;
// Exponential scale heights in pc: old thin disc (Bland-Hawthorn & Gerhard 2016,
// ARA&A 54, 529), OB stars (Reed 2000, AJ 120, 314), young open clusters
// (Cantat-Gaudin et al. 2020, A&A 640, A1).
const STAR_HEIGHT: f32 = 45.0;
const CLUMP_HEIGHT: f32 = 74.0;
// Share of the young light in bound clusters: Gamma, 0.1-0.3 of star formation
// in spirals (Adamo & Bastian 2018).
const CLUSTER_SHARE: f32 = 0.2;
// Their luminosities: dN/dL ~ L^-2 (Larsen 2002, AJ 124, 1393), M_V -5 to -10.
const CLUSTER_MIN: f32 = 1e4;
const CLUSTER_MAX: f32 = 1e6;
// Associations are one to a cell of this size, and are unresolved past CLUMP_GONE pc a pixel.
const CLUMP_CELL: f32 = 240.0;
const CLUMP_SIDE: f32 = 48.0; // cells a side of the window
const CLUMP_GONE: f32 = 80.0;
// Single stars: one candidate a cell, STAR_SIDE cells a side at each level, the
// cell twice as wide and the stars four times brighter a level up. A bright star
// shows from further off, so its window is the wider: level k holds STAR_FAINT
// 4^k to 4 times that, the last all brighter.
const STAR_CELL: f32 = 4.0;
const STAR_SIDE: f32 = 128.0;
const STAR_LEVELS: u32 = 5u;

// Where the windows of cells sit, the same in both passes.
struct StarView {
  // Under the eye, world x and z, the plan direction it looks, and how far off
  // along it the view meets the mid-plane.
  eye: vec2<f32>,
  ahead: vec2<f32>,
  reach: f32,
  // A pixel's size in pc there.
  pixel: f32,
}

// 'pixelTan': a pixel's height in view tangents.
fn starViewOf(pixelTan: f32) -> StarView {
  let eye = uniforms.eye.xyz;
  let fwd = uniforms.camFwd.xyz;
  let meets = min(max(-eye.y / min(fwd.y, -0.02), 0.01), 60.0);
  // From near the plane the look is far ahead, whatever its ray meets.
  let reach = min((abs(eye.y) + 0.2) / max(-fwd.y, 0.02), 60.0) * length(fwd.xz);
  return StarView(eye.xz, fwd.xz / max(length(fwd.xz), 1e-4), reach, meets * pixelTan / PARSEC);
}

// 1 inside a window 'side' world units a side, set ahead of the eye, 0 at its edge.
fn windowWeight(point: vec2<f32>, view: StarView, side: f32) -> f32 {
  let centre = view.eye + view.ahead * min(view.reach, 0.35 * side);
  let away = abs(point - centre) / side;
  return 1.0 - smoothstep(0.4, 0.48, max(away.x, away.y));
}

fn starSide(level: f32) -> f32 {
  return STAR_SIDE * STAR_CELL * exp2(level) * PARSEC;
}

// How much of the stars over 'least' at a point some window holds.
fn starCover(point: vec2<f32>, least: f32, view: StarView) -> f32 {
  let level = clamp(0.5 * log2(least / STAR_FAINT), 0.0, f32(STAR_LEVELS - 1u));
  return mix(windowWeight(point, view, starSide(floor(level))),
    windowWeight(point, view, starSide(ceil(level))), fract(level));
}

// The unresolved stars leave the haze only from outside the layer, where the
// composite draws; from within, the point pass's stars come on top of it.
fn resolveGate(layerHeight: f32) -> f32 {
  return smoothstep(1.5, 3.0, abs(uniforms.eye.y) / layerHeight);
}

// The least luminosity a star must have to show: 'oldSb' and 'youngSb' in L/pc^2
// face-on, 'area' the pixel's on the plane in pc^2.
fn standsOut(oldSb: f32, youngSb: f32, area: f32) -> f32 {
  let young = STAND_OUT * STAND_OUT * area * youngSb / log(L_MAX);
  let old = STAND_OUT * STAND_OUT * area * oldSb * OLD_FLUCTUATION;
  let least = 0.5 * (young + sqrt(young * young + 4.0 * old));
  return clamp(max(least, FLOOR * area), STAR_FAINT, L_MAX);
}

// Share of the young light in stars over 'least'.
fn starShare(least: f32) -> f32 {
  return log(L_MAX / least) / log(L_MAX);
}

fn clumpAmount(point: vec2<f32>, view: StarView) -> f32 {
  return CLUSTER_SHARE * smoothstep(CLUMP_GONE, 0.5 * CLUMP_GONE, view.pixel)
    * windowWeight(point, view, CLUMP_SIDE * CLUMP_CELL * PARSEC);
}
