// lightMapLayer/fragment.wesl — the smooth disc light, integrated per pixel ray.
// Density is map(x,z) * sech^2(y - warp) of deviation sigma, per population (old thick,
// young thin). The ray is cut at the dust's four depth slices and each slice is
// attenuated as dustAttenuation.wesl attenuates a splat, so light and splats share
// one front/behind order. From outside the dust, a ray steeper than the warp is halved
// at the mid-plane instead, each half through what each population's own height lets
// past (layerTransmit.wesl). A tap's vertical mass is exact (tanh), so a face-on pixel
// holds the map's surface brightness whatever the tap count. Old light narrower than
// twice its height cannot sit high above the plane: the taps read it that broad, and
// the rest is read where the ray crosses.

import package::milkyWay::field::lightMapLayer::io::LightMapOut;
import package::milkyWay::field::lightMapLayer::central::central;
import package::milkyWay::field::lightMapLayer::central::centralEmission;
import package::milkyWay::field::io::uniforms;
import package::milkyWay::field::colourStrength::colourAtStrength;
import package::milkyWay::field::lightMapRead::light;
import package::milkyWay::field::lightMapRead::lightTex;
import package::milkyWay::field::lightMapRead::lightSmp;
import package::milkyWay::field::lightMapRead::flare;
import package::milkyWay::field::lightMapRead::youngLight;
import package::milkyWay::field::lightMapRead::discTransmit;
import package::milkyWay::field::io::dustTransmitTex;
import package::milkyWay::field::io::dustTransmitSmp;
import package::milkyWay::field::io::dustMapTex;
import package::milkyWay::field::discWarp::DiscWarp;
import package::milkyWay::field::discWarp::warpRise;
import package::milkyWay::field::discWarp::WarpCrossing;
import package::milkyWay::field::discWarp::warpCrossing;
import package::milkyWay::field::lightMapLayer::rayProfile::columnBetween;
import package::milkyWay::field::lightMapLayer::rayProfile::profileRay;
import package::milkyWay::field::lightMapLayer::rayProfile::pointAt;
import package::milkyWay::field::lightMapLayer::rayProfile::pointPlaced;
import package::milkyWay::field::lightMapLayer::rayProfile::dustStairs;
import package::lib::camera::cameraRayFromNdc;
import package::milkyWay::field::sliceEdges::sliceEdges;

// Taps along the ray inside one depth slice.
const TAPS: u32 = 5u;
// Standard deviations of height past which a population adds nothing.
const REACH: f32 = 3.5;
// Old light narrower than this many of its scale heights is read at the mid-plane.
const DETAIL_HEIGHTS: f32 = 2.0;
// How far a ray's climb is over the warp's steepest slope, over which what is read at one
// crossing comes in: a shallower ray crosses several times or never.
const CROSSING_STEEP = vec2<f32>(0.03, 0.15);
// The eye's height over the disc, in the dust's sech^2 heights, over which it comes out of
// the layer: from within, a half of the dust is not all in front.
const OUTSIDE_HEIGHTS = vec2<f32>(3.0, 6.0);
// Scale heights off the surface over which a found crossing stops counting.
const MISS_HEIGHTS = vec2<f32>(0.25, 1.0);

// What the old map holds at the ray's crossing over what the taps read there, and
// the width they read at (0: everything is in the taps).
struct OldDetail {
  excess: vec3<f32>,
  width: f32,
}

// The ray's [near, far] through the box that holds all the light; near > far is a miss.
fn layerBounds(origin: vec3<f32>, dir: vec3<f32>) -> vec2<f32> {
  let miss = vec2<f32>(1.0, 0.0);
  let span = max(1e-4, light.outerRadius - light.warpStartRadius);
  let rel = max(light.mapRadius - light.warpStartRadius, 0.0) / span;
  let warpMax = select(0.0, light.warpStrength * light.outerRadius * 0.4 * warpRise(rel), light.warpStrength > 0.0);
  let halfHeight = REACH * max(light.heightOld * flare(0.0), max(light.liftHeight, light.tailHeight)) + warpMax;
  var bounds = vec2<f32>(0.0, 1e9);
  if (abs(dir.y) > 1e-6) {
    let below = (-halfHeight - origin.y) / dir.y;
    let above = (halfHeight - origin.y) / dir.y;
    bounds = vec2<f32>(max(bounds.x, min(below, above)), min(bounds.y, max(below, above)));
  } else if (abs(origin.y) > halfHeight) {
    return miss;
  }
  let horizontalSq = dot(dir.xz, dir.xz);
  if (horizontalSq > 1e-10) {
    let closest = -dot(origin.xz, dir.xz) / horizontalSq;
    // From the closest-approach offset: b^2 - c cancels for a far eye.
    let offset = origin.xz + dir.xz * closest;
    let halfSq = (light.mapRadius * light.mapRadius - dot(offset, offset)) / horizontalSq;
    if (halfSq <= 0.0) {
      return miss;
    }
    let half = sqrt(halfSq);
    bounds = vec2<f32>(max(bounds.x, closest - half), min(bounds.y, closest + half));
  } else if (dot(origin.xz, origin.xz) > light.mapRadius * light.mapRadius) {
    return miss;
  }
  return bounds;
}

