import type { Vec3 } from '../../../../packages/shared/src/@types/math/Vec3';
import type { OrbitTrailColumns } from '../../../services/gpu/renderers/bodies/@types/OrbitTrailColumns';

// A cut arc's end keeps this fraction of its own distance from the eye in clip-w.
const ARC_MARGIN = 1e-4;
// Floor of the sample spacing's scale, for an eye exactly on the line.
const MIN_NEAR_RATIO = 1e-9;

/**
 * One orbit ellipse as row `row` of the trail columns, rooted at its point nearest the eye
 * (`nearAnomaly` E0): `near + sin d·tangent − (1 − cos d)·radial`, `d = E − E0`. Writes that clip
 * basis (the x, y, w rows, to an arbitrary positive scale; the trail is depthless) and `arc`,
 * `[uStart, uEnd, nearRatio, E0]`: the ribbon samples `d = nearRatio·sinh u`, so samples crowd
 * where the line is near the eye. `nearRatio` is that nearest distance over the semi-major axis.
 *
 * Composed in f64 and narrowed only on write: the view-projection's large translation column nearly
 * cancels the ~1e-12 Mpc centre, so `slabVpF64` is `view.slab.vp`, NEVER the narrowed `view.vp`.
 * Clip-w is a sinusoid in E, so the visible part is exactly one interval: `d` runs `-π..π` with the
 * whole orbit in front (also for a non-finite one, whose NaN vertices drop), and
 * `uStart == uEnd` with none of it.
 */
export function projectOrbitArc(
  slabVpF64: Float64Array,
  centerMpc: Readonly<Vec3>,
  semiMajorMpc: Readonly<Vec3>,
  semiMinorMpc: Readonly<Vec3>,
  renderOriginMpc: Readonly<Vec3>,
  nearAnomaly: number,
  nearRatio: number,
  out: Pick<OrbitTrailColumns, 'nearClip' | 'tangentClip' | 'radialClip' | 'arc'>,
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

  // The same basis rooted at E0, in f64: `near` is small where the eye is near the line.
  const cos0 = Math.cos(nearAnomaly);
  const sin0 = Math.sin(nearAnomaly);
  const rx = cos0 * cSx + sin0 * cTx;
  const ry = cos0 * cSy + sin0 * cTy;
  const rw = cos0 * cSw + sin0 * cTw;
  const tx = cos0 * cTx - sin0 * cSx;
  const ty = cos0 * cTy - sin0 * cSy;
  const tw = cos0 * cTw - sin0 * cSw;
  const nx = cCx + rx;
  const ny = cCy + ry;
  const nw = cCw + rw;

  // Visible arc in closed form. w(E) = Cw + Aw·cosE + Bw·sinE = Cw + R·cos(E − φ); the arc is
  // where w clears a margin the vertex stage's unguarded clip.w divide depends on: its f32 error
  // grows with |d| (and nearRatio at d = 0), so the margin does too and the cut never shows.
  const TAU = 2 * Math.PI;
  const cw = cCw;
  const wAmp = Math.hypot(cSw, cTw);
  const ratio = Math.max(nearRatio, MIN_NEAR_RATIO);
  const floor = ARC_MARGIN * (Math.abs(nw) + ratio * wAmp);
  const slope = ARC_MARGIN * wAmp;
  const phi = Math.atan2(cTw, cSw);
  const peak = phi - nearAnomaly - TAU * Math.round((phi - nearAnomaly) / TAU);
  const trough = peak - (peak > 0 ? Math.PI : -Math.PI);
  let from = -Math.PI;
  let to = Math.PI;
  if (cw + wAmp <= floor + slope * Math.abs(peak)) {
    from = to = 0; // entirely behind — the caller culls the instance
  } else if (cw - wAmp <= floor + slope * Math.abs(trough)) {
    const halfSpan = (w: number) => Math.acos(Math.min(1, Math.max(-1, (w - cw) / wAmp)));
    const crossing = halfSpan(0);
    from = peak - halfSpan(floor + slope * Math.abs(peak - crossing));
    to = peak + halfSpan(floor + slope * Math.abs(peak + crossing));
  }

  // Any positive scale draws the same: this one keeps a near sample's w far from f32's floor.
  const scale = 1 / (Math.abs(nw) + wAmp || 1);
  const at = row * 3;
  out.nearClip[at] = nx * scale;
  out.nearClip[at + 1] = ny * scale;
  out.nearClip[at + 2] = nw * scale;
  out.tangentClip[at] = tx * scale;
  out.tangentClip[at + 1] = ty * scale;
  out.tangentClip[at + 2] = tw * scale;
  out.radialClip[at] = rx * scale;
  out.radialClip[at + 1] = ry * scale;
  out.radialClip[at + 2] = rw * scale;
  out.arc[row * 4] = Math.asinh(from / ratio);
  out.arc[row * 4 + 1] = Math.asinh(to / ratio);
  out.arc[row * 4 + 2] = ratio;
  out.arc[row * 4 + 3] = nearAnomaly;
}
