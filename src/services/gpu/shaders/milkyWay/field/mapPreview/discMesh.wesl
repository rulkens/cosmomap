// mapPreview/discMesh.wesl — the warped disc as a buffer-less grid, projected as
// the structure overlay's lines are, and the preview's grey.

import package::milkyWay::field::io::uniforms;
import package::milkyWay::field::discWarp::DiscWarp;
import package::milkyWay::field::discWarp::warpHeight;
import package::milkyWay::field::mapPreview::io::MapPreviewOut;

// Mirrored by MAP_PREVIEW_VERTICES (mapPreviewVertices.constants.ts).
const AZIMUTHS: u32 = 192u;
const RINGS: u32 = 64u;

// Six vertices per cell; 'halfWidth' is the map square's, which the disc is inscribed in.
fn discVertex(vertexIndex: u32, halfWidth: f32, warp: DiscWarp) -> MapPreviewOut {
  var corners = array<vec2<u32>, 6>(
    vec2<u32>(0u, 0u), vec2<u32>(1u, 0u), vec2<u32>(0u, 1u),
    vec2<u32>(0u, 1u), vec2<u32>(1u, 0u), vec2<u32>(1u, 1u),
  );
  let cell = vertexIndex / 6u;
  let corner = corners[vertexIndex % 6u];
  let radius = halfWidth * f32(cell / AZIMUTHS + corner.x) / f32(RINGS);
  let angle = 6.2831853 * f32(cell % AZIMUTHS + corner.y) / f32(AZIMUTHS);
  let plan = radius * vec2<f32>(cos(angle), sin(angle));
  let point = vec3<f32>(plan.x, warpHeight(radius, angle, warp), plan.y);

  // cameraRayFromNdc inverted, left homogeneous so the near side clips.
  let rel = point - uniforms.eye.xyz;
  let view = vec3<f32>(dot(rel, uniforms.camRight.xyz), dot(rel, uniforms.camUp.xyz), dot(rel, uniforms.camFwd.xyz));
  let mid = 0.5 * (uniforms.frustum.xz + uniforms.frustum.yw);
  let half = 0.5 * (uniforms.frustum.yw - uniforms.frustum.xz);
  var out: MapPreviewOut;
  out.pos = vec4<f32>((view.xy - mid * view.z) / half, 0.5 * view.z, view.z);
  out.uv = plan / (2.0 * halfWidth) + 0.5;
  return out;
}

// White at 'white', square root below it, straight to the display.
fn previewGrey(value: f32, white: f32) -> vec4<f32> {
  return vec4<f32>(vec3<f32>(sqrt(saturate(value / white))), 1.0);
}
