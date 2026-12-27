// dustSharpen/fragment.wesl — the field target's composite when the map-read dust
// draws: the usual upsample, times what full-resolution reads of the dust column
// and the light map say the coarse targets blurred away, times the fluctuation of
// the unresolved stars, less the light the point pass draws as clumps and single
// stars. Outside the layer only. The light leaves linear: the compositor's tone
// curve holds its range.

import package::lib::fullscreenTri::FullscreenOut;
import package::lib::camera::cameraRayFromNdc;
import package::milkyWay::field::io::uniforms;
import package::milkyWay::field::discWarp::DiscWarp;
import package::milkyWay::field::discWarp::warpCrossing;
import package::milkyWay::field::dustColumnRead::layer;
import package::milkyWay::field::dustColumnRead::columnTex;
import package::milkyWay::field::dustColumnRead::columnSmp;
import package::milkyWay::field::dustColumnRead::effectiveDepth;
import package::milkyWay::field::dustColumnRead::layerHeight;
import package::milkyWay::field::lightMapRead::light;
import package::milkyWay::field::lightMapRead::lightTex;
import package::milkyWay::field::lightMapRead::youngLight;
import package::milkyWay::field::lightMapRead::discScreenShare;
import package::milkyWay::field::layerTransmit::wholeTransmit;
import package::milkyWay::field::lightMapLayer::central::central;
import package::milkyWay::field::lightMapLayer::central::centralColumn;
import package::milkyWay::field::colourStrength::colourAtStrength;
import package::milkyWay::field::stars::starBlock::starNoise;
import package::milkyWay::field::stars::starStatistics::PARSEC;
import package::milkyWay::field::stars::starDust::dustColumn;
import package::milkyWay::field::stars::starStatistics::LIGHT_PER_SCENE;
import package::milkyWay::field::stars::starStatistics::OLD_FLUCTUATION;
import package::milkyWay::field::stars::youngClump::youngClumpAlong;
import package::milkyWay::field::stars::starStatistics::StarView;
import package::milkyWay::field::stars::starStatistics::starViewOf;
import package::milkyWay::field::stars::starStatistics::standsOut;
import package::milkyWay::field::stars::starStatistics::starShare;
import package::milkyWay::field::stars::starStatistics::starCover;
import package::milkyWay::field::stars::starStatistics::resolveGate;
import package::milkyWay::field::stars::starStatistics::clumpAmount;

@group(0) @binding(26) var fieldTex: texture_2d<f32>;
@group(0) @binding(31) var fieldSmp: sampler;

// The blur the field already has, in its own texels.
const COARSE_TEXELS: f32 = 1.8;
// The footprint of the sharp reads, in pixels; the dust's least smear along a slanted
// ray, in H. It is the layer's own thickness: under it, thin lanes draw as hairline
// arcs.
const FINE_PIXELS: f32 = 1.3;
const SMEAR: f32 = 1.6;
const LUMA: vec3<f32> = vec3<f32>(0.2126, 0.7152, 0.0722);
// Either side of the old layer's field-wide read, in its level's texels, 22.5 degrees
// off the map's axes.
const COARSE_TAP: vec2<f32> = vec2<f32>(0.554, 0.230);

// Noise is read this many pixels wide: at one, a moving grain crawls. What the
// block's bilinear reads take off a unit fluctuation stands for the blur of a
// one-pixel point spread.
const NOISE_FILTER: f32 = 1.0;
const OLD_SKEW: f32 = 0.5;
const YOUNG_SKEW: f32 = 0.9;
// A pixel of fewer stars than this leaves to chance is the point pass's business.
const MAX_RMS: f32 = 0.7;
// How far a knot's colour is pushed from white. To drop (to 1.0) should the
// white balance of the image change so that young light reads blue without it.
const KNOT_STRENGTH: f32 = 1.5;
// Under these surface brightnesses (L/pc^2) there is no veil of grain: the few
// stars out there are the point pass's.
const GRAIN_LIGHT: vec2<f32> = vec2<f32>(3.0, 40.0);

// What gets through the column read at a plan point, by the march's rule in its cheap whole-
// column form (layerTransmit.wesl): only the ratio of two such reads is used.
fn gain(column: vec2<f32>, slant: f32, screen: vec3<f32>) -> vec3<f32> {
  let mean = column.x * slant;
  let variance = max(column.y - column.x * column.x, 0.0) * slant * slant;
  let depth = effectiveDepth(vec4<f32>(mean), vec4<f32>(variance)).x;
  return wholeTransmit(depth * uniforms.dustExtinction.xyz, screen);
}

