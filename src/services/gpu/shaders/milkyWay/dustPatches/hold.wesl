// milkyWay/dustPatches/hold.wesl — scale a map so that each ring's arm cells and other cells have the
// painted means; finer and longer structure stays as it is (light.py's `hold`). `holdTerms` +
// ringSums, `holdSolve`, `holdApply`.

import package::milkyWay::dustPatches::mapsParams::MapsParams;
import package::milkyWay::dustPatches::curves::gridPlace;
import package::milkyWay::dustPatches::tables::TABLE_HOLD;

@group(0) @binding(0) var<uniform> params: MapsParams;
// Per cell: the map, the painted map, r / R, the arm's weight (0..1).
@group(0) @binding(1) var<storage, read_write> held: array<vec4f>;
@group(0) @binding(2) var<storage, read_write> terms: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> bins: array<u32>;
@group(0) @binding(4) var<storage, read> totals: array<vec4f>;
@group(0) @binding(5) var<storage, read_write> tables: array<vec4f>;

@compute @workgroup_size(8, 8)
fn holdTerms(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let cell = held[index];
  let arm = cell.w;
  terms[index] = vec4f(arm * cell.x, arm * cell.y, (1.0 - arm) * cell.x, (1.0 - arm) * cell.y);
  bins[index] = select(~0u, u32(cell.z * 20.0), cell.z < 1.0);
}

@compute @workgroup_size(20)
fn holdSolve(@builtin(global_invocation_id) invocation: vec3u) {
  let sum = totals[invocation.x];
  tables[TABLE_HOLD + invocation.x] = vec4f(sum.y / max(sum.x, 1e-9), sum.w / max(sum.z, 1e-9), 0.0, 0.0);
}

@compute @workgroup_size(8, 8)
fn holdApply(@builtin(global_invocation_id) invocation: vec3u) {
  if (any(invocation.xy >= vec2u(params.side))) {
    return;
  }
  let index = invocation.y * params.side + invocation.x;
  let cell = held[index];
  let place = gridPlace(cell.z * 20.0 - 0.5, 20u);
  let ring = TABLE_HOLD + u32(place.x);
  let scale = mix(tables[ring].xy, tables[ring + 1u].xy, place.y);
  held[index].x = cell.x * (cell.w * scale.x + (1.0 - cell.w) * scale.y);
}
