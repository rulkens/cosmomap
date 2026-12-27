// Low-passes a reduced-resolution offscreen into HDR, added or laid over premultiplied
// (additiveUpsample and overUpsample pipelines). Magnifying alone would show each producer's
// per-texel sampling noise (march jitter, sparse sprites) over several screen pixels.
//
// Contract on the source: linear and premultiplied, so filtering it equals filtering what it sums;
// and smooth at the offscreen's resolution, because real detail that fine is blurred here too.

import package::lib::fullscreenTri::FullscreenOut;
import package::additiveUpsample::lowPass::upsampleLowPass;

@group(0) @binding(0) var offscreenTex: texture_2d<f32>;
@group(0) @binding(1) var offscreenSampler: sampler;

@fragment
fn fs(in: FullscreenOut) -> @location(0) vec4<f32> {
  return upsampleLowPass(offscreenTex, offscreenSampler, in.uv);
}
