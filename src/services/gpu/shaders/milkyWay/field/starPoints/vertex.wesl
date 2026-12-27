// starPoints/vertex.wesl — the young light's clusters and single stars, and the old
// disc's red giants, made here from the light map and a hash per cell of the disc plan,
// young ones as many where the clumping field puts young light.
// Every sprite is one point of the same size. Instances: first CLUSTERS
// slots per association of the window, CLUSTER_STARS points each (one until the
// cluster is resolved), then one candidate star a cell, level by level. The
// layout's counts are drawFieldStarPoints'.

import package::milkyWay::field::io::uniforms;
import package::milkyWay::field::starPoints::io::StarSprite;
import package::milkyWay::field::dustColumnRead::layer;
import package::milkyWay::field::dustColumnRead::columnSmp;
import package::milkyWay::field::lightMapRead::light;
import package::milkyWay::field::lightMapRead::lightTex;
import package::milkyWay::field::lightMapRead::youngLight;
import package::milkyWay::field::lightMapRead::flare;
import package::milkyWay::field::colourStrength::colourAtStrength;
import package::milkyWay::field::starColour::youngStarColour;
import package::milkyWay::field::starColour::oldStarColour;
import package::milkyWay::field::starColour::clusterColour;
import package::milkyWay::field::starColour::oldGiantLuminosity;
import package::milkyWay::field::starColour::OLD_GIANTS;
import package::lib::starPhotometry::K_GAUSS;
import package::lib::starPhotometry::STAR_GLOW_FWHM;
import package::lib::starKnee::starKneeTo;
import package::milkyWay::field::discWarp::DiscWarp;
import package::milkyWay::field::discWarp::warpHeight;
import package::milkyWay::field::stars::starStatistics::PARSEC;
import package::milkyWay::field::stars::youngClump::youngClumpAt;
import package::milkyWay::field::stars::starStatistics::STAR_HEIGHT;
import package::milkyWay::field::stars::starStatistics::CLUMP_HEIGHT;
import package::milkyWay::field::stars::starDust::dustMiddle;
import package::milkyWay::field::stars::starDust::dustKeeps;
import package::milkyWay::field::stars::starStatistics::LIGHT_PER_SCENE;
import package::milkyWay::field::stars::starStatistics::L_MAX;
import package::milkyWay::field::stars::starStatistics::STAR_FAINT;
import package::milkyWay::field::stars::starStatistics::CLUMP_CELL;
import package::milkyWay::field::stars::starStatistics::CLUMP_SIDE;
import package::milkyWay::field::stars::starStatistics::STAR_CELL;
import package::milkyWay::field::stars::starStatistics::STAR_SIDE;
import package::milkyWay::field::stars::starStatistics::CLUSTER_MIN;
import package::milkyWay::field::stars::starStatistics::CLUSTER_MAX;
import package::milkyWay::field::stars::starStatistics::STAR_LEVELS;
import package::milkyWay::field::stars::starStatistics::StarView;
import package::milkyWay::field::stars::starStatistics::starViewOf;
import package::milkyWay::field::stars::starStatistics::starCover;
import package::milkyWay::field::stars::starStatistics::standsOut;
import package::milkyWay::field::stars::starStatistics::starShare;
import package::milkyWay::field::stars::starStatistics::starSide;
import package::milkyWay::field::stars::starStatistics::windowWeight;
import package::milkyWay::field::stars::starStatistics::clumpAmount;

struct StarPointsUniforms {
  // The HDR target in pixels.
  screen: vec2<f32>,
  // A point's full width at half maximum in device pixels.
  size: f32,
  // A factor on the points' light.
  brightness: f32,
  // Negative: the dots. Else their glow: only each point's light above this, the
  // bloom threshold, spread wide for the bloom pyramid.
  bloomAbove: f32,
}

@group(0) @binding(35) var<uniform> stars: StarPointsUniforms;