// The pixel's footprint on the disc plane, as the field has it and as the screen does.
struct Footprint {
  uv: vec2<f32>,
  // Pixel width on the plane across the ray, and along it.
  minor: f32,
  stretched: f32,
  // Field blur over pixel width.
  wide: f32,
  // Plan direction of the ray.
  along: vec2<f32>,
}

// The mip of the light map whose texel is `width` wide on the plane.
fn lightLevel(width: f32) -> f32 {
  let perUnit = f32(textureDimensions(lightTex).x) * 0.5 / light.mapRadius;
  return log2(max(width * perUnit, 1.0));
}

// Two taps off the axes. A coarse mip's kernel is square in them, and dividing by one
// tap of it frames the old layer's bright knots, the only layer that has them. At
// level 0 the taps meet, on the sharp read's own texel.
fn oldFieldRead(uv: vec2<f32>, level: f32) -> vec3<f32> {
  let tap = COARSE_TAP * (saturate(level) * exp2(level) / f32(textureDimensions(lightTex).x));
  return 0.5 * (textureSampleLevel(lightTex, columnSmp, uv + tap, 0, level).rgb
    + textureSampleLevel(lightTex, columnSmp, uv - tap, 0, level).rgb);
}

// One population's light read `width` wide on the plane, never smeared by the
// population's height: what is fine in the map cannot sit in a thick disc, and a
// field-wide read smeared by it holds less than the field does there, losing light
// as the view slants. A read is as wide across the ray as along it: a narrow one
// draws every knot of a slanted disc as a streak.
fn lightRead(foot: Footprint, layerIndex: i32, width: f32) -> vec3<f32> {
  return textureSampleLevel(lightTex, columnSmp, foot.uv, layerIndex, lightLevel(width)).rgb;
}

// How much the stars' light at this pixel is over what the field's blur of it
// holds, and how much their grain then changes it. The bulge and bar are not in
// the map, so they dilute the first; their stars are unresolved too, so they take
// the map's grain (which also spares a close view their line integral).
struct LightGain {
  sharp: vec3<f32>,
  grain: vec3<f32>,
}

// The ray at this pixel, as the stars need it.
struct StarRay {
  point: vec2<f32>,
  // Plan distance per unit height.
  slope: vec2<f32>,
  view: StarView,
  // How much of the clumps and stars the point pass draws here.
  gate: f32,
  steep: f32,
  // What the dust in front keeps of the old and of the young light, per channel.
  oldKeeps: vec3<f32>,
  youngKeeps: vec3<f32>,
}

// The block's unit noise given the long bright tail of star counts, mean 0 and
// rms 1 still: the brightest grains run on up to the faintest point drawn.
fn skewed(noise: f32, skew: f32) -> f32 {
  let mean = exp(0.5 * skew * skew);
  return (exp(skew * noise) - mean) / (mean * sqrt(mean * mean - 1.0));
}

