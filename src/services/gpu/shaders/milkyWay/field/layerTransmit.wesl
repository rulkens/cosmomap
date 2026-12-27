// layerTransmit.wesl — how much of a disc layer's light gets through its dust, both
// sech^2 in height (van der Kruit & Searle 1981) and each with its own height. A layer
// 'heights' times as tall as the dust has, at the height under which a share u of one
// side's light lies, v = tanh(heights * atanh(u)) of that side's dust under it. v is taken
// as straight between four light quantiles: exact at heights = 1, else within 0.03 of the
// integral (tests/services/gpu/shaders/layerTransmit.test.ts).

// atanh of the light quantiles 0.202, 0.418, 0.704, fitted for the least error over heights .4..12.
const LIGHT_QUANTILES_ATANH = vec3<f32>(0.2048, 0.4453, 0.8752);

// (1 - exp(-depth)) / depth: emission spread evenly through a slab of dust, seen from its
// near face. 'safe' only feeds the branch select() discards.
fn evenTransmit(depth: vec3<f32>) -> vec3<f32> {
  let thin = vec3<f32>(1e-4);
  let safe = max(depth, thin);
  let ratio = (vec3<f32>(1.0) - exp(-safe)) / safe;
  return select(ratio, vec3<f32>(1.0), depth < thin);
}

// The halves of a layer before and behind the mid-plane, each as the share of its light
// that leaves its own half of the dust column, 'half' deep.
struct LayerHalves {
  front: vec3<f32>,
  back: vec3<f32>,
}

fn layerTransmit(half: vec3<f32>, heights: f32) -> LayerHalves {
  // Clamped for Metal, whose tanh of a large argument is NaN.
  let inner = tanh(min(heights * LIGHT_QUANTILES_ATANH, vec3<f32>(20.0)));
  let shares = array<f32, 5>(0.0, inner.x, inner.y, inner.z, 1.0);
  let light = array<f32, 4>(0.202, 0.216, 0.286, 0.296);
  var halves = LayerHalves(vec3<f32>(0.0), vec3<f32>(0.0));
  for (var piece = 0; piece < 4; piece++) {
    let low = shares[piece];
    let high = shares[piece + 1];
    let even = light[piece] * evenTransmit(half * (high - low));
    halves.front += even * exp(-half * (1.0 - high));
    halves.back += even * exp(-half * low);
  }
  return halves;
}

// The whole column, both halves together, is near a blend of the even mix and of a screen
// between two halves of the light. The screen's share at 'heights': 0 at equal heights (and
// held there below), within 0.025 of the integral for 1..12, fitted.
fn screenShare(heights: f32) -> f32 {
  return max(heights * (heights - 1.0) / (heights * heights + 1.1 * heights + 1.3), 0.0);
}

// What gets through a column 'depth' deep of light with that share of screen.
fn wholeTransmit(depth: vec3<f32>, screen: vec3<f32>) -> vec3<f32> {
  return mix(evenTransmit(depth), 0.5 + 0.5 * exp(-depth), screen);
}
