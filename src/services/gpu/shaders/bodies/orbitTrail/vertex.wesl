// orbitTrail/vertex.wesl — vertex stage for the instanced screen-space conic
// orbit trail: one 'OrbitInstance' (io.wesl) to one 'VSOut' of the shared ribbon.

import package::bodies::orbitTrail::constants::STROKE_PX;
import package::bodies::orbitTrail::io::OrbitInstance;
import package::bodies::orbitTrail::io::VSOut;
import package::bodies::orbitTrail::ribbon::ribbonVertex;

@vertex
fn vsRibbon(@builtin(vertex_index) vid: u32, inst: OrbitInstance) -> VSOut {
  let viewportPx = vec2<f32>(inst.phase.z, inst.phase.w);
  return ribbonVertex(vid, inst, STROKE_PX, 4.0 * length(viewportPx));
}