fn lightGain(foot: Footprint, ray: StarRay, origin: vec3<f32>, dir: vec3<f32>) -> LightGain {
  // A field blur under a texel of the map hid nothing of it.
  let hid = foot.stretched * foot.wide * f32(textureDimensions(lightTex).x) > 2.0 * light.mapRadius;
  let fine = foot.stretched * FINE_PIXELS;
  let oldSharp = lightRead(foot, 0, fine);
  let youngSharp = youngLight(lightRead(foot, 1, fine).rg);
  let sharp = colourAtStrength(oldSharp + youngSharp, uniforms.colourStrength);
  var lit = LightGain(vec3<f32>(1.0), vec3<f32>(1.0));
  if (hid) {
    // Of this pixel, what the map does not hold; never 0 under the division.
    let unmapped = centralColumn(origin, dir) * abs(dir.y) + vec3<f32>(1e-6);
    let coarse = sqrt(length(vec2<f32>(fine, foot.stretched * foot.wide)) * max(foot.minor * foot.wide, fine));
    let blurred = oldFieldRead(foot.uv, lightLevel(coarse)) + youngLight(lightRead(foot, 1, coarse).rg);
    lit.sharp = (sharp + unmapped) / (colourAtStrength(blurred, uniforms.colourStrength) + unmapped);
  }
  // A pixel's column holds the stars of its area on the plane, more as the view
  // slants: the noise is Poisson's over them and dies into smooth light by itself.
  let pixelPc = foot.minor / PARSEC;
  let area = pixelPc * pixelPc / max(ray.steep, 0.05);
  let oldSb = LIGHT_PER_SCENE * dot(oldSharp, LUMA);
  let youngSb = LIGHT_PER_SCENE * dot(youngSharp, LUMA);
  let least = standsOut(oldSb, youngSb, area);
  let drawn = starShare(least) * starCover(ray.point, least, ray.view) * ray.gate;
  let clumped = clumpAmount(ray.point, ray.view) * ray.gate;
  // Stars under 'least' remain in the noise, and their fluctuation luminosity with them.
  let under = 1.0 - starShare(least);
  let youngFluctuation = (least - 1.0) / log(least);
  // The block is read isotropically, so a long footprint is read wider than its
  // area, or it breaks into dashes; the noise loses what that width averages out.
  let side = sqrt(area);
  let width = max(side, 0.6 * pixelPc / max(ray.steep, 0.05));
  // Past the block's last slope a pixel's long footprint draws it as level
  // streaks, so near edge-on the noise leaves; till there the area alone thins it.
  let level = smoothstep(0.08, 0.35, ray.steep);
  let unit = starNoise(ray.point, ray.slope, NOISE_FILTER * width);
  let noise = vec2<f32>(skewed(unit.x, OLD_SKEW), skewed(unit.y, YOUNG_SKEW)) * (level * side / width);
  let oldRms = min(sqrt(OLD_FLUCTUATION / max(oldSb * area, 1.0)), MAX_RMS);
  let youngRms = min(sqrt(youngFluctuation / max(under * youngSb * area, 1.0)), MAX_RMS);
  // What stays smooth of the young light is redistributed as its stars are born.
  // Near edge-on a ray runs past the table's last slope and a knot draws out into
  // a dash, so the clumps fade to their mean there.
  let born = mix(1.0, youngClumpAlong(ray.point, ray.slope, width), ray.gate * smoothstep(0.15, 0.45, ray.steep));
  // The tone curve takes a bright channel down more than a faint one, which
  // whitens a knot: its colour is pushed out as far ahead of that.
  let knot = colourAtStrength(youngSharp, 1.0 + (KNOT_STRENGTH - 1.0) * saturate((born - 1.0) / 4.0));
  let smooth_ = knot * (1.0 - drawn) * (1.0 - clumped) * born;
  let lightHere = smoothstep(GRAIN_LIGHT.x, GRAIN_LIGHT.y, oldSb + youngSb);
  // Each population fluctuates by the light of it that gets through, so that in a
  // lane the young stars' share of the noise, and of what the point pass takes,
  // goes down and reddens. 'seen' is what the field under this pixel holds.
  let seen = oldSharp * ray.oldKeeps + youngSharp * ray.youngKeeps + vec3<f32>(1e-9);
  let change = oldSharp * ray.oldKeeps * lightHere * (max(1.0 + oldRms * noise.x, 0.0) - 1.0)
    + ray.youngKeeps * (smooth_ * max(1.0 + lightHere * youngRms * noise.y, 0.0) - youngSharp);
  let grained = colourAtStrength((oldSharp + youngSharp) * max(1.0 + change / seen, vec3<f32>(0.0)), uniforms.colourStrength);
  lit.grain = (grained + vec3<f32>(1e-6)) / (sharp + vec3<f32>(1e-6));
  return lit;
}

