// The dust in front of one star, at the star's own height: the column map holds how
// much there is and how uneven, the sech^2 layer how much of it lies between the
// star and the eye. Populations take layerTransmit.wesl's rule instead.

import package::milkyWay::field::io::uniforms;
import package::milkyWay::field::dustColumnRead::layer;
import package::milkyWay::field::dustColumnRead::columnTex;
import package::milkyWay::field::dustColumnRead::columnSmp;
import package::milkyWay::field::dustColumnRead::layerHeight;
import package::milkyWay::field::dustColumnRead::effectiveDepth;

// The dust column over a plan point, face-on optical depth at V.
fn dustColumn(point: vec2<f32>, level: f32) -> f32 {
  if (length(point) >= layer.rMax) {
    return 0.0;
  }
  return textureSampleLevel(columnTex, columnSmp, point * (0.5 / layer.rMax) + 0.5, level).r * layer.meanColumnTau;
}

// Height of the dust's middle over the disc's surface, world units.
fn dustMiddle(point: vec2<f32>) -> f32 {
  return layerHeight(point, 1.0) * layer.height;
}

// What a star keeps: 'star' and 'eye' are their heights over the dust's middle,
// world units, 'toEye' the way between them.
fn dustKeeps(position: vec3<f32>, toEye: vec3<f32>, star: f32, eye: f32) -> vec3<f32> {
  let way = max(length(toEye), 1e-6);
  let steep = abs(toEye.y) / way;
  // A slanted ray crosses the layer over a length of plan, and meets the mean and
  // the unevenness of the column there, not one texel of it.
  let smear = 1.6 * layer.height * min(length(toEye.xz) / way / max(steep, 0.05), 12.0);
  let level = log2(max(smear * f32(textureDimensions(columnTex).x) * 0.5 / layer.rMax, 1.0));
  if (length(position.xz) >= layer.rMax) {
    return vec3<f32>(1.0);
  }
  let moments = textureSampleLevel(columnTex, columnSmp, position.xz * (0.5 / layer.rMax) + 0.5, level).rg;
  // Vertical columns of the layer on the way, times their slant. With both ends
  // at one height the share is its density there, along the way's own length.
  let below = tanh(clamp(star / layer.height, -20.0, 20.0));
  let above = tanh(clamp(eye / layer.height, -20.0, 20.0));
  let rise = (eye - star) / layer.height;
  let flat = abs(rise) < 0.02;
  let perRise = select((above - below) / select(rise, 1.0, flat), 1.0 - below * below, flat);
  let columns = min(0.5 * perRise * way / layer.height, 12.0);
  let mean = moments.x * layer.meanColumnTau * columns;
  let variance = max(moments.y - moments.x * moments.x, 0.0) * layer.meanColumnTau * layer.meanColumnTau
    * columns * columns;
  return exp(-effectiveDepth(vec4<f32>(mean), vec4<f32>(variance)).x * uniforms.dustExtinction.xyz);
}
