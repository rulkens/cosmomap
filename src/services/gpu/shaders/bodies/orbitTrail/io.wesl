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
// Every varying below but 'fromNearest' is per-orbit constant, so '@interpolate(flat)',
// and declaring the qualifier once here means it cannot silently diverge between the stages.

struct VSOut {
  @builtin(position) clip: vec4<f32>,
  // The orbit's homogeneous pixel basis, rooted at its point nearest the eye: 'd' radians of
  // eccentric anomaly from there projects to '(h.xy / h.z)' px with
  // h = pxNear + sin d * pxTangent - (1 - cos d) * pxRadial. Pixels are '@builtin(position)''s.
  @location(0) @interpolate(flat) pxNear: vec3<f32>,
  @location(1) @interpolate(flat) pxTangent: vec3<f32>,
  @location(2) @interpolate(flat) pxRadial: vec3<f32>,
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
  // The same rooted basis in 3D, eye at the origin, km — the fragment rebuilds its orbit point
  // from it to test for occlusion.
  @location(7) @interpolate(flat) nearKm: vec3<f32>,
  @location(8) @interpolate(flat) tangentKm: vec3<f32>,
  @location(9) @interpolate(flat) radialKm: vec3<f32>,
  // The gap round the trail's own body, px: see conic.wesl 'bodyGap'.
  @location(10) @interpolate(flat) gapPx: vec4<f32>,
  // The ribbon's own 'd' here, the fragment's Newton start; unwrapped, so it never jumps at the seam.
  @location(11) fromNearest: f32,
  // Eccentric anomaly of the nearest point, its distance over the semi-major axis, and the
  // sampling's step in 'u' ('d = ratio * sinh u').
  @location(12) @interpolate(flat) nearest: vec3<f32>,
};

// Per-instance vertex input, matching the TS pipeline's instance-buffer
// descriptor byte-for-byte (see orbitTrailRenderer.ts).
struct OrbitInstance {
  @location(1) params: vec4<f32>,   // color.rgb, eccentricity
  @location(2) phase: vec4<f32>,    // meanAnomalyRad, alpha, viewportPx.w, viewportPx.h
  // Clip-space conic basis (x, y, w), rooted as in VSOut's pixel basis.
  @location(3) nearClip: vec3<f32>,
  @location(4) tangentClip: vec3<f32>,
  @location(5) radialClip: vec3<f32>,
  // uStart, uEnd, nearRatio, nearAnomaly (projectOrbitArc): the ribbon samples ONLY the
  // in-front-of-camera arc, so no sample is ever behind the camera.
  @location(6) arc: vec4<f32>,
  // Eye-relative 3D basis in km, forwarded flat to the fragment (see VSOut).
  @location(7) nearKm: vec3<f32>,
  @location(8) tangentKm: vec3<f32>,
  @location(9) radialKm: vec3<f32>,
  // Gap round the own body, px, '@builtin(position)' convention: centre (xy), hidden radius (z),
  // whole radius (w); w = 0 is no gap.
  @location(10) gapPx: vec4<f32>,
};