@fragment
fn fs(input: FullscreenOut) -> @location(0) vec4<f32> {
  let texel = vec2<f32>(1.0) / vec2<f32>(textureDimensions(fieldTex));
  let tap = 0.5 * texel;
  let colour = 0.25 * (textureSampleLevel(fieldTex, fieldSmp, input.uv + tap, 0.0)
    + textureSampleLevel(fieldTex, fieldSmp, input.uv - tap, 0.0)
    + textureSampleLevel(fieldTex, fieldSmp, input.uv + vec2<f32>(tap.x, -tap.y), 0.0)
    + textureSampleLevel(fieldTex, fieldSmp, input.uv + vec2<f32>(-tap.x, tap.y), 0.0));
  // uv.y per pixel; taken here, where control flow is still uniform.
  let row = fwidth(input.uv.y);
  let screen = vec2<f32>(1.0) / vec2<f32>(fwidth(input.uv.x), row);
  let pixel = row * (uniforms.frustum.w - uniforms.frustum.z);

  let ndc = vec2<f32>(input.uv.x * 2.0 - 1.0, 1.0 - input.uv.y * 2.0);
  let dir = cameraRayFromNdc(ndc, uniforms.camRight.xyz, uniforms.camUp.xyz, uniforms.camFwd.xyz, uniforms.frustum);
  let origin = uniforms.eye.xyz;
  let steep = abs(dir.y);
  // Outside the layer only: from within, a plan point is not where the dust is.
  let outside = smoothstep(4.0, 8.0, abs(origin.y) / layer.height);
  let weight = smoothstep(0.1, 0.22, steep) * outside;
  // Near edge-on the grain is gone and there is next to nothing to take out from
  // under the points, so the pixel keeps its cost down.
  let gate = resolveGate(layer.height) * smoothstep(0.08, 0.2, steep);
  // Nothing to sharpen where the field is black.
  if (max(weight, gate) <= 0.0 || max(colour.r, max(colour.g, colour.b)) < 0.004) {
    return colour;
  }
  let warp = DiscWarp(layer.warpStrength, layer.warpTwist, layer.warpStartRadius, layer.rMax);
  let crossing = warpCrossing(origin, dir, warp);
  let reach = crossing.reach;
  let point = origin.xz + dir.xz * reach;
  if (reach <= 0.0 || length(point) >= light.mapRadius) {
    return colour;
  }
  // A pixel's footprint on the layer, stretched along a slanted ray. The sharp
  // dust read keeps the pixel's own width across it.
  let minor = pixel * reach;
  let along = normalize(dir.xz + vec2<f32>(1e-6, 0.0));
  let wide = COARSE_TEXELS * texel.y / row;
  let foot = Footprint(point * (0.5 / light.mapRadius) + 0.5, minor, minor / steep, wide, along);
  // A read at one plan point stands for less of the ray the more it slants.
  let slope = dir.xz / select(dir.y, 1e-4, abs(dir.y) < 1e-4);
  // The dust in front of each population: the march's rule in the whole-column
  // form gain() uses, each with its own height's screen share.
  let column = dustColumn(point, log2(max(minor * f32(textureDimensions(columnTex).x) * 0.5 / layer.rMax, 1.0)));
  let depth = column * min(1.0 / max(steep, 0.05), 12.0) * uniforms.dustExtinction.xyz;
  let share = discScreenShare(length(point), central.dustHeight);
  let ray = StarRay(point, slope, starViewOf(pixel), gate, steep,
    wholeTransmit(depth, vec3<f32>(share.x)), wholeTransmit(depth, vec3<f32>(share.y)));
  let lit = lightGain(foot, ray, origin, dir);
  var ratio = mix(vec3<f32>(1.0), lit.sharp, smoothstep(0.25, 0.75, steep));
  if (weight > 0.0 && length(point) < layer.rMax) {
    let major = max(minor / steep, SMEAR * layer.height * length(dir.xz) / steep);
    let across = vec2<f32>(-along.y, along.x);
    let slant = layer.meanColumnTau / steep;
    let scale = 0.5 / layer.rMax;
    // The dust sits off the mid-plane, where the march finds it: read it there.
    let level = log2(max(minor * f32(textureDimensions(columnTex).x) * scale, 1.0));
    let lift = layerHeight(point, level) * layer.height;
    let mapUv = (point + dir.xz * (lift / crossing.slope)) * scale + 0.5;
    let sharp = textureSampleGrad(columnTex, columnSmp, mapUv,
      along * (major * FINE_PIXELS * scale), across * (minor * FINE_PIXELS * scale)).rg;
    // The blur the field has: one plain read as wide.
    let texels = sqrt(minor * major) * wide * scale * f32(textureDimensions(columnTex).x);
    let blurred = textureSampleLevel(columnTex, columnSmp, mapUv, log2(max(texels, 1.0))).rg;
    // A floor under both: where neither population has light the ratio stays 1.
    let old = lightRead(foot, 0, minor / steep) + vec3<f32>(1e-12);
    let young = youngLight(lightRead(foot, 1, minor / steep).rg);
    let screen = (old * share.x + young * share.y) / (old + young);
    ratio *= gain(sharp, slant, screen) / max(gain(blurred, slant, screen), vec3<f32>(1e-6));
  }
  // A ray that misses the surface there has nothing at this plan point.
  let met = 1.0 - smoothstep(0.5, 2.0, abs(crossing.miss) / layer.height);
  let plain = colour.rgb * mix(vec3<f32>(1.0), ratio, weight * met);
  // Toward the map's edge the field's light is from elsewhere along the ray:
  // noise laid over it there ends in a hard speckled rim.
  let within = 1.0 - smoothstep(0.5, 0.85, length(point) / light.mapRadius);
  let grain = mix(vec3<f32>(1.0), lit.grain, gate * met * within);
  return vec4<f32>(plain * grain, colour.a);
}
