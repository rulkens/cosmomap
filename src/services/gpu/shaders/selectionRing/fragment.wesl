// selectionRing/fragment.wesl — annulus mask + pure-white output.
//
// Annulus geometry, in px from the centre: 'strokePx' of ink ending at
// 'ringRadiusPx', each edge a 1 px linear coverage ramp centred on it, so the
// visible width is 'strokePx' wherever the pixel grid falls.
//
// ## Output colour
//
// Pure white, premultiplied alpha ('vec4(alpha, alpha, alpha, alpha)').
// Post-tone-map UI overlay, so HDR boost isn't available — and isn't
// needed.  No tint, no per-galaxy colour.
//
// Bindings: this stage reads only the 'VsOut' varyings (no uniform
// access), so no '@group/@binding' declarations are needed.

import package::selectionRing::io::VsOut;

// The annulus mask + colour body, factored out of the '@fragment fn fs'
// entry so the scene-attenuated variant (selectionRing/fragmentOcclude.wesl)
// scales this exact result rather than re-deriving it — one source of truth
// for the ring shape.  The interior 'discard' statements are valid inside a
// called function: WGSL permits 'discard' anywhere in a fragment's call
// tree, so both entries inherit the annulus's own culling.
fn shadeRing(input: VsOut) -> vec4<f32> {
  // UV is in [-1, +1]² over a quad 0.5 px wider than the ring (vertex.wesl).
  let distPx = length(input.uv) * (input.ringRadiusPx + 0.5);
  let innerPx = input.ringRadiusPx - input.strokePx;
  let alpha = clamp(distPx - innerPx + 0.5, 0.0, 1.0)
    * clamp(input.ringRadiusPx - distPx + 0.5, 0.0, 1.0);
  // The ring is hollow, and the quad's corners lie outside it.
  if (alpha <= 0.0) { discard; }

  // Premultiplied-alpha OVER blend (set on the JS pipeline descriptor), so the
  // layer's own 'input.alpha' is one scalar dimming colour and coverage
  // together.  Applied HERE rather than in each entry: 'fragmentOcclude'
  // scales this same result, so both variants inherit the dim.
  let dimmed = alpha * input.alpha;
  return vec4<f32>(dimmed, dimmed, dimmed, dimmed);
}

@fragment
fn fs(input: VsOut) -> @location(0) vec4<f32> {
  return shadeRing(input);
}
