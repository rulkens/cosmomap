// dustMapLayer/vertex.wesl — one triangle over the dust map, carrying NDC for the ray.

import package::milkyWay::field::dustMapLayer::io::DustLayerOut;
import package::lib::fullscreenTri::fullscreenVertex;

@vertex
fn vs(@builtin(vertex_index) vertexIndex: u32) -> DustLayerOut {
  let full = fullscreenVertex(vertexIndex);
  var out: DustLayerOut;
  out.pos = full.pos;
  out.ndc = full.pos.xy;
  return out;
}
