// mapPreview/dustFragment.wesl — the dust column the renderer reads, in grey.

import package::milkyWay::field::dustColumnRead::columnTex;
import package::milkyWay::field::dustColumnRead::columnSmp;
import package::milkyWay::field::mapPreview::discMesh::previewGrey;
import package::milkyWay::field::mapPreview::io::MapPreviewOut;

@group(0) @binding(30) var<storage, read> white: array<f32, 1>;

@fragment
fn fs(input: MapPreviewOut) -> @location(0) vec4<f32> {
  return previewGrey(textureSample(columnTex, columnSmp, input.uv).r, white[0]);
}
