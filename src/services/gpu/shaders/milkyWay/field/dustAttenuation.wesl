// milkyWay/field/dustAttenuation.wesl — the four-slice dust-attenuated
// emission integral shared by every emission fragment (fieldSplat AND every
// hiiSplat pipeline). The four per-slice RGB attenuations depend on the pixel
// alone, so dustTransmit/fragment.wesl computes them once into
// dustTransmitTex; a component here only splits its own column into the four
// slice masses and weights them (io.wesl's dustSlices doc).
//
// The attenuation is therefore filtered AFTER its exp (a linear sample of
// T), not before (a linear sample of tau).

import package::lib::gaussianIntegral::expHalfErfc;
import package::lib::gaussianIntegral::expHalfErfcTails;
import package::lib::gaussianIntegral::GAUSS_PI;
import package::milkyWay::field::io::uniforms;
import package::milkyWay::field::colourStrength::colourAtStrength;
import package::milkyWay::field::io::dustTransmitTex;
import package::milkyWay::field::io::dustTransmitSmp;
import package::lib::camera::cameraRayFromNdc;
import package::milkyWay::field::sliceEdges::sliceEdges;

// On in Map's splat pipelines. Field never splits a ray at the mid-plane and draws no line
// light, so it keeps both out of its per-fragment work.
override MAP_LANES: bool = false;

// componentEmission — one component's dust-attenuated emission integral.
// 'fragPos' is this fragment's framebuffer coordinate; 'instanceIndex'
// gates attenuation to the PRIMARY galaxy's own components (io.wesl's
// counts doc); 'coeffs' is this component's gaussianRayCoeffs().
fn componentEmission(
  fragPos: vec2<f32>,
  instanceIndex: u32,
  coeffs: vec3<f32>,
  amplitude: f32,
  sourceColor: vec3<f32>,
) -> vec3<f32> {
  let emissionColor = colourAtStrength(sourceColor, uniforms.colourStrength);
  let quadraticCoeff = coeffs.x;
  // Ray in this component's covariance null space: no column to integrate.
  if (quadraticCoeff < 1e-12) {
    return vec3<f32>(0.0);
  }
  let sqrtHalfA = sqrt(2.0 * quadraticCoeff);
  let erfcArgAtNear = coeffs.y / sqrtHalfA;
  let columnScale = amplitude * sqrt(GAUSS_PI / (2.0 * quadraticCoeff));

  if (instanceIndex >= u32(uniforms.counts.w)) {
    return emissionColor * (columnScale * expHalfErfc(coeffs.z, erfcArgAtNear));
  }

  // tails[k] is this Gaussian's own column from slice edge t_k (t_0 = 0) to
  // infinity, so slice k's emission mass is tails[k] - tails[k+1].
  let erfcArgSlope = quadraticCoeff / sqrtHalfA;
  // dustTransmitTex has the dust map's size, not this target's: counts2.zw
  // turns the fragment coordinate into a UV. Lanes: dustTransmit/io.wesl.
  let dustUv = fragPos / uniforms.counts2.zw;
  let ndc = dustUv * vec2<f32>(2.0, -2.0) + vec2<f32>(-1.0, 1.0);
  var cuts = uniforms.dustSlices.xyz;
  if (MAP_LANES) {
    let dir = cameraRayFromNdc(ndc, uniforms.camRight.xyz, uniforms.camUp.xyz, uniforms.camFwd.xyz, uniforms.frustum);
    cuts = sliceEdges(uniforms.eye.xyz, dir);
  }
  let tails = expHalfErfcTails(
    coeffs.z,
    vec4<f32>(erfcArgAtNear) + erfcArgSlope * vec4<f32>(0.0, cuts),
  );
  // Exactly 0 only on the saturated path: the whole column lies behind the eye.
  if (tails.x <= 0.0) {
    return vec3<f32>(0.0);
  }
  // Clamped: two close tails subtracted can lose precision at the erfc
  // approximation's branch seam, and a tiny negative mass would darken the slice.
  let sliceMass = max(tails - vec4<f32>(tails.yzw, 0.0), vec4<f32>(0.0));

  let layer0 = textureSampleLevel(dustTransmitTex, dustTransmitSmp, dustUv, 0, 0.0);
  let layer1 = textureSampleLevel(dustTransmitTex, dustTransmitSmp, dustUv, 1, 0.0);
  let layer2 = textureSampleLevel(dustTransmitTex, dustTransmitSmp, dustUv, 2, 0.0);

  let attenuatedSum = sliceMass.x * layer0.rgb
    + sliceMass.y * vec3<f32>(layer0.a, layer1.rg)
    + sliceMass.z * vec3<f32>(layer1.ba, layer2.r)
    + sliceMass.w * layer2.gba;
  return emissionColor * (columnScale * attenuatedSum);
}
