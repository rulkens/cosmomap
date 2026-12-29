// orbitTrail/constants.wesl — shared tunables for the ribbon impostor's
// vertex and fragment stages. SEGMENTS has a TS twin in
// src/data/bodies/orbitTrailConstants.ts (the draw call needs SEGMENTS * 6);
// '?static' linking injects no values, so a parity test pins the pair — see
// tests/services/gpu/shaders/orbitTrailConstants.parity.test.ts.

// Stroke width in PIXELS — the plane-space distance is converted to a pixel
// distance, so this is a fixed screen constant at every zoom (spec 3.3).
const STROKE_PX: f32 = 2.5;
const SEGMENTS: u32 = 96u;    // E-steps around the ribbon; 6 verts each
const MARGIN_PX: f32 = 2.0;   // f32 vertex noise + per-vertex-normal slack ONLY (see Task 4)

// Radians of eccentric anomaly E within TAU counted as "closed".
const CLOSED_SPAN_EPS: f32 = 1e-4;

// The gap round a trail's own body, in gap units from its centre (body radii while the body is
// large on screen): hidden inside GONE, whole beyond FULL.
const BODY_GAP_GONE: f32 = 4.0;
const BODY_GAP_FULL: f32 = 6.0;
// The gap is only for the stretch beside the body: full up to NEAR, gone from FAR, as the orbit
// point's 3D distance to the body in semi-major axes. The far side of the orbit can pass behind the
// body on screen and must stay whole.
const BODY_GAP_NEAR: f32 = 0.25;
const BODY_GAP_FAR: f32 = 0.5;