const LUMA: vec3<f32> = vec3<f32>(0.2126, 0.7152, 0.0722);
// The most a point's peak reaches, at unit luminance. A Map galaxy's highlight
// shoulder and tone curve leave a core above this with no hue.
const PEAK_LIMIT: f32 = 1.2;
// The glow's full width at half maximum in device pixels: wide enough that the
// quarter-res mip it is drawn in holds its light still under a moving camera.
const GLOW_FWHM: f32 = 6.0;
// The most a point gives the bloom, so that a star beside the eye floods nothing.
const GLOW_LIMIT: f32 = 40.0;
// Groups sit about their association with SPREAD, and a group's clusters and
// stars about it with SUB_SPREAD, pc.
const SPREAD: f32 = 60.0;
const SUB_SPREAD: f32 = 28.0;
// A bound cluster's size in pc (Portegies Zwart et al. 2010, ARA&A 48, 431).
const CLUSTER_SIZE: f32 = 3.0;
const CLUSTERS: u32 = 6u;
// A resolved cluster's brightest stars, the k-th holding 1/k of the first
// (dN/dL ~ L^-2), and the sum of those.
const CLUSTER_STARS: u32 = 4u;
const RANK_SUM: f32 = 2.083;
fn hash(cell: vec3<i32>, salt: u32) -> vec4<f32> {
  // Jarzynski & Olano 2020, pcg4d.
  var mixed = vec4<u32>(bitcast<vec3<u32>>(cell), salt) * 1664525u + 1013904223u;
  mixed.x += mixed.y * mixed.w; mixed.y += mixed.z * mixed.x; mixed.z += mixed.x * mixed.y; mixed.w += mixed.y * mixed.z;
  mixed ^= mixed >> vec4<u32>(16u);
  mixed.x += mixed.y * mixed.w; mixed.y += mixed.z * mixed.x; mixed.z += mixed.x * mixed.y; mixed.w += mixed.y * mixed.z;
  return vec4<f32>(mixed >> vec4<u32>(8u)) / 16777216.0;
}

fn normal3(first: vec4<f32>) -> vec3<f32> {
  let radius = sqrt(-2.0 * log(max(vec2<f32>(first.x, first.z), vec2<f32>(1e-6))));
  let angle = 6.2831853 * vec2<f32>(first.y, first.w);
  return vec3<f32>(radius.x * cos(angle.x), radius.x * sin(angle.x), radius.y * cos(angle.y));
}

// Height in pc from an exponential layer of scale 'height'.
fn laplace(draw: f32, height: f32) -> f32 {
  return sign(draw - 0.5) * -height * log(max(1.0 - abs(2.0 * draw - 1.0), 1e-5));
}

fn mapLevel(width: f32) -> f32 {
  let perUnit = f32(textureDimensions(lightTex).x) * 0.5 / light.mapRadius;
  return log2(max(width * perUnit, 1.0));
}

fn youngAt(point: vec2<f32>, width: f32) -> vec2<f32> {
  return textureSampleLevel(lightTex, columnSmp, point * (0.5 / light.mapRadius) + 0.5, 1, mapLevel(width)).rg;
}

fn onDisc(plan: vec2<f32>, height: f32) -> vec3<f32> {
  let warp = DiscWarp(layer.warpStrength, layer.warpTwist, layer.warpStartRadius, layer.rMax);
  return vec3<f32>(plan.x, warpHeight(length(plan), atan2(plan.y, plan.x), warp) + height * PARSEC, plan.y);
}

// What the dust between a point and the eye lets through.
fn dustBefore(position: vec3<f32>) -> vec3<f32> {
  let toEye = uniforms.eye.xyz - position;
  let warp = DiscWarp(layer.warpStrength, layer.warpTwist, layer.warpStartRadius, layer.rMax);
  let under = warpHeight(length(position.xz), atan2(position.z, position.x), warp) + dustMiddle(position.xz);
  return dustKeeps(position, toEye, position.y - under, uniforms.eye.y - under);
}

fn hidden() -> StarSprite {
  return StarSprite(vec4<f32>(0.0), vec2<f32>(0.0), 0.0, vec3<f32>(0.0));
}

