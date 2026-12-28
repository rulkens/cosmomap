// dustMapLayer/fragment.wesl — the map-read dust, integrated per pixel ray into
// the splats' four depth slices. Near the eye density is read from the camera
// window (dustWindowBake.wesl); beyond it, column(x,z) * S(x, y - warp, z), S as
// the column's cumulative fraction by height (dustShapeBake.wesl). Taps are
// placed from the ray's entry into the layer, never by dividing its length: a
// spacing that follows the far end shows as ripples and step edges from inside.
// A pixel averages transmittance, not depth, so each slice holds its rise of the
// ray's effective depth, from the column's mean and variance under the pixel.

import package::milkyWay::field::dustMapLayer::io::DustLayerOut;
import package::milkyWay::field::io::uniforms;
import package::milkyWay::field::discWarp::DiscWarp;
import package::milkyWay::field::discWarp::warpHeight;
import package::milkyWay::field::discWarp::warpRise;
import package::milkyWay::field::dustWindowCode::decodeDensity;
import package::lib::camera::cameraRayFromNdc;
import package::milkyWay::field::sliceEdges::sliceEdges;
import package::milkyWay::field::dustColumnRead::layer;
import package::milkyWay::field::dustColumnRead::columnSmp;
import package::milkyWay::field::dustColumnRead::columnAt;
import package::milkyWay::field::dustColumnRead::effectiveDepth;
import package::milkyWay::field::dustColumnRead::shapeTex;
import package::milkyWay::field::dustShapeCode::SPAN;
import package::milkyWay::field::dustShapeCode::STEPS;
import package::milkyWay::field::dustShapeCode::shapeShare;

@group(0) @binding(23) var windowTex: texture_3d<f32>;
@group(0) @binding(24) var windowSmp: sampler; // x and z repeat

// Straight pieces the ray is cut into to find where it is inside the warped layer.
const SEGMENTS: u32 = 12u;
// A tap's length, as a share of its distance past the layer's entry.
const TAP_GROWTH: f32 = 0.07;
// Most height (in H) one tap climbs: the shape is read at one plan point.
const HEIGHT_STEP: f32 = 0.45;
// Loop guard; the last tap takes whatever is left.
const TAP_CEILING: u32 = 256u;
// Added to that distance so taps do not crowd the entry (~400 pc).
const NEAR_SOFTENING: f32 = 0.25;
// Depth saturates here and the march stops. Stopping without saturating draws contour
// lines: a pixel's depth then jumps with which tap crossed.
const OPAQUE_DEPTH: f32 = 7.0;
// Pixel footprints one tap covers along the ray before another is added.
const TAP_ANISOTROPY: f32 = 2.0;
const MAX_ANISOTROPY: f32 = 16.0;

// Out to a few window radii: longer shells show as stripes on the layer seen from
// over it. Never make tap lengths depend on the eye's height: each tap ends where
// the last one did plus a share of it, so a small change of share slides every
// far tap, and the dust rearranges as the eye moves.
const OUTER_TAP_GROWTH: f32 = 0.04;

// Inside the window: the shortest tap in voxels, and its growth with distance.
const WINDOW_TAP_CELLS: f32 = 1.0;
const WINDOW_TAP_GROWTH: f32 = 0.022;

// The window's density (column share per H) at a point 'height' H over the
// mid-plane, filtered for a stretch of the ray 'stretch' world units long.
fn windowAt(planPos: vec2<f32>, height: f32, stretch: f32) -> f32 {
  let dims = vec3<f32>(textureDimensions(windowTex));
  let level = height / (layer.windowLevelStep * dims.y) + 0.5;
  if (level <= 0.0 || level >= 1.0) {
    return 0.0;
  }
  let across = planPos / (layer.windowCell * dims.x);
  let lod = log2(max(stretch / (2.0 * layer.windowCell), 1.0));
  return decodeDensity(textureSampleLevel(windowTex, windowSmp, vec3<f32>(across.x, level, across.y), lod).r);
}

// Height over the warped mid-plane in H.
fn heightAt(point: vec3<f32>) -> f32 {
  let radius = length(point.xz);
  let warp = DiscWarp(layer.warpStrength, layer.warpTwist, layer.warpStartRadius, layer.rMax);
  return (point.y - warpHeight(radius, atan2(point.z, point.x), warp)) / layer.height;
}