// The old light read 'width' wide on the plane and smeared 'travel' along the ray, from the
// map's third layer: its level j is blurred for a read 4^j cells wide (buildLightMapMips.ts),
// so the gradient asks for the root of the width in cells. A smear over four widths is read
// wider, as the sampler's four taps along it (lightMapSampler.ts) would have it.
fn oldRead(uv: vec2<f32>, along: vec2<f32>, across: vec2<f32>, width: f32, travel: f32) -> vec3<f32> {
  let cell = 2.0 * light.mapRadius / f32(textureDimensions(lightTex).x);
  let wide = max(width, 0.25 * travel);
  let minor = sqrt(wide * cell);
  let major = clamp(sqrt(max(travel * travel - wide * wide, 0.0)), minor, 4.0 * minor);
  let uvPerUnit = 0.5 / light.mapRadius;
  return textureSampleGrad(lightTex, lightSmp, uv, 2,
    along * (major * uvPerUnit), across * (minor * uvPerUnit)).rgb;
}

// 1 where the ray meets the warped mid-plane exactly once, from its direction alone: it
// then climbs faster than the surface is anywhere steep (mapWarpSlope.ts).
fn oneCrossing(dir: vec3<f32>) -> f32 {
  let overWarp = abs(dir.y) - light.warpSlope * length(dir.xz);
  return smoothstep(CROSSING_STEEP.x, CROSSING_STEEP.y, overWarp);
}

fn oldDetail(origin: vec3<f32>, dir: vec3<f32>, crossing: WarpCrossing, pixelAngle: f32) -> OldDetail {
  let none = OldDetail(vec3<f32>(0.0), 0.0);
  var weight = oneCrossing(dir);
  if (weight <= 0.0) {
    return none;
  }
  let reach = crossing.reach;
  let point = origin.xz + dir.xz * reach;
  let radius = length(point);
  if (reach <= 0.0 || radius >= light.mapRadius) {
    return none;
  }
  // Only where the ray is on the disc's surface there.
  weight *= 1.0 - smoothstep(MISS_HEIGHTS.x, MISS_HEIGHTS.y, abs(crossing.miss) / (light.heightOld * flare(radius)));
  if (weight <= 0.0) {
    return none;
  }
  let width = weight * DETAIL_HEIGHTS * light.heightOld * flare(radius);
  let footprint = max(pixelAngle * reach, 2.0 * light.mapRadius / f32(textureDimensions(lightTex).x));
  let uvPerUnit = 0.5 / light.mapRadius;
  let uv = point * uvPerUnit + 0.5;
  let along = normalize(dir.xz + vec2<f32>(1e-6, 0.0));
  let across = vec2<f32>(-along.y, along.x);
  let broad = max(footprint, width);
  let fine = textureSampleGrad(lightTex, lightSmp, uv, 0,
    along * (footprint / abs(crossing.slope) * uvPerUnit), across * (footprint * uvPerUnit)).rgb;
  let coarse = oldRead(uv, along, across, broad, 0.0);
  return OldDetail(weight * (fine - coarse), width);
}

struct DiscLight {
  old: vec3<f32>,
  young: vec3<f32>,
}

// How far the eye is out of the dust layer: 1 where the whole column lies beyond it.
fn outsideDust(eye: vec3<f32>) -> f32 {
  return smoothstep(OUTSIDE_HEIGHTS.x, OUTSIDE_HEIGHTS.y, abs(eye.y) / central.dustHeight);
}

// How much of a ray's light is taken by the populations' heights rather than evenly mixed
// with the dust, for a ray that crosses the disc's surface. One along the plane meets
// each height's light and dust evenly mixed.
fn byHeight(dir: vec3<f32>, crossing: WarpCrossing, radius: f32) -> f32 {
  if (crossing.reach <= 0.0) {
    return 0.0;
  }
  return oneCrossing(dir)
    * (1.0 - smoothstep(MISS_HEIGHTS.x, MISS_HEIGHTS.y, abs(crossing.miss) / (light.heightOld * flare(radius))));
}

