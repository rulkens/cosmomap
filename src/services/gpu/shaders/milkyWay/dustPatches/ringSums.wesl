// milkyWay/dustPatches/ringSums.wesl — sums over a square's cells by ring: `sumRows` sums each row's
// cells into its own bins (`bins` says which, RING_SUM_BINS or more: none), `sumBins` adds the rows.

import package::milkyWay::dustPatches::mapsParams::MapsParams;

const RING_SUM_BINS: u32 = 96u;

@group(0) @binding(0) var<uniform> params: MapsParams;
@group(0) @binding(1) var<storage, read> bins: array<u32>;
@group(0) @binding(2) var<storage, read> terms: array<vec4f>;
@group(0) @binding(3) var<storage, read_write> rowSums: array<vec4f>;  // per row and bin
@group(0) @binding(4) var<storage, read_write> totals: array<vec4f>;   // per bin

@compute @workgroup_size(16)
fn sumRows(@builtin(global_invocation_id) invocation: vec3u) {
  let row = invocation.x;
  if (row >= params.side) {
    return;
  }
  var sums: array<vec4f, RING_SUM_BINS>;
  for (var column = 0u; column < params.side; column++) {
    let cell = row * params.side + column;
    let bin = bins[cell];
    if (bin < RING_SUM_BINS) {
      sums[bin] += terms[cell];
    }
  }
  for (var bin = 0u; bin < RING_SUM_BINS; bin++) {
    rowSums[row * RING_SUM_BINS + bin] = sums[bin];
  }
}

@compute @workgroup_size(32)
fn sumBins(@builtin(global_invocation_id) invocation: vec3u) {
  var total = vec4f(0.0);
  for (var row = 0u; row < params.side; row++) {
    total += rowSums[row * RING_SUM_BINS + invocation.x];
  }
  totals[invocation.x] = total;
}

// The same over `sumRows`' and `sumBins`' buffers, for the largest of each term (none below 0).
@compute @workgroup_size(16)
fn maxRows(@builtin(global_invocation_id) invocation: vec3u) {
  let row = invocation.x;
  if (row >= params.side) {
    return;
  }
  var most: array<vec4f, RING_SUM_BINS>;
  for (var column = 0u; column < params.side; column++) {
    let cell = row * params.side + column;
    let bin = bins[cell];
    if (bin < RING_SUM_BINS) {
      most[bin] = max(most[bin], terms[cell]);
    }
  }
  for (var bin = 0u; bin < RING_SUM_BINS; bin++) {
    rowSums[row * RING_SUM_BINS + bin] = most[bin];
  }
}

@compute @workgroup_size(32)
fn maxBins(@builtin(global_invocation_id) invocation: vec3u) {
  var most = vec4f(0.0);
  for (var row = 0u; row < params.side; row++) {
    most = max(most, rowSums[row * RING_SUM_BINS + invocation.x]);
  }
  totals[invocation.x] = most;
}
