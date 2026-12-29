// orbitTrail/ribbon.wesl — the ribbon the visual ('vertex.wesl') and pick
// ('vertexPick.wesl') stages share: one orbit arc as a screen-space strip.

import package::bodies::orbitTrail::constants::CLOSED_SPAN_EPS;
import package::bodies::orbitTrail::constants::MARGIN_PX;
import package::bodies::orbitTrail::constants::SEGMENTS;
import package::bodies::orbitTrail::io::OrbitInstance;
import package::bodies::orbitTrail::io::VSOut;
import package::lib::math::PI;
import package::lib::math::TAU;

fn sampleAnomaly(inst: OrbitInstance, sampleIndex: u32) -> f32 {
  return inst.arc.x + inst.arc.y * f32(sampleIndex) / f32(SEGMENTS);
}

// The padded vec4 stores clip.w in its THIRD slot - (x, y, w, 0) - so the
// swizzle is .xyz, never .xyw: the .w lane is the zero pad, and reading it
// makes p.z zero, which silently collapses every vertex to (0,0,0,0).
fn ribbonClip(inst: OrbitInstance, sampleIndex: u32) -> vec3<f32> {
  let eccentricAnomaly = sampleAnomaly(inst, sampleIndex);
  return inst.cc.xyz + cos(eccentricAnomaly) * inst.ac.xyz + sin(eccentricAnomaly) * inst.bc.xyz; // clip (x, y, w)
}

// Perspective divide; valid everywhere here — the CPU arc clip guarantees
// clip.z (== clip.w) > 0 for every sample index. Pixels here are centre-
// origin, y-up, unlike the fragment's top-left, y-down framebuffer (V) —
// an isometry apart, so widths agree; never add a directional quantity here.
fn clipToPixel(clip: vec3<f32>, viewportPx: vec2<f32>) -> vec2<f32> {
  return (clip.xy / clip.z) * 0.5 * viewportPx;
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
  let closed = inst.arc.y >= TAU - CLOSED_SPAN_EPS;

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

  out.ginv0 = inst.ginv0.xyz;
  out.ginv1 = inst.ginv1.xyz;
  out.ginv2 = inst.ginv2.xyz;
  out.color = inst.params.xyz;
  out.eccentricity = inst.params.w;
  out.meanAnomaly = inst.phase.x;
  out.alpha = inst.phase.y;
  out.occCentre = inst.occCentre.xyz;
  out.occMajor = inst.occMajor.xyz;
  out.occMinor = inst.occMinor.xyz;
  out.gapPx = inst.gapPx;
  // abs, so the point opposite the body interpolates PI to PI and never through 0.
  let eccentricAnomaly = sampleAnomaly(inst, sampleIndex);
  let ahead = eccentricAnomaly - inst.params.w * sin(eccentricAnomaly) - inst.phase.x;
  out.fromBody = abs(ahead - TAU * floor((ahead + PI) / TAU));
  return out;
}
