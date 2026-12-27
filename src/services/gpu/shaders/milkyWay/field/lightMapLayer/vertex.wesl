// lightMapLayer/vertex.wesl — one triangle over the field target, carrying NDC for the ray.

import package::milkyWay::field::lightMapLayer::io::LightMapOut;
import package::lib::fullscreenTri::fullscreenVertex;

@vertex
fn vs(@builtin(vertex_index) vertexIndex: u32) -> LightMapOut {
  let full = fullscreenVertex(vertexIndex);
  var out: LightMapOut;
  out.pos = full.pos;
  out.ndc = full.pos.xy;
  return out;
}
