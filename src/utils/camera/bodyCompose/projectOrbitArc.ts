import type { Vec3 } from '../../../../packages/shared/src/@types/math/Vec3';
import type { OrbitTrailColumns } from '../../../services/gpu/renderers/bodies/@types/OrbitTrailColumns';

/**
 * One orbit ellipse, `C + cos E·A + sin E·B`, as row `row` of the trail columns: its clip basis
 * `cc`/`ac`/`bc` (the x, y, w rows; the trail is depthless) and `arc`, `[eStart, eSpan]` radians of
 * the part in front of the camera.
 *
 * Composed in f64 and narrowed only on write: the view-projection's large translation column nearly
 * cancels the ~1e-12 Mpc centre, so `slabVpF64` is `view.slab.vp`, NEVER the narrowed `view.vp`.
 * Clip-w is a sinusoid in E, so the visible part is exactly one interval: `eSpan` is TAU with the
 * whole orbit in front (also for a non-finite one, whose NaN vertices drop), 0 with none of it.
 */
export function projectOrbitArc(
  slabVpF64: Float64Array,
  centerMpc: Readonly<Vec3>,
  semiMajorMpc: Readonly<Vec3>,
  semiMinorMpc: Readonly<Vec3>,
  renderOriginMpc: Readonly<Vec3>,
  out: Pick<OrbitTrailColumns, 'cc' | 'ac' | 'bc' | 'arc'>,
  row: number,
): void {
  // Origin-relative ellipse centre — the frame the slab VP was built for (same
  // subtraction composeBodyMvp performs). Done in f64 so the ~1e-12 Mpc
  // separation survives the large-VP-translation cancellation downstream.
  const cx = centerMpc[0] - renderOriginMpc[0];
  const cy = centerMpc[1] - renderOriginMpc[1];
  const cz = centerMpc[2] - renderOriginMpc[2];

  // Clip = VP · v, keeping only the x, y, w rows (z is unused — depthless
  // additive draw). VP is column-major length-16, so row r reads VP[r], VP[4+r],
  // VP[8+r], VP[12+r]. The two plane basis vectors carry w = 0 (directions), so
  // no translation term; the centre carries w = 1 (a point).
  const vp = slabVpF64;
  const cSx = vp[0]! * semiMajorMpc[0] + vp[4]! * semiMajorMpc[1] + vp[8]! * semiMajorMpc[2];
  const cSy = vp[1]! * semiMajorMpc[0] + vp[5]! * semiMajorMpc[1] + vp[9]! * semiMajorMpc[2];
  const cSw = vp[3]! * semiMajorMpc[0] + vp[7]! * semiMajorMpc[1] + vp[11]! * semiMajorMpc[2];
  const cTx = vp[0]! * semiMinorMpc[0] + vp[4]! * semiMinorMpc[1] + vp[8]! * semiMinorMpc[2];
  const cTy = vp[1]! * semiMinorMpc[0] + vp[5]! * semiMinorMpc[1] + vp[9]! * semiMinorMpc[2];
  const cTw = vp[3]! * semiMinorMpc[0] + vp[7]! * semiMinorMpc[1] + vp[11]! * semiMinorMpc[2];
  const cCx = vp[0]! * cx + vp[4]! * cy + vp[8]! * cz + vp[12]!;
  const cCy = vp[1]! * cx + vp[5]! * cy + vp[9]! * cz + vp[13]!;
  const cCw = vp[3]! * cx + vp[7]! * cy + vp[11]! * cz + vp[15]!;

  // Visible arc in closed form, in f64. w(E) = Cw + Aw·cosE + Bw·sinE
  // = Cw + R·cos(E − φ); the arc is where w exceeds epsW, the same threshold
  // the vertex stage's unguarded clip.w divide depends on staying positive.
  // epsW is a RELATIVE fraction of the clip-w swing (|cw| + wAmp). Not 1e-6:
  // f32-narrowing eStart/eSpan alone spends ~75% of that budget, so 1e-5 leaves
  // ~5-18× margin against the shader re-sampling w(E), and only on real
  // hardware trig (~1 ulp), not WGSL's guaranteed 2^-11 sin/cos floor. Not
  // larger: the cut shows, as a trail ending in mid-screen where it passes
  // nearer than 2 * eps semi-major axes.
  const cw = cCw;
  const aw = cSw;
  const bw = cTw;
  const wAmp = Math.hypot(aw, bw);
  const epsW = 1e-5 * (Math.abs(cw) + wAmp);
  const TAU = 2 * Math.PI;
  let eStart = 0;
  let eSpan = TAU;
  if (cw + wAmp <= epsW) {
    eSpan = 0; // entirely behind — the caller culls the instance
  } else if (cw - wAmp <= epsW) {
    const phi = Math.atan2(bw, aw);
    const alpha = Math.acos(Math.min(1, Math.max(-1, (epsW - cw) / wAmp)));
    eStart = phi - alpha;
    eSpan = 2 * alpha;
  }

  const at = row * 3;
  out.cc[at] = cCx;
  out.cc[at + 1] = cCy;
  out.cc[at + 2] = cCw;
  out.ac[at] = cSx;
  out.ac[at + 1] = cSy;
  out.ac[at + 2] = cSw;
  out.bc[at] = cTx;
  out.bc[at + 1] = cTy;
  out.bc[at + 2] = cTw;
  out.arc[row * 2] = eStart;
  out.arc[row * 2 + 1] = eSpan;
}
