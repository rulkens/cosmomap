// mapPreview/lightValue.wesl — a light map texel as one brightness: old stars, young
// stars and line light, in the colours the layer draws them.

import package::milkyWay::field::lightMapLayer::io::LightMapLayer;

const LUMA: vec3<f32> = vec3<f32>(0.2126, 0.7152, 0.0722);

fn lightValue(light: LightMapLayer, old: vec3<f32>, amounts: vec2<f32>) -> f32 {
  return dot(old + amounts.x * light.youngTint + amounts.y * light.lineStrength * light.lineTint, LUMA);
}