// A point of 'total' light (scene x pc^2).
fn sprite(vertex: u32, position: vec3<f32>, total: vec3<f32>) -> StarSprite {
  let toPoint = position - uniforms.eye.xyz;
  let depth = dot(toPoint, uniforms.camFwd.xyz);
  if (depth <= 0.01) {
    return hidden();
  }
  let tangent = vec2<f32>(dot(toPoint, uniforms.camRight.xyz), dot(toPoint, uniforms.camUp.xyz)) / depth;
  let mid = 0.5 * (uniforms.frustum.xz + uniforms.frustum.yw);
  let half = 0.5 * (uniforms.frustum.yw - uniforms.frustum.xz);
  let ndc = (tangent - mid) / half;
  let pixel = 2.0 * half.y / stars.screen.y;
  // A pixel's width in pc at the point.
  let pixelPc = length(toPoint) * pixel / PARSEC;
  // The Gaia stars' dot, to its rim, or its wider glow.
  let glows = stars.bloomAbove >= 0.0;
  let dotRadius = stars.size / STAR_GLOW_FWHM;
  let radius = select(dotRadius, GLOW_FWHM / STAR_GLOW_FWHM, glows);
  if (any(abs(ndc) > vec2<f32>(1.0) + 2.0 * radius / stars.screen)) {
    return hidden();
  }
  let offset = vec2<f32>(f32(vertex & 1u), f32(vertex >> 1u)) * 2.0 - 1.0;
  let out = ndc + offset * radius * 2.0 / stars.screen;
  let lit = colourAtStrength(total, uniforms.colourStrength);
  let luminance = max(dot(lit, LUMA), 1e-30);
  // The peak that spreads the light, seen at this distance, over the dot.
  let peak = luminance * stars.brightness * (uniforms.eye.w * uniforms.debugView.w)
    / (pixelPc * pixelPc * K_GAUSS * dotRadius * dotRadius);
  // The dust is in the colour, after the knee.
  let colour = lit / luminance * dustBefore(position);
  let centre = vec4<f32>(out, 0.5, 1.0);
  if (!glows) {
    // The knee takes the peak, not each pixel: a bright point stays a point, with
    // no flat core.
    return StarSprite(centre, offset, starKneeTo(peak, PEAK_LIMIT), colour);
  }
  // The bright pass's own soft threshold, on the peak before the knee.
  let strongest = max(max(colour.r, max(colour.g, colour.b)), 1e-9);
  let over = peak * strongest - stars.bloomAbove;
  if (over <= 0.0) {
    return hidden();
  }
  let spread = (dotRadius * dotRadius) / (radius * radius);
  return StarSprite(centre, offset, starKneeTo(over, GLOW_LIMIT) / strongest * spread, colour);
}

struct Association {
  // Plan position, and height in pc.
  home: vec2<f32>,
  height: f32,
}

fn association(index: vec2<i32>) -> Association {
  let seed = hash(vec3<i32>(index, 0), 1u);
  // Jittered past its cell, so that no grid shows.
  let home = (vec2<f32>(index) - 0.25 + 1.5 * seed.yz) * (CLUMP_CELL * PARSEC);
  return Association(home, laplace(seed.w, CLUMP_HEIGHT));
}

// Where a group sits about its association, in pc.
fn groupOffset(index: vec2<i32>, group: u32) -> vec3<f32> {
  return SPREAD * normal3(hash(vec3<i32>(index, i32(group)), 2u));
}

fn clusterMean() -> f32 {
  return log(CLUSTER_MAX / CLUSTER_MIN) / (1.0 / CLUSTER_MIN - 1.0 / CLUSTER_MAX);
}

// A slot's light over its share of the cell's: it holds 'count' clusters of the
// luminosity function on average. Under one, there is one or none; over one, their
// sum keeps the function's mean and variance.
fn slotLight(draw: vec4<f32>, count: f32) -> f32 {
  let luminosity = 1.0 / mix(1.0 / CLUSTER_MIN, 1.0 / CLUSTER_MAX, draw.x);
  if (count < 1.0) {
    return select(0.0, luminosity / (count * clusterMean()), draw.y < count);
  }
  return 1.0 + (luminosity / clusterMean() - 1.0) / sqrt(count);
}

