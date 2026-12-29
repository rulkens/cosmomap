// orbitTrail/io.wesl — shared inter-stage struct for the instanced screen-space
// conic orbit trail. Imported by orbitTrail's ribbon.wesl, vertex.wesl,
// vertexPick.wesl and fragment.wesl.
//
// One instance = one orbit, drawn by 'vsRibbon' — a screen-space ribbon
// hugging the projected ellipse across its CPU-clipped in-front-of-camera
// arc. 'VSOut' is the contract between vertex and fragment.
//
// ## Why the struct lives here
//
// One authoritative inter-stage declaration makes vertex/fragment @location
// drift structurally impossible — the same reasoning 'planet/io.wesl' states.
// Every varying below but 'eccentricAnomaly' is per-orbit constant, so '@interpolate(flat)',
// and declaring the qualifier once here means it cannot silently diverge between the stages.

struct VSOut {
  @builtin(position) clip: vec4<f32>,
  // The orbit's homogeneous pixel basis: E projects to '(h.xy / h.z)' px with
  // h = pxCentre + cos E * pxMajor + sin E * pxMinor. Pixels are '@builtin(position)''s.
  @location(0) @interpolate(flat) pxCentre: vec3<f32>,
  @location(1) @interpolate(flat) pxMajor: vec3<f32>,
  @location(2) @interpolate(flat) pxMinor: vec3<f32>,
  // Per-orbit trail tint — one solid additive colour per orbit.
  @location(3) @interpolate(flat) color: vec3<f32>,
  // Orbit eccentricity 'e', for the forward Kepler map E -> M in the fragment.
  @location(4) @interpolate(flat) eccentricity: f32,
  // The body's mean anomaly at the scene epoch (J2000) — the phase the trail
  // brightness fades away from.
  @location(5) @interpolate(flat) meanAnomaly: f32,
  // Per-orbit apparent-size fade (CPU-side): 1 well above the cull threshold,
  // ramping to 0 as the orbit shrinks toward it. Multiplies the final colour.
  @location(6) @interpolate(flat) alpha: f32,
  // The 3D ellipse basis, eye at the origin, km — the fragment rebuilds its
  // orbit point as occCentre + s*occMajor + t*occMinor to test for occlusion.
  @location(7) @interpolate(flat) occCentre: vec3<f32>,
  @location(8) @interpolate(flat) occMajor: vec3<f32>,
  @location(9) @interpolate(flat) occMinor: vec3<f32>,
  // The gap round the trail's own body, px: see conic.wesl 'bodyGap'.
  @location(10) @interpolate(flat) gapPx: vec4<f32>,
  // The ribbon's own E here, the fragment's Newton start; unwrapped, so it never jumps at the seam.
  @location(11) eccentricAnomaly: f32,
};

// Per-instance vertex input, matching the TS pipeline's instance-buffer
// descriptor byte-for-byte (see orbitTrailRenderer.ts).
struct OrbitInstance {
  @location(1) params: vec4<f32>,   // color.rgb, eccentricity
  @location(2) phase: vec4<f32>,    // meanAnomalyRad, alpha, viewportPx.w, viewportPx.h
  // Clip-space conic basis: p(E) = cc + cos(E)*ac + sin(E)*bc traces the
  // projected ellipse in (clip.x, clip.y, clip.w) as E runs 0..2*PI.
  @location(3) cc: vec3<f32>,       // clip basis: centre  (x, y, w)
  @location(4) ac: vec3<f32>,       // clip basis: semi-major
  @location(5) bc: vec3<f32>,       // clip basis: semi-minor
  // The CPU-clipped in-front-of-camera arc (projectOrbitArc, closed form):
  // eStart, eSpan. The ribbon samples ONLY inside it, so no sample is ever
  // behind the camera; eSpan == TAU means the whole orbit (wrap the strip).
  @location(6) arc: vec2<f32>,
  // Eye-relative 3D basis in km, forwarded flat to the fragment (see VSOut).
  @location(7) occCentre: vec3<f32>,  // ellipse centre (xyz)
  @location(8) occMajor: vec3<f32>,   // semi-major A (xyz)
  @location(9) occMinor: vec3<f32>,   // semi-minor B (xyz)
  // Gap round the own body, px, '@builtin(position)' convention: centre (xy), hidden radius (z),
  // whole radius (w); w = 0 is no gap.
  @location(10) gapPx: vec4<f32>,
};
