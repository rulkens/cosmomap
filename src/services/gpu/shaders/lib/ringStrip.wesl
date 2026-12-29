// lib/ringStrip.wesl — a planetary ring as a flat annulus carrying a radial alpha strip.

// alpha -> 1 sends tau -> infinity; clamping at 0.995 caps tau ~ 5.3, already opaque for
// every practical view angle.
const ALPHA_MAX: f32 = 0.995;

// The strip stores NORMAL-incidence opacity; along a slant path divide by the cosine.
fn ringOpticalDepth(alpha: f32) -> f32 {
  return -log(1.0 - min(alpha, ALPHA_MAX));
}

// The strip's alpha where 'origin + hitT * dir' crosses the annulus at 0 < hitT < tMax, else 0.
// The ring plane is z = 0, centred on the origin, in any length unit all arguments share.
// 'outerRadius <= 0' means no ring.
fn ringAlphaOnRay(
  strip: texture_2d<f32>,
  samp: sampler,
  origin: vec3<f32>,
  dir: vec3<f32>,
  tMax: f32,
  innerRadius: f32,
  outerRadius: f32,
) -> f32 {
  if (outerRadius <= 0.0 || dir.z == 0.0) {
    return 0.0;
  }
  let hitT = -origin.z / dir.z;
  if (hitT <= 0.0 || hitT >= tMax) {
    return 0.0;
  }
  let hitRadius = length((origin + dir * hitT).xy);
  if (hitRadius < innerRadius || hitRadius > outerRadius) {
    return 0.0;
  }
  let uCoord = (hitRadius - innerRadius) / (outerRadius - innerRadius);
  // 'textureSampleLevel': callers reach this in non-uniform control flow; the strip is one
  // mip-less row.
  return textureSampleLevel(strip, samp, vec2<f32>(uCoord, 0.5), 0.0).a;
}
