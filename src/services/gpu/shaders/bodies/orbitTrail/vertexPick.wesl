// orbitTrail/vertexPick.wesl — the trail pick's vertex stage: the shared ribbon,
// as wide as the hit area.

import package::bodies::orbitTrail::io::OrbitInstance;
import package::bodies::orbitTrail::pickIo::OrbitPickInstance;
import package::bodies::orbitTrail::pickIo::PickVSOut;
import package::bodies::orbitTrail::ribbon::ribbonVertex;

@vertex
fn vsPick(@builtin(vertex_index) vid: u32, inst: OrbitInstance, pick: OrbitPickInstance) -> PickVSOut {
  let ribbon = ribbonVertex(vid, inst, pick.pickPx.x, pick.pickPx.y);
  return PickVSOut(
    ribbon.clip,
    ribbon.pxNear,
    ribbon.pxTangent,
    ribbon.pxRadial,
    ribbon.nearKm,
    ribbon.tangentKm,
    ribbon.radialKm,
    pick.pickId,
    pick.pickPx.x,
    ribbon.gapPx,
    ribbon.fromNearest,
    ribbon.eccentricity,
    ribbon.meanAnomaly,
    ribbon.nearest,
  );
}