// The ray's [near, far] through the box that holds the whole warped layer; near > far is a miss.
fn layerBounds(origin: vec3<f32>, dir: vec3<f32>) -> vec2<f32> {
  let miss = vec2<f32>(1.0, 0.0);
  let span = max(1e-4, layer.rMax - layer.warpStartRadius);
  let rel = max(layer.rMax - layer.warpStartRadius, 0.0) / span;
  let warpMax = layer.warpStrength * layer.rMax * 0.4 * warpRise(rel);
  let halfHeight = SPAN * layer.height + warpMax;
  var bounds = vec2<f32>(0.0, 1e9);

  if (abs(dir.y) > 1e-6) {
    let segStart = (-halfHeight - origin.y) / dir.y;
    let segEnd = (halfHeight - origin.y) / dir.y;
    bounds = vec2<f32>(max(bounds.x, min(segStart, segEnd)), min(bounds.y, max(segStart, segEnd)));
  } else if (abs(origin.y) > halfHeight) {
    return miss;
  }

  let horizontalSq = dot(dir.xz, dir.xz);
  if (horizontalSq > 1e-10) {
    let closest = -dot(origin.xz, dir.xz) / horizontalSq;
    // From the closest-approach offset: b^2 - c cancels for a far eye.
    let offset = origin.xz + dir.xz * closest;
    let halfSq = (layer.rMax * layer.rMax - dot(offset, offset)) / horizontalSq;
    if (halfSq <= 0.0) {
      return miss;
    }
    let half = sqrt(halfSq);
    bounds = vec2<f32>(max(bounds.x, closest - half), min(bounds.y, closest + half));
  } else if (dot(origin.xz, origin.xz) > layer.rMax * layer.rMax) {
    return miss;
  }
  return bounds;
}

