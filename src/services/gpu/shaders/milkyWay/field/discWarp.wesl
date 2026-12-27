// milkyWay/field/discWarp.wesl — the warped disc surface Map's passes
// draw on: warpHeight.ts and warpSurfaceFrame.ts ported verbatim.
// Lengths are model units.

struct DiscWarp {
  strength: f32,
  twist: f32,
  startRadius: f32,
  outerRadius: f32,
}

struct WarpSurfaceFrame {
  along: vec3<f32>,
  across: vec3<f32>,
  pole: vec3<f32>,
}

// warpRise.ts ported verbatim: a parabola to the disc's edge, then its tangent.
fn warpRise(rel: f32) -> f32 {
  return select(2.0 * rel - 1.0, rel * rel, rel <= 1.0);
}

// warpHeight — warpHeight.ts ported verbatim: the warp's vertical
// displacement at (radius, azimuth), zero inside startRadius.
fn warpHeight(radius: f32, azimuth: f32, warp: DiscWarp) -> f32 {
  if (warp.strength <= 0.0 || radius <= warp.startRadius) {
    return 0.0;
  }
  let rel = (radius - warp.startRadius) / max(1e-4, warp.outerRadius - warp.startRadius);
  let node = warp.twist * rel;
  return warp.strength * warp.outerRadius * 0.4 * warpRise(rel) * sin(azimuth - node);
}

// warpSurfaceFrame — warpSurfaceFrame.ts ported verbatim: the warped disc
// surface's orthonormal frame at (radius, azimuth), 'across' Gram-Schmidt'd
// off 'along' since the two raw tangents are only orthogonal where the warp
// is flat.
fn warpSurfaceFrame(radius: f32, azimuth: f32, warp: DiscWarp) -> WarpSurfaceFrame {
  let cosPhi = cos(azimuth);
  let sinPhi = sin(azimuth);

  var dhdR = 0.0;
  var dhdPhi = 0.0;
  if (warp.strength > 0.0 && radius > warp.startRadius) {
    let span = max(1e-4, warp.outerRadius - warp.startRadius);
    let rel = (radius - warp.startRadius) / span;
    let node = warp.twist * rel;
    let amp = warp.strength * warp.outerRadius * 0.4 * warpRise(rel);
    let dAmp = (warp.strength * warp.outerRadius * 0.4 * 2.0 * min(rel, 1.0)) / span;
    let dNode = warp.twist / span;
    dhdR = dAmp * sin(azimuth - node) - amp * dNode * cos(azimuth - node);
    dhdPhi = amp * cos(azimuth - node);
  }

  let along = normalize(vec3<f32>(-sinPhi, dhdPhi / max(1e-6, radius), cosPhi));
  let radial = vec3<f32>(cosPhi, dhdR, sinPhi);
  let across = normalize(radial - dot(radial, along) * along);
  let pole = cross(along, across); // along x across is +Y on a flat disc
  return WarpSurfaceFrame(along, across, pole);
}

struct WarpCrossing {
  // Along the ray; not positive: none ahead.
  reach: f32,
  // The ray's rise over the surface per unit length there.
  slope: f32,
  // Height still over the surface at 'reach': large where the ray has no crossing there.
  miss: f32,
}

// Where a ray meets the warped mid-plane: two secant steps from the flat crossing. One step
// alone lands anywhere on a shallow ray, and reading the disc there hangs a second copy of
// it under the real one.
fn warpCrossing(origin: vec3<f32>, dir: vec3<f32>, warp: DiscWarp) -> WarpCrossing {
  let climb = select(dir.y, 1e-6, abs(dir.y) < 1e-6);
  var last = -origin.y / climb;
  if (warp.strength == 0.0) {
    return WarpCrossing(last, climb, 0.0);
  }
  let flat = origin.xz + dir.xz * last;
  var lastOver = -warpHeight(length(flat), atan2(flat.y, flat.x), warp);
  var reach = last - lastOver / climb;
  var point = origin + dir * reach;
  var over = point.y - warpHeight(length(point.xz), atan2(point.z, point.x), warp);
  var slope = climb;
  for (var step = 0u; step < 2u; step++) {
    if (abs(reach - last) > 1e-4) {
      let secant = (over - lastOver) / (reach - last);
      // Never flat, so the next step stays finite.
      slope = select(min(secant, -0.02), max(secant, 0.02), secant >= 0.0);
    }
    last = reach;
    lastOver = over;
    reach -= over / slope;
    point = origin + dir * reach;
    over = point.y - warpHeight(length(point.xz), atan2(point.z, point.x), warp);
  }
  return WarpCrossing(reach, slope, over);
}
