// mapPreview/lightFragment.wesl — the light map the renderer reads, in grey.

import package::milkyWay::field::lightMapLayer::io::LightMapLayer;
import package::milkyWay::field::mapPreview::discMesh::previewGrey;
import package::milkyWay::field::mapPreview::lightValue::lightValue;
import package::milkyWay::field::mapPreview::io::MapPreviewOut;

@group(0) @binding(27) var<uniform> light: LightMapLayer;
@group(0) @binding(28) var lightTex: texture_2d_array<f32>;
@group(0) @binding(29) var lightSmp: sampler;
@group(0) @binding(30) var<storage, read> white: array<f32, 1>;

@fragment
fn fs(input: MapPreviewOut) -> @location(0) vec4<f32> {
  let old = textureSample(lightTex, lightSmp, input.uv, 0).rgb;
  let amounts = textureSample(lightTex, lightSmp, input.uv, 1).rg;
  return previewGrey(lightValue(light, old, amounts), white[0]);
}
