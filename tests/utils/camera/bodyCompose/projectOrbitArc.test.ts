/**
 * projectOrbitArc — the clip basis reprojects like the ordinary pipeline, and the arc is exactly
 * the in-front part of the orbit.
 */

import { describe, expect, it } from 'vitest';
import { mat4d } from 'wgpu-matrix';

import { projectOrbitArc } from '../../../../src/utils/camera/bodyCompose/projectOrbitArc';
import type { OrbitTrailColumns } from '../../../../src/services/gpu/renderers/bodies/@types/OrbitTrailColumns';
import type { Vec2 } from '../../../../packages/shared/src/@types/math/Vec2';
import type { Vec3 } from '../../../../packages/shared/src/@types/math/Vec3';

// ── Shared fixture: a tilted ellipse viewed by a plain perspective camera ────

const renderOrigin: Vec3 = [0, 0, 0];
const C: Vec3 = [2, 1, 0.5]; // ellipse centre
const A: Vec3 = [1.5, 0, 0]; // semi-major (world)
const B: Vec3 = [0, 1.2, 0.3]; // semi-minor (world, tilted out of a cardinal plane)
const viewportPx: Vec2 = [800, 600];

// A concrete f64 view-projection, built independently of the util:
// VP = perspective · lookAt (the ordinary camera pipeline).
const VP = mat4d.multiply(
  mat4d.perspective(Math.PI / 4, viewportPx[0] / viewportPx[1], 0.1, 100),
  mat4d.lookAt([2, 1, 6], C, [0, 1, 0]),
) as Float64Array;

/** One-row columns for `projectOrbitArc` to write into, read back as the three results. */
function compose(vp: Float64Array, centre: Vec3, major: Vec3, minor: Vec3, origin: Vec3) {
  const lanes = () => new Float32Array(3);
  const out = {
    cc: lanes(),
    ac: lanes(),
    bc: lanes(),
    arc: new Float32Array(2),
  };
  projectOrbitArc(vp, centre, major, minor, origin, out as unknown as OrbitTrailColumns, 0);
  return {
    clipBasis: [out.cc, out.ac, out.bc] as const,
    arc: [out.arc[0]!, out.arc[1]!] as const,
  };
}

// Forward-project a world point to a backing-store pixel via the STANDARD
// pipeline — deliberately not the function under test.
function projectToPixel(P: Vec3): Vec2 {
  const x = P[0] - renderOrigin[0];
  const y = P[1] - renderOrigin[1];
  const z = P[2] - renderOrigin[2];
  const cx = VP[0]! * x + VP[4]! * y + VP[8]! * z + VP[12]!;
  const cy = VP[1]! * x + VP[5]! * y + VP[9]! * z + VP[13]!;
  const cw = VP[3]! * x + VP[7]! * y + VP[11]! * z + VP[15]!;
  const ndcX = cx / cw;
  const ndcY = cy / cw;
  // NDC → pixel: x maps [-1,1]→[0,W]; y flips (NDC-up → pixel-down).
  return [(ndcX * 0.5 + 0.5) * viewportPx[0], (0.5 - 0.5 * ndcY) * viewportPx[1]];
}

// ── Clip basis (screen-space ribbon impostor) ───────────────────────
//
// Not a mirror: the oracle is the ordinary projection of the world point.

describe('projectOrbitArc — clip basis', () => {
  // NDC → pixel, the same viewport convention `projectToPixel` above uses.
  function ndcToPixel(ndcX: number, ndcY: number): Vec2 {
    return [(ndcX * 0.5 + 0.5) * viewportPx[0], (0.5 - 0.5 * ndcY) * viewportPx[1]];
  }

  it('the clip basis reprojects sample orbit points onto their projected pixels', () => {
    const { clipBasis } = compose(VP, C, A, B, renderOrigin);
    const [Cc, Ac, Bc] = clipBasis;

    for (const E of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2, 0.7]) {
      const cosE = Math.cos(E);
      const sinE = Math.sin(E);
      const clipX = Cc[0]! + cosE * Ac[0]! + sinE * Bc[0]!;
      const clipY = Cc[1]! + cosE * Ac[1]! + sinE * Bc[1]!;
      const clipW = Cc[2]! + cosE * Ac[2]! + sinE * Bc[2]!;
      const [px, py] = ndcToPixel(clipX / clipW, clipY / clipW);

      const P: Vec3 = [
        C[0] + cosE * A[0] + sinE * B[0],
        C[1] + cosE * A[1] + sinE * B[1],
        C[2] + cosE * A[2] + sinE * B[2],
      ];
      const [expectedPx, expectedPy] = projectToPixel(P);

      expect(px).toBeCloseTo(expectedPx, 3);
      expect(py).toBeCloseTo(expectedPy, 3);
    }
  });
});

