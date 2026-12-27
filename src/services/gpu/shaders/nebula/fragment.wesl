// Emission-and-extinction march through a nebula box: rgb codes are glowing gas, alpha is dust,
// both on the cube-root curve. Back faces only (as scalarVolume), so the camera may be inside.
// Colour can stand where alpha is 0, so emission is never weighted by alpha.
//
// Output is premultiplied (radiance, 1 − transmittance), composited over the HDR target later.

import package::lib::volumeRaymarch::localRayFromWorld;
import package::lib::volumeRaymarch::intersectAabb;
import package::lib::volumeSample::RegionSpans;
import package::lib::volumeSample::RegionUniforms;
import package::lib::volumeSample::regionSpan;
import package::lib::volumeSample::sampleVolume;
import package::lib::volumeSample::volumeLodOffset;
import package::nebula::io::NebulaUniforms;
import package::scalarVolume::io::VsOut;

@group(0) @binding(0) var<uniform> uniforms: NebulaUniforms;
@group(0) @binding(1) var volume: texture_3d<f32>;
@group(0) @binding(2) var volumeSampler: sampler;
// r8unorm blue-noise ranks: size wide, slices × size tall.
@group(0) @binding(3) var jitterMask: texture_2d<f32>;

@group(1) @binding(0) var<uniform> region: RegionUniforms;
@group(1) @binding(1) var regionTex: texture_3d<f32>;
@group(1) @binding(2) var regionSampler: sampler;
override REGION: u32 = 0u;   // 0 base only, 1 steady, 2 fading

const PC_PER_MPC: f32 = 1000000.0;
const OPAQUE_TRANSMITTANCE: f32 = 0.01;

@fragment
fn fs_main(in: VsOut) -> @location(0) vec4<f32> {
  let ray = localRayFromWorld(uniforms.invModelMatrix, uniforms.cameraPosWorld, in.worldPos);
  let tRange = intersectAabb(ray.origin, ray.dir, vec3<f32>(0.0), vec3<f32>(1.0));
  if (tRange.y <= tRange.x) {
    discard;
  }
  // One slice of the mask per frame, so any `slices` consecutive frames read each slice once.
  let maskDims = textureDimensions(jitterMask);
  let slices = maskDims.y / maskDims.x;
  let frame = u32(uniforms.jitterIndex);
  let texel = vec2<u32>(in.clip.xy) % vec2<u32>(maskDims.x);
  let phase = textureLoad(jitterMask, vec2<u32>(texel.x, (frame % slices) * maskDims.x + texel.y), 0).r;

  let mpcPerT = length((uniforms.modelMatrix * vec4<f32>(ray.dir, 0.0)).xyz);
  let lodOffset = volumeLodOffset(mpcPerT, uniforms.cam.pxPerRad, uniforms.baseVoxelMpc);
  var spans = RegionSpans(vec2<f32>(0.0), vec2<f32>(0.0), vec2<f32>(0.0));
  if (REGION != 0u) {
    let tGate = uniforms.cam.pxPerRad * region.voxelMpc / mpcPerT;
    spans.settledSpan = regionSpan(ray.origin, ray.dir, region.settledLo, region.settledHi, tGate);
    if (REGION == 2u) {
      spans.intoSpan = regionSpan(ray.origin, ray.dir, region.intoLo, region.intoHi, tGate);
      spans.outSpan = regionSpan(ray.origin, ray.dir, region.outLo, region.outHi, tGate);
    }
  }

  // Step edges are log-spaced in distance + bias (Mpc), so steps grow with distance.
  // The bias is `steps` voxels, so no step is shorter than about one voxel of the finest level read.
  var voxelMpc = uniforms.baseVoxelMpc;
  if (REGION != 0u) {
    voxelMpc = region.voxelMpc;
  }
  let bias = uniforms.steps * voxelMpc;
  let near = tRange.x * mpcPerT + bias;
  let growth = pow((tRange.y * mpcPerT + bias) / near, 1.0 / uniforms.steps) - 1.0;
  let maxLod = f32(textureNumLevels(volume) - 1u);
  var edge = near;
  var radiance = vec3<f32>(0.0);
  var transmittance = 1.0;
  for (var stepIndex = 0; stepIndex < i32(uniforms.steps); stepIndex = stepIndex + 1) {
    let stepMpc = edge * growth;
    let rayDistance = (edge - bias + stepMpc * phase) / mpcPerT;
    let code = sampleVolume(volume, volumeSampler, regionTex, regionSampler, REGION, spans,
                            region.texScale, region.fadeW, ray.origin + ray.dir * rayDistance,
                            rayDistance, lodOffset, maxLod).value;
    let extinction = uniforms.extinctionTop * code.a * code.a * code.a * uniforms.extinctionScale;
    let emission = uniforms.emissionTop * code.rgb * code.rgb * code.rgb * uniforms.emissionScale;
    let stepPc = stepMpc * PC_PER_MPC;
    let tau = extinction * stepPc;
    let through = exp(-tau);
    // ∫exp(−τ) over the step, so brightness does not depend on step length; the series near 0.
    var selfShade = 1.0 - 0.5 * tau;
    if (tau >= 1e-3) {
      selfShade = (1.0 - through) / tau;
    }
    radiance = radiance + transmittance * emission * stepPc * selfShade;
    transmittance = transmittance * through;
    if (transmittance < OPAQUE_TRANSMITTANCE) { break; }
    edge = edge + stepMpc;
  }
  return vec4<f32>(radiance * uniforms.exposure, 1.0 - transmittance) * uniforms.fade;
}