// The whole column's V-band depth on the pixel's ray, bilinear by hand: the dust map is
// 32-bit float. The transmittance lanes hold it only while every slice edge clears the dust.
fn columnDepth(uv: vec2<f32>) -> f32 {
  let size = vec2<i32>(textureDimensions(dustMapTex));
  let texel = uv * vec2<f32>(size) - 0.5;
  let corner = floor(texel);
  let part = texel - corner;
  let low = clamp(vec2<i32>(corner), vec2<i32>(0), size - 1);
  let high = clamp(vec2<i32>(corner) + 1, vec2<i32>(0), size - 1);
  let tau = mix(
    mix(textureLoad(dustMapTex, low, 0), textureLoad(dustMapTex, vec2<i32>(high.x, low.y), 0), part.x),
    mix(textureLoad(dustMapTex, vec2<i32>(low.x, high.y), 0), textureLoad(dustMapTex, high, 0), part.x),
    part.y,
  );
  return dot(tau, vec4<f32>(1.0));
}

// A slice's share of its light that is seen: 'even' as the splats have it, or each
// population's through its own side of the dust.
fn sliceSeen(slice: DiscLight, even: vec3<f32>, old: vec3<f32>, young: vec3<f32>, weight: f32) -> vec3<f32> {
  if (weight <= 0.0) {
    return even;
  }
  let total = slice.old + slice.young;
  let seen = (slice.old * old + slice.young * young) / max(total, vec3<f32>(1e-20));
  return mix(even, select(even, seen, total > vec3<f32>(1e-20)), weight);
}

// One slice's light, unattenuated: the stretch [near, far] of the ray.
fn sliceLight(origin: vec3<f32>, dir: vec3<f32>, near: f32, far: f32, pixelAngle: f32, detail: OldDetail) -> DiscLight {
  if (far <= near) {
    return DiscLight(vec3<f32>(0.0), vec3<f32>(0.0));
  }
  let cell = 2.0 * light.mapRadius / f32(textureDimensions(lightTex).x);
  // Taps crowd where the ray is near the warped mid-plane, where the light is. The
  // stretch is the box of the tallest population, many times deeper: evenly spaced, one
  // tap's travel over the map blurs a tilted disc's arms away, or leaves gaps between
  // taps that draw streaks.
  let entry = pointAt(near);
  let stride = (pointAt(far).placed - entry.placed) / f32(TAPS);
  var start = near;
  var along = vec2<f32>(1.0, 0.0);
  if (length(dir.xz) > 1e-5) {
    along = normalize(dir.xz);
  }
  let across = vec2<f32>(-along.y, along.x);
  let uvPerUnit = 0.5 / light.mapRadius;
  var sum = vec3<f32>(0.0);
  var oldSum = vec3<f32>(0.0);
  var oldColumns = 0.0;
  var heightStart = entry.height;
  for (var tap = 0u; tap < TAPS; tap++) {
    let next = pointPlaced(entry.placed + stride * f32(tap + 1u));
    let end = select(next.reach, far, tap == TAPS - 1u);
    let run = end - start;
    let travel = run * length(dir.xz);
    start = end;
    let heightEnd = next.height;
    // Sample the map at the centre of the tap's mass, pulled toward the warped
    // mid-plane: the parallel-ray and crossing limits in one quotient.
    let rise = heightEnd - heightStart;
    let crossing = 0.5 - 0.5 * (heightStart + heightEnd) * rise / (rise * rise + 12.0 * light.heightOld * light.heightOld);
    let part = clamp(crossing, 0.0, 1.0);
    let mid = end - (1.0 - part) * run;
    let point = origin + dir * mid;
    let radius = length(point.xz);
    if (radius < light.mapRadius) {
      let uv = point.xz / (2.0 * light.mapRadius) + 0.5;
      // Longer along the ray than across: one mip for both ways blurs both.
      let footprint = max(pixelAngle * mid, cell);
      let major = along * (max(travel, footprint) * uvPerUnit);
      let minor = across * (footprint * uvPerUnit);
      // Never narrower than twice the height the tap stands at.
      let broad = max(max(footprint, detail.width), DETAIL_HEIGHTS * abs(mix(heightStart, heightEnd, part)));
      let old = oldRead(uv, along, across, broad, travel);
      let amounts = textureSampleGrad(lightTex, lightSmp, uv, 1, major, minor).rg;
      let young = youngLight(amounts);
      let thickened = flare(radius);
      // Ends at liftRadius, so the disc past the bulge keeps its own height.
      let inside = saturate(1.0 - radius * radius / (light.liftRadius * light.liftRadius));
      let nearCentre = inside * inside;
      let lifted = light.liftShare * nearCentre;
      let tail = light.tailShare * nearCentre;
      let oldColumn = (1.0 - lifted - tail) * columnBetween(heightStart, heightEnd, light.heightOld * thickened, run)
        + lifted * columnBetween(heightStart, heightEnd, light.liftHeight, run)
        + tail * columnBetween(heightStart, heightEnd, light.tailHeight, run);
      oldSum += old * oldColumn;
      oldColumns += oldColumn;
      sum += young * columnBetween(heightStart, heightEnd, light.heightYoung * thickened, run);
    }
    heightStart = heightEnd;
  }
  return DiscLight(max(oldSum + detail.excess * oldColumns, vec3<f32>(0.0)), sum);
}

