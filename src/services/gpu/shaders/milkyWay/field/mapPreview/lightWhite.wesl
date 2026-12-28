// mapPreview/lightWhite.wesl — measures the light map's white level; run when the map changes.

import package::milkyWay::field::lightMapLayer::io::LightMapLayer;
import package::milkyWay::field::mapPreview::lightValue::lightValue;
import package::milkyWay::field::mapPreview::white::countTexel;
import package::milkyWay::field::mapPreview::white::whiteLevel;
import package::milkyWay::field::mapPreview::white::MEASURED_SIDE;

@group(0) @binding(27) var<uniform> light: LightMapLayer;
@group(0) @binding(28) var lightTex: texture_2d_array<f32>;
@group(0) @binding(30) var<storage, read_write> whiteOut: array<f32, 1>;

@compute @workgroup_size(1)
fn cs() {
  measure(1.0);
}

// The young preview's level leaves the old stars out.
@compute @workgroup_size(1)
fn csYoung() {
  measure(0.0);
}

fn measure(oldWeight: f32) {
  var level = 0;
  while (textureDimensions(lightTex, level).x > MEASURED_SIDE) {
    level++;
  }
  let side = textureDimensions(lightTex, level);
  for (var row = 0u; row < side.y; row++) {
    for (var column = 0u; column < side.x; column++) {
      let texel = vec2<u32>(column, row);
      let old = textureLoad(lightTex, texel, 0, level).rgb * oldWeight;
      countTexel(lightValue(light, old, textureLoad(lightTex, texel, 1, level).rg));
    }
  }
  whiteOut[0] = whiteLevel();
}
