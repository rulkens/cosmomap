// milkyWay/dustPatches/detail.wesl — what the amounts and light lay over the painted picture: the
// dust pattern (mean 1 over the filled cells) and the copied young, old and colour. `quiltTerms` +
// ringSums, then `quiltDetail`, read them off the quilt's canvas; the draft has none (`flatDetail`).

import package::milkyWay::dustPatches::mapsParams::MapsParams;

// Cells of canvas about the disc's grid: dustPatches.wesl's BLOCK.
const MARGIN: u32 = 40u;

@group(0) @binding(0) var<uniform> params: MapsParams;
@group(0) @binding(1) var<storage, read> canvas: array<vec4f>;  // dust (-1 unfilled), young, old, colour
@group(0) @binding(2) var<storage, read> totals: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> terms: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> bins: array<u32>;
@group(0) @binding(5) var<storage, read_write> detail: array<vec4f>;

fn canvasAt(coord: vec2u) -> vec4f {
  let place = coord + MARGIN;
  return canvas[place.y * (params.side + 2u * MARGIN) + place.x];
}

@compute @workgroup_size(8, 8)
fn quiltTerms(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let value = canvasAt(invocation.xy).x;
  let filled = value >= 0.0;
  terms[index] = vec4f(value * value, 1.0, 0.0, 0.0);
  bins[index] = select(~0u, 0u, filled);
}

@compute @workgroup_size(8, 8)
fn quiltDetail(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let value = canvasAt(invocation.xy);
  var out = vec4f(0.0);
  if (value.x >= 0.0) {
    out = vec4f(value.x * value.x * totals[0].y / totals[0].x, value.yzw);
  }
  detail[invocation.y * params.side + invocation.x] = out;
}

@compute @workgroup_size(8, 8)
fn flatDetail(@builtin(global_invocation_id) invocation: vec3u) {
  if (all(invocation.xy < vec2u(params.side))) {
    detail[invocation.y * params.side + invocation.x] = vec4f(1.0, 1.0, 1.0, 0.0);
  }
}