@fragment
fn fs(input: DustLayerOut) -> @location(0) vec4<f32> {
  let dir = cameraRayFromNdc(input.ndc, uniforms.camRight.xyz, uniforms.camUp.xyz, uniforms.camFwd.xyz, uniforms.frustum);
  let origin = uniforms.eye.xyz;
  let bounds = layerBounds(origin, dir);
  if (bounds.x >= bounds.y || layer.meanColumnTau <= 0.0) {
    return vec4<f32>(0.0);
  }

  // The stretch inside the shape volume's span, found on straight pieces.
  var entry = bounds.y;
  var exit = bounds.x;
  let step = (bounds.y - bounds.x) / f32(SEGMENTS);
  var pieceHeight = heightAt(origin + dir * bounds.x);
  for (var piece = 0u; piece < SEGMENTS; piece++) {
    let start = bounds.x + step * f32(piece);
    let nextHeight = heightAt(origin + dir * (start + step));
    var lowest = 0.0;
    var highest = 1.0;
    let rise = nextHeight - pieceHeight;
    if (abs(rise) > 1e-5) {
      let segStart = (-SPAN - pieceHeight) / rise;
      let segEnd = (SPAN - pieceHeight) / rise;
      lowest = max(min(segStart, segEnd), 0.0);
      highest = min(max(segStart, segEnd), 1.0);
    } else if (abs(pieceHeight) > SPAN) {
      highest = 0.0;
    }
    if (highest > lowest) {
      entry = min(entry, start + step * lowest);
      exit = max(exit, start + step * highest);
    }
    pieceHeight = nextHeight;
  }

  let horizontal = length(dir.xz);
  var along = vec2<f32>(1.0, 0.0);
  if (horizontal > 1e-5) {
    along = dir.xz / horizontal;
  }
  // World units a pixel of this map spans per unit of depth.
  let pixelAngle = (uniforms.frustum.w - uniforms.frustum.z) / uniforms.counts2.y;
  // Tap length per unit of depth below which a tap covers too few pixels to split.
  let shortest = TAP_ANISOTROPY * pixelAngle / max(horizontal, 1e-5);
  let climb = HEIGHT_STEP * layer.height / max(abs(dir.y), 1e-5);

  let cuts = sliceEdges(origin, dir);
  var tau = vec4<f32>(0.0);
  // Running over the ray, near to far.
  var rayMean = 0.0;
  var rayVariance = 0.0;
  var rayDepth = 0.0;
  var lastPlan = origin.xz;
  let perMass = layer.meanColumnTau;
  let uvPerUnit = 0.5 / layer.rMax;
  // Tap ends depend only on the entry, so neighbouring rays cut the map at
  // nearly the same distances; only the last tap differs, continuously.
  var segStart = entry;
  var heightStart = heightAt(origin + dir * entry);
  for (var tap = 1u; tap <= TAP_CEILING; tap++) {
    if (segStart >= exit || rayDepth >= OPAQUE_DEPTH) {
      break;
    }
    var growth = TAP_GROWTH;
    if (layer.windowRadius > 0.0) {
      growth = mix(OUTER_TAP_GROWTH, TAP_GROWTH, smoothstep(2.0, 4.0, segStart / layer.windowRadius));
    }
    let shell = max(growth, shortest) * (segStart - entry + NEAR_SOFTENING);
    var advance = min(shell, max(climb, shortest * segStart));
    if (segStart < 1.2 * layer.windowRadius) {
      let near = max(WINDOW_TAP_CELLS * layer.windowCell, WINDOW_TAP_GROWTH * segStart);
      advance = min(advance, mix(near, advance, smoothstep(0.7, 1.2, segStart / layer.windowRadius)));
    }
    var segEnd = segStart + advance;
    if (segEnd >= exit || tap == TAP_CEILING) {
      segEnd = exit;
    }
    let heightEnd = heightAt(origin + dir * segEnd);
    let mid = 0.5 * (segStart + segEnd);
    let point = origin + dir * mid;
    let footprint = pixelAngle * mid;
    // The window's share of this tap: all of it near the eye, none past its radius.
    var near = 0.0;
    if (layer.windowRadius > 0.0) {
      near = 1.0 - smoothstep(0.6, 1.0, mid / layer.windowRadius);
    }
    // Lengths of the tap in each depth slice, in H.
    let edges = vec4<f32>(segStart, clamp(cuts, vec3<f32>(segStart), vec3<f32>(segEnd)));
    let next = vec4<f32>(edges.yzw, segEnd);
    let lengths = max(next - edges, vec4<f32>(0.0)) / layer.height;
    // Column share per H: the map's, and the window's where it reaches.
    var mapDensity = 0.0;
    var variance = 0.0;
    var minor = footprint;
    if (near < 1.0) {
      // The share of the column between the tap's two heights, read over at least
      // one level step so a level ray sees a density.
      let span = max(abs(heightEnd - heightStart), 2.0 * SPAN / STEPS);
      let middle = 0.5 * (heightStart + heightEnd);
      // Along the ray a tap stands for its whole stretch of map.
      let reach = max(footprint, (segEnd - segStart) * horizontal);
      let shapeMajor = along * (reach * uvPerUnit);
      let shapeMinor = vec2<f32>(-along.y, along.x) * (max(footprint, reach / MAX_ANISOTROPY) * uvPerUnit);
      let uv = point.xz * uvPerUnit + 0.5;
      let inside = shapeShare(shapeTex, columnSmp, uv, middle - 0.5 * span, middle + 0.5 * span, shapeMajor, shapeMinor);
      if (inside > 0.0) {
        // The pixel plus the tap's own travel over the map.
        let major = footprint + (segEnd - segStart) * horizontal;
        minor = max(footprint, major / MAX_ANISOTROPY);
        let column = columnAt(point.xz, along, major, minor);
        mapDensity = column.x * inside / span * (1.0 - near);
        variance = max(column.y - column.x * column.x, 0.0) * pow(inside / span * (1.0 - near), 2.0);
      }
    }
    var density = mapDensity;
    if (near > 0.0) {
      density += near * windowAt(point.xz, 0.5 * (heightStart + heightEnd), segEnd - segStart);
    }
    if (density > 0.0) {
      let share = lengths * perMass;
      let passed = vec4<f32>(share.x, share.x + share.y, share.x + share.y + share.z, share.x + share.y + share.z + share.w);
      // A tap sweeping several footprints of map averages some of its own spread away;
      // over the column the last tap saw, spreads add, over new ground, variances.
      let spread = sqrt(variance / max(1.0, (segEnd - segStart) * horizontal / minor));
      let apart = clamp(distance(point.xz, lastPlan) / minor, 0.0, 1.0);
      let means = rayMean + passed * density;
      let added = passed * spread;
      let variances = rayVariance + added * (added + 2.0 * (1.0 - apart) * sqrt(rayVariance));
      let depths = min(effectiveDepth(means, variances), vec4<f32>(OPAQUE_DEPTH));
      // Running maximum: a slice never takes depth back from a nearer one.
      let first = max(rayDepth, depths.x);
      let second = max(first, depths.y);
      let third = max(second, depths.z);
      let fourth = max(third, depths.w);
      tau += vec4<f32>(first - rayDepth, second - first, third - second, fourth - third);
      rayMean = means.w;
      rayVariance = variances.w;
      rayDepth = fourth;
      lastPlan = point.xz;
    }
    segStart = segEnd;
    heightStart = heightEnd;
  }
  return tau;
}
