// grade/ (io, vertex, fragment, linearFragment) — the tool's OPTIONAL grade, and the one post
// shader that is deliberately NOT shared with the runtime.
//
// Everything else is the app's own chain, shader for shader: scene HDR ->
// package::bloom -> package::compositor (exposure + one tone curve). The app has
// no white balance, tint, saturation, contrast, vignette or gamma encode, and the
// shared compositor is not forked to carry them. 'linearFragment' runs between
// bloom and the compositor, on linear light; 'fragment' runs after the
// compositor, on what it wrote. The engine skips either pass while its knobs sit
// at identity. Both passes read the three bindings below, each with its own
// uniform buffer.
//
// ## The gamma toggle
//
// 'gammaEncode' applies pow(c, 1/2.2) to the tone-mapped result. The runtime
// does NOT do this: it configures the swap chain with
// getPreferredCanvasFormat() (a non-sRGB 'bgra8unorm' on macOS) and writes the
// tone-mapped value with no encode, so linear light lands in the 8-bit buffer
// and the display's sRGB transfer function is never inverted. Whether that is
// correct or whether the app should encode is an open colour-management
// question, so the encode stays available here as an off-by-default A/B.

@group(0) @binding(0) var gradeSampler: sampler;
@group(0) @binding(1) var gradeSource: texture_2d<f32>;

// Each fragment's header says what the lanes hold.
@group(0) @binding(2) var<uniform> gradeParams: vec4<f32>;
