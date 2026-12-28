// lightMapRead.wesl — the light map and its colours, shared by the march over it
// (lightMapLayer/) and the field's composite (dustSharpen/).

import package::milkyWay::field::lightMapLayer::io::LightMapLayer;
import package::milkyWay::field::io::uniforms;
import package::milkyWay::field::colourStrength::lineDial;
import package::milkyWay::field::layerTransmit::LayerHalves;
import package::milkyWay::field::layerTransmit::layerTransmit;
import package::milkyWay::field::layerTransmit::screenShare;

@group(0) @binding(27) var<uniform> light: LightMapLayer;
// Layer 0 old: linear surface brightness, face-on. Layer 1: young and line light amounts.
// Layer 2: old again, blurred round for broad reads.
@group(0) @binding(28) var lightTex: texture_2d_array<f32>;
@group(0) @binding(29) var lightSmp: sampler;

// The v2 field's flare, so both models' discs match.
fn flare(radius: f32) -> f32 {
  return light.flareFloor + light.discFlareRadius / (radius + light.discFlareRadius);
}

// Layer 1's two amounts, stars and line light, as one colour.
fn youngLight(amounts: vec2<f32>) -> vec3<f32> {
  return amounts.r * light.youngTint
    + amounts.g * light.lineStrength * lineDial(uniforms.colourStrength) * light.lineTint;
}

struct DiscTransmit {
  old: LayerHalves,
  young: LayerHalves,
}

// A standard deviation of height over a sech^2 height is pi / sqrt(12).
const HEIGHT_PER_DEVIATION: f32 = 1.1027;

// The old light's shares in its lifted and tail heights at a radius of the disc. They end at
// liftRadius, so the disc past the bulge keeps its own height.
fn liftedShares(radius: f32) -> vec2<f32> {
  let inside = saturate(1.0 - radius * radius / (light.liftRadius * light.liftRadius));
  return vec2<f32>(light.liftShare, light.tailShare) * inside * inside;
}

// What gets through each half of a dust column 'half' deep, per population, at a radius
// of the disc; 'dustHeight' is the dust's sech^2 height. The old light's three heights
// as the march has them.
fn discTransmit(half: vec3<f32>, radius: f32, dustHeight: f32) -> DiscTransmit {
  let perDust = HEIGHT_PER_DEVIATION / dustHeight;
  let thickened = flare(radius);
  let shares = liftedShares(radius);
  let lifted = shares.x;
  let tail = shares.y;
  var old = layerTransmit(half, light.heightOld * thickened * perDust);
  if (lifted + tail > 0.0) {
    let body = layerTransmit(half, light.liftHeight * perDust);
    let halo = layerTransmit(half, light.tailHeight * perDust);
    let disc = 1.0 - lifted - tail;
    old.front = disc * old.front + lifted * body.front + tail * halo.front;
    old.back = disc * old.back + lifted * body.back + tail * halo.back;
  }
  return DiscTransmit(old, layerTransmit(half, light.heightYoung * thickened * perDust));
}

// layerTransmit.wesl's screen share of the whole column, old and young.
fn discScreenShare(radius: f32, dustHeight: f32) -> vec2<f32> {
  let perDust = HEIGHT_PER_DEVIATION / dustHeight;
  let thickened = flare(radius);
  let shares = liftedShares(radius);
  var old = screenShare(light.heightOld * thickened * perDust);
  if (shares.x + shares.y > 0.0) {
    old = (1.0 - shares.x - shares.y) * old + shares.x * screenShare(light.liftHeight * perDust)
      + shares.y * screenShare(light.tailHeight * perDust);
  }
  return vec2<f32>(old, screenShare(light.heightYoung * thickened * perDust));
}
