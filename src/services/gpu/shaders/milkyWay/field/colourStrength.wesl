// colourStrength.wesl — the field's one colour dial. A source's log colour
// ratios against a fixed reference white are scaled by 'strength', at unchanged
// Rec.709 luminance. Applied to intrinsic light, before dust, so reddening is
// not exaggerated. 1 returns the input bits untouched.

// Starlight at g-r 0.65, the flux-weighted colour of eight rendered spirals: one
// constant for every galaxy, so blue arms and warm bulges move apart.
const REFERENCE_WHITE: vec3<f32> = vec3<f32>(1.0, 0.85, 0.66);
const LUMA: vec3<f32> = vec3<f32>(0.2126, 0.7152, 0.0722);

fn colourAtStrength(colour: vec3<f32>, strength: f32) -> vec3<f32> {
  if (strength == 1.0) {
    return colour;
  }
  let luma = dot(colour, LUMA);
  // Far gaussian tails leave a denormal luma, whose product below flushes to 0.
  if (luma <= 1e-20) {
    return colour;
  }
  // The floor keeps pow() off zero, where WGSL leaves it undefined.
  let ratio = max(colour / (luma * REFERENCE_WHITE), vec3<f32>(1e-3));
  let pushed = REFERENCE_WHITE * pow(ratio, vec3<f32>(strength));
  return pushed * (luma / dot(pushed, LUMA));
}

// Line light's share of a disc goes from LINE_SHARE (lineLight.constants.ts, 1.5%)
// at strength 1 to 4% at strength 2, as processed photos show it.
fn lineDial(strength: f32) -> f32 {
  return mix(1.0, 4.0 / 1.5, clamp(strength - 1.0, 0.0, 1.0));
}
