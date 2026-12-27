// mapPreview/youngFragment.wesl — the light map's young stars and line light, each in the
// colour the layer draws it, brightness stretched as the grey previews' is.

import package::milkyWay::field::lightMapLayer::io::LightMapLayer;
import package::milkyWay::field::mapPreview::lightValue::LUMA;
import package::milkyWay::field::mapPreview::lightValue::lightValue;
import package::milkyWay::field::mapPreview::io::MapPreviewOut;

@group(0) @binding(27) var<uniform> light: LightMapLayer;
@group(0) @binding(28) var lightTex: texture_2d_array<f32>;
@group(0) @binding(29) var lightSmp: sampler;
@group(0) @binding(30) var<storage, read> white: array<f32, 1>;

@fragment
fn fs(input: MapPreviewOut) -> @location(0) vec4<f32> {
  let amounts = textureSample(lightTex, lightSmp, input.uv, 1).rg;
  let value = lightValue(light, vec3<f32>(0.0), amounts);
  let colour = amounts.x * light.youngTint + amounts.y * light.lineStrength * light.lineTint;
  // The square root is of the brightness alone, so the hue stays the mix's own.
  let stretch = sqrt(saturate(value / white[0])) / max(dot(colour, LUMA), 1e-30);
  return vec4<f32>(colour * stretch, 1.0);
}
