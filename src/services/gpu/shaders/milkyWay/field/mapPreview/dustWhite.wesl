// mapPreview/dustWhite.wesl — measures the dust column's white level; run when the map changes.

import package::milkyWay::field::dustColumnRead::columnTex;
import package::milkyWay::field::mapPreview::white::countTexel;
import package::milkyWay::field::mapPreview::white::whiteLevel;
import package::milkyWay::field::mapPreview::white::MEASURED_SIDE;

@group(0) @binding(30) var<storage, read_write> whiteOut: array<f32, 1>;

@compute @workgroup_size(1)
fn cs() {
  var level = 0;
  while (textureDimensions(columnTex, level).x > MEASURED_SIDE) {
    level++;
  }
  let side = textureDimensions(columnTex, level);
  for (var row = 0u; row < side.y; row++) {
    for (var column = 0u; column < side.x; column++) {
      countTexel(textureLoad(columnTex, vec2<u32>(column, row), level).r);
    }
  }
  whiteOut[0] = whiteLevel();
}