fn sliceColour(slice: DiscLight) -> vec3<f32> {
  return colourAtStrength(slice.old + slice.young, uniforms.colourStrength);
}

@fragment
fn fs(input: LightMapOut) -> @location(0) vec4<f32> {
  let dir = cameraRayFromNdc(input.ndc, uniforms.camRight.xyz, uniforms.camUp.xyz, uniforms.camFwd.xyz, uniforms.frustum);
  let origin = uniforms.eye.xyz;
  // Lanes: dustTransmit/io.wesl.
  let dustUv = input.pos.xy / uniforms.counts2.zw;
  let layer0 = textureSampleLevel(dustTransmitTex, dustTransmitSmp, dustUv, 0, 0.0);
  let layer1 = textureSampleLevel(dustTransmitTex, dustTransmitSmp, dustUv, 1, 0.0);
  let layer2 = textureSampleLevel(dustTransmitTex, dustTransmitSmp, dustUv, 2, 0.0);
  let near = layer0.rgb;
  let second = vec3<f32>(layer0.a, layer1.rg);
  let third = vec3<f32>(layer1.ba, layer2.r);
  let far = layer2.gba;
  // The bodies reach far outside the map's box.
  let cuts = sliceEdges(origin, dir);
  // Out of the dust, the whole column and what is left of light behind all of it.
  let outside = outsideDust(origin);
  let half = 0.5 * columnDepth(dustUv) * uniforms.dustExtinction.xyz;
  let halfway = exp(-half);
  let clear = mix(near, vec3<f32>(1.0), outside);
  let covered = mix(far, halfway * halfway, outside);
  let bounds = layerBounds(origin, dir);
  let inBounds = bounds.x < bounds.y;
  if (inBounds) {
    profileRay(origin, dir, bounds);
  }
  // Mixed with a slice's dust the bodies would all go dark, the near half of the bulge
  // too: from outside the dust they are cut where this ray's column falls.
  var bodyCuts = max(cuts, vec3<f32>(0.0));
  var bodySecond = second;
  var bodyThird = third;
  if (inBounds && outside > 0.0) {
    let stairs = dustStairs(2.0 * half);
    bodyCuts = mix(bodyCuts, stairs.cuts, outside);
    bodySecond = mix(second, stairs.second, outside);
    bodyThird = mix(third, stairs.third, outside);
  }
  var emission = centralEmission(origin, dir, bodyCuts, clear, bodySecond, bodyThird, covered);

  if (inBounds) {
    let warp = DiscWarp(light.warpStrength, light.warpTwist, light.warpStartRadius, light.outerRadius);
    let crossing = warpCrossing(origin, dir, warp);
    let pixelAngle = (uniforms.frustum.w - uniforms.frustum.z) / uniforms.counts2.w;
    let detail = oldDetail(origin, dir, crossing, pixelAngle);
    var edges = clamp(cuts, vec3<f32>(bounds.x), vec3<f32>(bounds.y));
    let radius = length(origin.xz + dir.xz * crossing.reach);
    let weight = outside * byHeight(dir, crossing, radius);
    // Toward two halves, where the ray meets the warped plane: the outer slices empty.
    let halved = vec3<f32>(bounds.x, clamp(crossing.reach, bounds.x, bounds.y), bounds.y);
    edges = mix(edges, halved, weight);
    let nearest = sliceLight(origin, dir, bounds.x, edges.x, pixelAngle, detail);
    let before = sliceLight(origin, dir, edges.x, edges.y, pixelAngle, detail);
    let behind = sliceLight(origin, dir, edges.y, edges.z, pixelAngle, detail);
    let furthest = sliceLight(origin, dir, edges.z, bounds.y, pixelAngle, detail);
    var seenBefore = second;
    var seenBehind = third;
    if (weight > 0.0) {
      let through = discTransmit(half, radius, central.dustHeight);
      seenBefore = sliceSeen(before, second, through.old.front, through.young.front, weight);
      seenBehind = sliceSeen(behind, third, halfway * through.old.back, halfway * through.young.back, weight);
    }
    emission += sliceColour(nearest) * clear + sliceColour(before) * seenBefore
      + sliceColour(behind) * seenBehind + sliceColour(furthest) * covered;
  }
  return vec4<f32>(emission * uniforms.eye.w * uniforms.debugView.w, 0.0);
}
