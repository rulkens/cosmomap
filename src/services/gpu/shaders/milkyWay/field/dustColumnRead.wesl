// dustColumnRead.wesl — the layer's column square and the two reads of it that the
// dust map pass (dustMapLayer) and the field's composite (dustSharpen) share.

import package::milkyWay::field::dustMapLayer::io::DustLayer;
import package::milkyWay::field::dustShapeCode::SPAN;
import package::milkyWay::field::dustShapeCode::STEPS;
import package::milkyWay::field::dustShapeCode::layerShort;

@group(0) @binding(19) var<uniform> layer: DustLayer;
@group(0) @binding(20) var columnTex: texture_2d<f32>;
@group(0) @binding(21) var columnSmp: sampler; // anisotropic
@group(0) @binding(22) var shapeTex: texture_2d_array<f32>; // a layer per height step

// The height, in H, that half of the dust at a plan point lies under: where its
// layer sits off the mid-plane. A line through the two levels from 0 up.
fn layerHeight(planPos: vec2<f32>, level: f32) -> f32 {
  let uv = planPos * (0.5 / layer.rMax) + 0.5;
  let middle = u32(STEPS) / 2u;
  let pair = textureSampleLevel(shapeTex, columnSmp, uv, middle, level).rg;
  let below = 0.5 - layerShort(middle) - pair.r;
  return clamp(below / max(pair.g - pair.r, 0.02) * (2.0 * SPAN / STEPS), -1.0, 1.0);
}

// The column's mean and mean square at a disc-plane point, filtered over an ellipse 'major' long along
// 'along' and 'minor' wide (world units). The one read of the map: finer windows
// around the camera belong in here.
fn columnAt(planPos: vec2<f32>, along: vec2<f32>, major: f32, minor: f32) -> vec2<f32> {
  let uvPerUnit = 0.5 / layer.rMax;
  let across = vec2<f32>(-along.y, along.x);
  return textureSampleGrad(
    columnTex, columnSmp, planPos * uvPerUnit + 0.5,
    along * (major * uvPerUnit), across * (minor * uvPerUnit),
  ).rg;
}

// -ln of the mean transmittance over a gamma-distributed optical depth.
fn effectiveDepth(mean: vec4<f32>, variance: vec4<f32>) -> vec4<f32> {
  let theta = variance / max(mean, vec4<f32>(1e-6));
  // The series where the quotient loses its precision.
  return mean * select(1.0 - 0.5 * theta, log(1.0 + theta) / theta, theta > vec4<f32>(1e-3));
}
