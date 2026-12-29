// orbitTrail/ribbon.wesl — the ribbon the visual ('vertex.wesl') and pick
// ('vertexPick.wesl') stages share: one orbit arc as a screen-space strip.

import package::bodies::orbitTrail::conic::orbitPoint;
import package::bodies::orbitTrail::constants::CLOSED_SPAN_EPS;
import package::bodies::orbitTrail::constants::MARGIN_PX;
import package::bodies::orbitTrail::constants::SEGMENTS;
import package::bodies::orbitTrail::io::OrbitInstance;
import package::bodies::orbitTrail::io::VSOut;
import package::lib::math::TAU;

// Radians of eccentric anomaly from the nearest point: equal steps of 'u' space the samples
// logarithmically near the eye and evenly from far off.
fn sampleFromNearest(inst: OrbitInstance, sampleIndex: u32) -> f32 {
  return inst.arc.z * sinh(mix(inst.arc.x, inst.arc.y, f32(sampleIndex) / f32(SEGMENTS)));
}

// The clip basis lanes are (x, y, w): there is no z.
fn ribbonClip(inst: OrbitInstance, sampleIndex: u32) -> vec3<f32> {
  return orbitPoint(sampleFromNearest(inst, sampleIndex), inst.nearClip, inst.tangentClip, inst.radialClip);
}

// Perspective divide; valid everywhere here — the CPU arc clip guarantees
// clip.z (== clip.w) > 0 for every sample index. Pixels here are centre-
// origin, y-up, unlike the fragment's top-left, y-down framebuffer (V) —
// an isometry apart, so widths agree; never add a directional quantity here.
fn clipToPixel(clip: vec3<f32>, viewportPx: vec2<f32>) -> vec2<f32> {
  return (clip.xy / clip.z) * 0.5 * viewportPx;
}

// A clip (x, y, w) basis vector in homogeneous framebuffer px (top-left origin, y-down).
fn pixelBasis(clip: vec3<f32>, viewportPx: vec2<f32>) -> vec3<f32> {
  return vec3<f32>(0.5 * (clip.x + clip.z) * viewportPx.x, 0.5 * (clip.z - clip.y) * viewportPx.y, clip.z);
}

// Bounded neighbour reach — only bites at an open arc's end, far off-screen.
fn clampReach(neighbourPx: vec2<f32>, ownPx: vec2<f32>, maxPx: f32) -> vec2<f32> {
  let toNeighbour = neighbourPx - ownPx;
  let len = length(toNeighbour);
  return select(neighbourPx, ownPx + toNeighbour * (maxPx / len), len > maxPx);
}

// Rasterizes each orbit arc as a screen-space ribbon. Two triangles per quad,
// keyed by (sample offset 0|1, side -1|+1); winding is irrelevant
// ('cullMode: none'). Corner positions are a pure function of the sample
// index, so the two quads sharing a sample abut exactly — no additive seam.
// 'halfStrokePx' is the half width the fragment keeps; 'maxReachPx' bounds a
// neighbour's distance. Both are the caller's: the pick's 1x1 viewport says
// nothing about how far a curve reaches on the canvas.
fn ribbonVertex(vid: u32, inst: OrbitInstance, halfStrokePx: f32, maxReachPx: f32) -> VSOut {
  var out: VSOut;

  let segment = vid / 6u;
  let corner = vid % 6u;
  var cornerOffset = array<u32, 6>(0u, 0u, 1u, 1u, 0u, 1u);
  var cornerSide = array<f32, 6>(-1.0, 1.0, -1.0, -1.0, 1.0, 1.0);
  let offset = cornerOffset[corner];
  let side = cornerSide[corner];

  let viewportPx = vec2<f32>(inst.phase.z, inst.phase.w);
  let closed = sampleFromNearest(inst, SEGMENTS) - sampleFromNearest(inst, 0u) >= TAU - CLOSED_SPAN_EPS;

  // Own sample and its true neighbours. Closed strips index modulo SEGMENTS
  // (sample SEGMENTS is then BIT-IDENTICAL to sample 0, keeping the seam
  // exact); open arcs clamp, degenerating the end tangents to the one-sided
  // chord along the arc itself.
  let rawSampleIndex = segment + offset;
  let sampleIndex = select(rawSampleIndex, rawSampleIndex % SEGMENTS, closed);
  let prevIdx = select(max(sampleIndex, 1u) - 1u, (sampleIndex + SEGMENTS - 1u) % SEGMENTS, closed);
  let nextIdx = select(min(sampleIndex + 1u, SEGMENTS), (sampleIndex + 1u) % SEGMENTS, closed);

  let ownRaw = ribbonClip(inst, sampleIndex);
  let ownPx = clipToPixel(ownRaw, viewportPx);
  var prevPx = clipToPixel(ribbonClip(inst, prevIdx), viewportPx);
  var nextPx = clipToPixel(ribbonClip(inst, nextIdx), viewportPx);
  prevPx = clampReach(prevPx, ownPx, maxReachPx);
  nextPx = clampReach(nextPx, ownPx, maxReachPx);

  let chord = nextPx - prevPx;
  let tangent = chord / max(length(chord), 1e-20);
  let normal = vec2<f32>(-tangent.y, tangent.x);
  // sag is the second difference of the chord: a segment turning faster than
  // the sampling tracks widens its own band, so the curve stays inside it.
  let sag = abs(dot(0.5 * (prevPx + nextPx) - ownPx, normal));
  let halfWidth = halfStrokePx + MARGIN_PX + sag;
  let outPx = ownPx + side * halfWidth * normal;

  out.clip = vec4<f32>((outPx / (0.5 * viewportPx)) * ownRaw.z, 0.0, ownRaw.z);

  out.pxNear = pixelBasis(inst.nearClip, viewportPx);
  out.pxTangent = pixelBasis(inst.tangentClip, viewportPx);
  out.pxRadial = pixelBasis(inst.radialClip, viewportPx);
  out.color = inst.params.xyz;
  out.eccentricity = inst.params.w;
  out.meanAnomaly = inst.phase.x;
  out.alpha = inst.phase.y;
  out.nearKm = inst.nearKm;
  out.tangentKm = inst.tangentKm;
  out.radialKm = inst.radialKm;
  out.gapPx = inst.gapPx;
  // The raw index: a closed strip's last segment runs on to +PI, not back to the start.
  out.fromNearest = sampleFromNearest(inst, rawSampleIndex);
  out.nearest = vec3<f32>(inst.arc.w, inst.arc.z, (inst.arc.y - inst.arc.x) / f32(SEGMENTS));
  return out;
}
