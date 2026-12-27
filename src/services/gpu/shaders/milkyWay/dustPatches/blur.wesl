// milkyWay/dustPatches/blur.wesl — a separable Gaussian over a square of vec4s with the edge value
// continued outward (scipy's mode='nearest'), each channel by its own kernel.

import package::milkyWay::dustPatches::mapsParams::MapsParams;

@group(0) @binding(0) var<uniform> params: MapsParams;
// [0].x: the widest radius; from [1] the weights 0..radius, a channel each (`gaussianKernels`).
@group(0) @binding(1) var<storage, read> kernel: array<vec4f>;
@group(0) @binding(2) var<storage, read> source: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> blurred: array<vec4f>;

fn blurAlong(coord: vec2u, axis: vec2i) {
  if (any(coord >= vec2u(params.side))) {
    return;
  }
  let index = vec2i(coord);
  let last = vec2i(i32(params.side) - 1);
  let stride = vec2i(1, i32(params.side));
  var sum = source[dot(index, stride)] * kernel[1];
  for (var step = 1; step <= i32(kernel[0].x); step++) {
    let before = clamp(index - axis * step, vec2i(0), last);
    let after = clamp(index + axis * step, vec2i(0), last);
    sum += (source[dot(before, stride)] + source[dot(after, stride)]) * kernel[1 + step];
  }
  blurred[dot(index, stride)] = sum;
}

@compute @workgroup_size(8, 8)
fn blurAcross(@builtin(global_invocation_id) invocation: vec3u) {
  blurAlong(invocation.xy, vec2i(1, 0));
}

@compute @workgroup_size(8, 8)
fn blurDown(@builtin(global_invocation_id) invocation: vec3u) {
  blurAlong(invocation.xy, vec2i(0, 1));
}