// ── Visible arc (CPU closed-form near-plane clip, spec Task 11) ─────────────
//
// `w(E) = Cc.z + cos(E)*Ac.z + sin(E)*Bc.z` (index 2 of each padded clip
// column, per the (x, y, w) lane order) is the same
// sinusoid the vertex stage samples. These tests reconstruct it from the
// returned `clipBasis` rather than asserting numbers — a sign slip in `phi`
// or a swapped `eStart`/`eSpan` should fail one of these, not just the
// clip basis test above (which only sample E = 0, pi/2, pi, ...
// and never look at the arc bounds).

describe('projectOrbitArc — visible arc', () => {
  function perspectiveLookAt(eye: Vec3, target: Vec3): Float64Array {
    return mat4d.multiply(
      mat4d.perspective(Math.PI / 4, viewportPx[0] / viewportPx[1], 0.1, 100),
      mat4d.lookAt(eye, target, [0, 1, 0]),
    ) as Float64Array;
  }

  function wAt(clipBasis: readonly [Float32Array, Float32Array, Float32Array], E: number): number {
    const [Cc, Ac, Bc] = clipBasis;
    return Cc[2]! + Math.cos(E) * Ac[2]! + Math.sin(E) * Bc[2]!;
  }

  it('an orbit entirely in front of the camera is fully visible', () => {
    // The shared fixture camera above looks straight at C from outside the
    // ellipse — every sample is in front.
    const { arc } = compose(VP, C, A, B, renderOrigin);
    // The arc is f32 on the column, so 2π only to f32 precision.
    expect(arc[1]).toBeCloseTo(2 * Math.PI, 5);
  });

  it('an orbit entirely behind the camera is culled', () => {
    // Eye well past the ellipse along +A, looking further away from it —
    // every orbit point sits behind the eye along the view direction.
    const eye: Vec3 = [C[0] + 5 * A[0], C[1] + 5 * A[1], C[2] + 5 * A[2]];
    const target: Vec3 = [eye[0] + A[0], eye[1] + A[1], eye[2] + A[2]];
    const { arc } = compose(perspectiveLookAt(eye, target), C, A, B, renderOrigin);
    expect(arc[1]).toBe(0);
  });

  it("a straddling orbit's arc is exactly the in-front interval", () => {
    // Eye inside the orbit's own plane (offset from C along A, short of
    // periapsis), looking further along A: A and B are world-orthogonal in
    // this fixture (A.B == 0), so w(E) is exactly proportional to
    // (cos(E) - 0.5) here — negative over roughly half the orbit.
    const eye: Vec3 = [C[0] + 0.5 * A[0], C[1] + 0.5 * A[1], C[2] + 0.5 * A[2]];
    const target: Vec3 = [eye[0] + A[0] * 10, eye[1] + A[1] * 10, eye[2] + A[2] * 10];
    const { arc, clipBasis } = compose(perspectiveLookAt(eye, target), C, A, B, renderOrigin);
    const [eStart, eSpan] = arc;

    // Genuinely straddling — neither the fully-open nor fully-closed branch.
    expect(eSpan).toBeGreaterThan(0);
    expect(eSpan).toBeLessThan(2 * Math.PI - 1e-3);

    const delta = 1e-3;
    // In front at both ends and at interior samples.
    expect(wAt(clipBasis, eStart)).toBeGreaterThan(0);
    expect(wAt(clipBasis, eStart + eSpan)).toBeGreaterThan(0);
    for (const t of [0.25, 0.5, 0.75]) {
      expect(wAt(clipBasis, eStart + t * eSpan)).toBeGreaterThan(0);
    }
    // `w` decreasing just past either end is NOT enough to pin the endpoints:
    // any sub-interval of the true arc also satisfies "positive inside,
    // smaller further out" (w is monotone moving away from phi on either
    // side). The property that actually locates the crossing is that w has
    // gone NON-POSITIVE just outside — behind the camera — which a truncated
    // arc (e.g. eSpan cut in half) would fail here.
    expect(wAt(clipBasis, eStart - delta)).toBeLessThanOrEqual(0);
    expect(wAt(clipBasis, eStart + eSpan + delta)).toBeLessThanOrEqual(0);
  });
});
