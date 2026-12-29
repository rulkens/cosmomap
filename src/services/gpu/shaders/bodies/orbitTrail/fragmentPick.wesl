// orbitTrail/fragmentPick.wesl — stamps the trail's body into the r32uint pick
// target, on the orbit-trail depth band (lib/pickDepthBands.wesl).

import package::bodies::orbitTrail::conic::anomalyBehindBody;
import package::bodies::orbitTrail::conic::bodyGap;
import package::bodies::orbitTrail::conic::conicHit;
import package::bodies::orbitTrail::conic::orbitPoint;
import package::bodies::orbitTrail::pickIo::PickVSOut;
import package::lib::math::TAU;
import package::lib::pickDepthBands::PICK_BAND_ORBIT_TRAIL_EPS;
import package::lib::pickDepthBands::PICK_BAND_ORBIT_TRAIL_SPREAD;
import package::lib::trailOcclusion::trailClearance;

struct PickOut {
  @location(0) id: u32,
  @builtin(frag_depth) depth: f32,
};

@fragment
fn fsPick(in: PickVSOut) -> PickOut {
  let hit = conicHit(in.pxCentre, in.pxMajor, in.pxMinor, in.eccentricAnomaly, in.clip.xy, in.halfWidthPx);
  let delta = anomalyBehindBody(hit.eccentricAnomaly, in.eccentricity, in.meanAnomaly);
  // A trail that cannot be seen takes no clicks: in the gap round its body, or behind one.
  if (bodyGap(in.clip.xy, in.gapPx, min(delta, TAU - delta)) < 0.5) {
    discard;
  }
  if (trailClearance(orbitPoint(hit.eccentricAnomaly, in.occCentre, in.occMajor, in.occMinor), in.clip.xy) < 0.5) {
    discard;
  }
  // Nearer the line ranks higher, so where trails cross the closest one wins.
  let closeness = 1.0 - hit.dist / in.halfWidthPx;
  return PickOut(in.pickId, PICK_BAND_ORBIT_TRAIL_EPS * (1.0 + PICK_BAND_ORBIT_TRAIL_SPREAD * closeness));
}
