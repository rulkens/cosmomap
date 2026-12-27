/**
 * packGradeUniforms — the display-space trailer's uniform. `grade/fragment.wesl`'s
 * binding 2 IS THE LANE AUTHORITY, and it is a bare `vec4<f32>` rather than a
 * named struct, so nothing scrapes it: a lane written to the wrong index
 * throws nothing, it just ships a vignette where a contrast belonged.
 *
 * `gammaEncode` is the one lane that is not a pass-through — the shader tests
 * `u.z > 0.5`, so the boolean is carried as 1/0.
 */

/** Float count of either grade uniform: one `vec4<f32>`. */
export const GRADE_UNIFORM_FLOATS = 4;

/** Byte size of the same, for `createBuffer`. */
export const GRADE_UNIFORM_BUFFER_SIZE = GRADE_UNIFORM_FLOATS * 4;

/** The knobs applied after the tone curve. */
export type GradeUniformsInput = {
  /** 1 = identity; the slope about mid grey. */
  readonly contrast: number;
  /** 0 = identity; the depth of the radial darkening. */
  readonly vignette: number;
  /** Applies `pow(c, 1/2.2)` to the tone-mapped result. Off in the app-parity configuration. */
  readonly gammaEncode: boolean;
};

export function packGradeUniforms(
  { contrast, vignette, gammaEncode }: GradeUniformsInput,
  dst?: Float32Array,
): Float32Array {
  const out = dst ?? new Float32Array(GRADE_UNIFORM_FLOATS);

  out[0] = contrast;
  out[1] = vignette;
  out[2] = gammaEncode ? 1 : 0;
  out[3] = 0;

  return out;
}
