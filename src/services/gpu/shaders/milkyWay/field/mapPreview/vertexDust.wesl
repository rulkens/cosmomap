// mapPreview/vertexDust.wesl — the dust column square's disc.

import package::milkyWay::field::dustColumnRead::layer;
import package::milkyWay::field::discWarp::DiscWarp;
import package::milkyWay::field::mapPreview::discMesh::discVertex;
import package::milkyWay::field::mapPreview::io::MapPreviewOut;

@vertex
fn vs(@builtin(vertex_index) vertexIndex: u32) -> MapPreviewOut {
  let warp = DiscWarp(layer.warpStrength, layer.warpTwist, layer.warpStartRadius, layer.rMax);
  return discVertex(vertexIndex, layer.rMax, warp);
}
