// mapPreview/vertexLight.wesl — the light map square's disc.

import package::milkyWay::field::lightMapLayer::io::LightMapLayer;
import package::milkyWay::field::discWarp::DiscWarp;
import package::milkyWay::field::mapPreview::discMesh::discVertex;
import package::milkyWay::field::mapPreview::io::MapPreviewOut;

@group(0) @binding(27) var<uniform> light: LightMapLayer;

@vertex
fn vs(@builtin(vertex_index) vertexIndex: u32) -> MapPreviewOut {
  let warp = DiscWarp(light.warpStrength, light.warpTwist, light.warpStartRadius, light.outerRadius);
  return discVertex(vertexIndex, light.mapRadius, warp);
}