fn cluster(vertex: u32, instance: u32, view: StarView) -> StarSprite {
  let side = u32(CLUMP_SIDE);
  let which = instance / (CLUSTERS * CLUSTER_STARS);
  let slot = instance / CLUSTER_STARS % CLUSTERS;
  let rank = instance % CLUSTER_STARS;
  let cell = CLUMP_CELL * PARSEC;
  let centre = view.eye + view.ahead * min(view.reach, 0.35 * CLUMP_SIDE * cell);
  let first = vec2<i32>(floor(centre / cell)) - i32(side / 2u);
  let index = first + vec2<i32>(i32(which % side), i32(which / side));
  let found = association(index);
  let home = found.home;
  if (length(home) >= light.mapRadius) {
    return hidden();
  }
  let amounts = youngAt(home, cell);
  // What the single stars there hold, as the composite counts it.
  let offset = groupOffset(index, slot)
    + SUB_SPREAD * normal3(hash(vec3<i32>(index, i32(slot)), 4u));
  let place = home + offset.xz * PARSEC;
  let height = found.height + offset.y;
  let toEye = uniforms.eye.xyz - onDisc(place, height);
  let pixelPc = length(toEye) * ((uniforms.frustum.w - uniforms.frustum.z) / stars.screen.y) / PARSEC;
  let steep = abs(toEye.y) / length(toEye);
  let least = standsOut(0.0, LIGHT_PER_SCENE * dot(youngLight(amounts), LUMA), pixelPc * pixelPc / max(steep, 0.05));
  let share = clumpAmount(home, view) * (1.0 - starShare(least) * starCover(home, least, view));
  var total = youngLight(amounts) * (share * CLUMP_CELL * CLUMP_CELL / f32(CLUSTERS));
  if (dot(total, LUMA) <= 1e-6) {
    return hidden();
  }
  let count = LIGHT_PER_SCENE * dot(total, LUMA) / clusterMean();
  total *= slotLight(hash(vec3<i32>(index, i32(slot)), 5u), count) * youngClumpAt(place, height);
  // A cluster wider than a point comes apart into its own stars, the light kept:
  // they leave its centre as it grows.
  let resolved = saturate(2.0 * CLUSTER_SIZE / pixelPc - 0.7);
  let own = 1.0 / (f32(rank + 1u) * RANK_SUM);
  let part = select(own * resolved, mix(1.0, own, resolved), rank == 0u);
  if (part <= 0.0 || dot(total, LUMA) <= 0.0) {
    return hidden();
  }
  let member = i32(slot * CLUSTER_STARS + rank);
  let spread = resolved * CLUSTER_SIZE * normal3(hash(vec3<i32>(index, member), 9u));
  // One colour for the cluster, going over to its stars' own as they part.
  let luminance = max(dot(total, LUMA), 1e-30);
  let population = total / luminance;
  let draw = hash(vec3<i32>(index, member), 12u);
  let colour = mix(population * clusterColour(hash(vec3<i32>(index, i32(slot)), 11u).x),
    youngStarColour(draw.xy, LIGHT_PER_SCENE * luminance * part, population), resolved);
  return sprite(vertex, onDisc(place + spread.xz * PARSEC, height + spread.y), colour * (luminance * part));
}

