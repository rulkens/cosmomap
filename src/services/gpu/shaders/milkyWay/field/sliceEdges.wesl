// sliceEdges — the three distances along a pixel's ray where the dust's depth slices
// meet. Dust is mixed with the light within a slice, so an edge that sweeps across the
// thin dust layer steps the light: seen from above, a straight line over a tilted disc.
// There the middle edge sits on the ray's own mid-plane crossing and the outer two clear
// the disc. .w of dustSlices 0 (in the dust, or splat dust) leaves the edges as packed.

import package::milkyWay::field::io::uniforms;

fn sliceEdges(eye: vec3<f32>, dir: vec3<f32>) -> vec3<f32> {
  let even = uniforms.dustSlices.xyz;
  let share = uniforms.dustSlices.w;
  if (share <= 0.0) {
    return even;
  }
  // The geometric spacing's ends (dustSliceEdges.ts).
  let near = even.x * even.x / even.y;
  let far = even.z * even.z / even.y;
  let rise = select(dir.y, 1e-6, abs(dir.y) < 1e-6);
  // A ray that never crosses takes the far end, as one crossing at the horizon does.
  let middle = select(far, clamp(-eye.y / rise, near, far), eye.y * dir.y < 0.0);
  return mix(even, vec3<f32>(near, middle, far), share);
}