fn star(vertex: u32, instance: u32, view: StarView) -> StarSprite {
  let side = u32(STAR_SIDE);
  let step = instance / (side * side);
  let rest = instance % (side * side);
  let level = f32(step);
  let cell = STAR_CELL * exp2(level) * PARSEC;
  let centre = view.eye + view.ahead * min(view.reach, 0.35 * starSide(level));
  let first = vec2<i32>(floor(centre / cell)) - i32(side / 2u);
  let index = first + vec2<i32>(i32(rest % side), i32(rest / side));
  let seed = hash(vec3<i32>(index, i32(level)), 6u);
  let plan = (vec2<f32>(index) + seed.xy) * cell;
  if (length(plan) >= light.mapRadius) {
    return hidden();
  }
  let low = STAR_FAINT * exp2(2.0 * level);
  let high = select(4.0 * low, L_MAX, step + 1u == STAR_LEVELS);
  let range = 1.0 / low - 1.0 / high;
  let amounts = youngAt(plan, cell);
  let young = youngLight(amounts);
  let surface = LIGHT_PER_SCENE * dot(young, LUMA);
  let own = hash(vec3<i32>(index, i32(level)), 7u);
  var height = laplace(own.x, STAR_HEIGHT);
  // Expected stars of this range in the cell; more than one raises its light.
  let cellPc = STAR_CELL * exp2(level);
  let youngExpected = surface / log(L_MAX) * range * cellPc * cellPc * youngClumpAt(plan, height);
  // The old disc's red giants are all of the first level's range, or near.
  var old = vec3<f32>(0.0);
  if (step == 0u) {
    old = textureSampleLevel(lightTex, columnSmp, plan * (0.5 / light.mapRadius) + 0.5, 0, mapLevel(cell)).rgb;
  }
  let oldExpected = LIGHT_PER_SCENE * dot(old, LUMA) * OLD_GIANTS * cellPc * cellPc;
  let expected = youngExpected + oldExpected;
  if (seed.z >= expected) {
    return hidden();
  }
  let isOld = own.y * expected < oldExpected;
  var luminosity = 1.0 / (1.0 / low - seed.w * range);
  if (isOld) {
    luminosity = oldGiantLuminosity(seed.w);
    // A sech^2 layer as thick as the old light's.
    let draw = clamp(own.x, 1e-4, 1.0 - 1e-4);
    height = 0.5513 * light.heightOld * flare(length(plan)) * log(draw / (1.0 - draw)) / PARSEC;
  }
  let position = onDisc(plan, height);
  let toEye = uniforms.eye.xyz - position;
  let pixelPc = length(toEye) * ((uniforms.frustum.w - uniforms.frustum.z) / stars.screen.y) / PARSEC;
  let steep = abs(toEye.y) / length(toEye);
  let least = standsOut(0.0, surface, pixelPc * pixelPc / max(steep, 0.05));
  // The old giants' counts fall too fast for a wide ramp: it would hold far more
  // of them than the composite takes out.
  let ramp = select(vec2<f32>(0.5, 2.5), vec2<f32>(0.75, 1.25), isOld) * least;
  let shown = smoothstep(ramp.x, ramp.y, luminosity) * windowWeight(plan, view, starSide(level));
  if (shown <= 0.0) {
    return hidden();
  }
  // Its own colour about its population's light, which keeps that on average; a
  // point of many stars is nearer the mean.
  let draw = hash(vec3<i32>(index, i32(level)), 8u);
  var population = select(young, old, isOld);
  population /= max(dot(population, LUMA), 1e-9);
  var colour: vec3<f32>;
  if (isOld) {
    colour = population * oldStarColour(draw.x);
  } else {
    colour = youngStarColour(draw.xy, luminosity, population);
  }
  colour = mix(population, colour, inverseSqrt(max(expected, 1.0)));
  let flux = luminosity / LIGHT_PER_SCENE * max(expected, 1.0) * shown;
  return sprite(vertex, position, colour * flux);
}

@vertex
fn vs(@builtin(vertex_index) vertex: u32, @builtin(instance_index) instance: u32) -> StarSprite {
  let pixel = (uniforms.frustum.w - uniforms.frustum.z) / stars.screen.y;
  let view = starViewOf(pixel);
  let clusters = u32(CLUMP_SIDE) * u32(CLUMP_SIDE) * CLUSTERS * CLUSTER_STARS;
  if (instance < clusters) {
    return cluster(vertex, instance, view);
  }
  return star(vertex, instance - clusters, view);
}
