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

/** One-row columns for `projectOrbitArc` to write into, read back as the basis and sampling. */
function compose(
  vp: Float64Array,
  centre: Vec3,
  major: Vec3,
  minor: Vec3,
  origin: Vec3,
  nearAnomaly = 0.4,
  nearRatio = 0.5,
) {
  const lanes = () => new Float32Array(3);
  const out = {
    nearClip: lanes(),
    tangentClip: lanes(),
    radialClip: lanes(),
    arc: new Float32Array(4),
  };
  projectOrbitArc(
    vp,
    centre,
    major,
    minor,
    origin,
    nearAnomaly,
    nearRatio,
    out as unknown as OrbitTrailColumns,
    0,
  );
  return {
    clipBasis: [out.nearClip, out.tangentClip, out.radialClip] as const,
    arc: [out.arc[0]!, out.arc[1]!, out.arc[2]!, out.arc[3]!] as const,
  };
}

type Basis = ReturnType<typeof compose>['clipBasis'];
type Arc = ReturnType<typeof compose>['arc'];

/** The rooted form in f32 arithmetic, lane `lane` of (x, y, w), as the shader evaluates it. */
function clipAt([near, tangent, radial]: Basis, d: number, lane: number): number {
  const f = Math.fround;
  const halfSine = f(Math.sin(f(0.5 * d)));
  const along = f(f(near[lane]!) + f(f(Math.sin(d)) * tangent[lane]!));
  return f(along - f(f(2 * f(halfSine * halfSine)) * radial[lane]!));
}

/** The ribbon's sample `i` of 96 in f32: radians from the nearest point. */
function sampleD([uStart, uEnd, ratio]: Arc, i: number): number {
  const f = Math.fround;
  const u = f(uStart + f(f(uEnd - uStart) * f(i / 96)));
  return f(ratio * f(Math.sinh(u)));
}

/** Clip (x, y, w) of a world point, straight through `vp`: the oracle, not the util under test. */
function clipOf(vp: Float64Array, [x, y, z]: Vec3): Vec3 {
  return [0, 1, 3].map((r) => vp[r]! * x + vp[4 + r]! * y + vp[8 + r]! * z + vp[12 + r]!) as Vec3;
}

/** Clip (x, y, w) to backing-store pixels, y down. */
function toPixel([x, y, w]: Vec3): Vec2 {
  return [((x / w) * 0.5 + 0.5) * viewportPx[0], (0.5 - (0.5 * y) / w) * viewportPx[1]];
}

// ── Clip basis (screen-space ribbon impostor) ───────────────────────
//
// Not a mirror: the oracle is the ordinary projection of the world point.

describe('projectOrbitArc — clip basis', () => {
  it('the clip basis reprojects sample orbit points onto their projected pixels', () => {
    const nearAnomaly = 0.4;
    const { clipBasis } = compose(VP, C, A, B, renderOrigin, nearAnomaly);

    for (const E of [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2, 0.7]) {
      const d = E - nearAnomaly;
      const [px, py] = toPixel([0, 1, 2].map((lane) => clipAt(clipBasis, d, lane)) as Vec3);

      const P: Vec3 = [
        C[0] + Math.cos(E) * A[0] + Math.sin(E) * B[0],
        C[1] + Math.cos(E) * A[1] + Math.sin(E) * B[1],
        C[2] + Math.cos(E) * A[2] + Math.sin(E) * B[2],
      ];
      const [expectedPx, expectedPy] = toPixel(clipOf(VP, P));

      expect(px).toBeCloseTo(expectedPx, 3);
      expect(py).toBeCloseTo(expectedPy, 3);
    }
  });
});

// ── Eye near the line ───────────────────────────────────────────────
//
// A unit circle in the x-z plane; the camera sits on that plane, `ratio` outside the point at
// `E0`, and looks along the line there, or straight out from or in towards the orbit.

const O: Vec3 = [0, 0, 0];
const X: Vec3 = [1, 0, 0];
const Z: Vec3 = [0, 0, -1];
const E0 = 0.7;

function nearLineCamera(ratio: number, forward: 'along' | 'outward' | 'inward'): Float64Array {
  const radial: Vec3 = [Math.cos(E0), 0, -Math.sin(E0)];
  const tangent: Vec3 = [-Math.sin(E0), 0, -Math.cos(E0)];
  const eye = radial.map((v) => v * (1 + ratio)) as Vec3;
  const look = {
    along: tangent,
    outward: radial,
    inward: radial.map((v) => -v) as Vec3,
  }[forward];
  // lookAt about the eye itself, then a separate translation: the eye's own offset would otherwise
  // swallow `ratio` in the target subtraction.
  const view = mat4d.lookAt(O, look, [0, 1, 0]);
  mat4d.translate(view, [-eye[0], -eye[1], -eye[2]], view);
  const projection = mat4d.perspective(Math.PI / 4, viewportPx[0] / viewportPx[1], ratio / 10, 100);
  return mat4d.multiply(projection, view) as Float64Array;
}

describe('projectOrbitArc — eye near the line', () => {
  it('the rooted form in f32 stays within 0.1 px of f64 at 1e-6 semi-major axes away', () => {
    const ratio = 1e-6;
    const vp = nearLineCamera(ratio, 'along');
    const { clipBasis } = compose(vp, O, X, Z, O, E0, ratio);
    // Ahead of the eye, from a few times its distance out: where the line is on screen.
    let worst = 0;
    for (const k of [3, 5, 10, 30, 100, 1000]) {
      const d = k * ratio;
      const [px, py] = toPixel([0, 1, 2].map((lane) => clipAt(clipBasis, d, lane)) as Vec3);
      const [exactX, exactY] = toPixel(clipOf(vp, [Math.cos(E0 + d), 0, -Math.sin(E0 + d)]));
      worst = Math.max(worst, Math.hypot(px - exactX, py - exactY));
    }
    expect(worst).toBeLessThan(0.1);
  });

  for (const ratio of [1e-3, 1e-6]) {
    for (const forward of ['along', 'outward', 'inward'] as const) {
      it(`every sample has w > 0 in f32, ${ratio} away, looking ${forward}`, () => {
        const vp = nearLineCamera(ratio, forward);
        const { clipBasis, arc } = compose(vp, O, X, Z, O, E0, ratio);
        const culled = arc[0] === arc[1];
        // Looking away from the orbit leaves nothing but what curves back in front.
        for (let i = 0; !culled && i <= 96; i++) {
          expect(clipAt(clipBasis, sampleD(arc, i), 2), `sample ${i}`).toBeGreaterThan(0);
        }
        if (forward !== 'outward') expect(culled).toBe(false);
      });
    }
  }
});

// ── Visible arc (CPU closed-form near-plane clip) ─────────────
//
// `w(d)` (lane 2 of each (x, y, w) clip column) is the same
// sinusoid the vertex stage samples. These tests reconstruct it from the
// returned `clipBasis` rather than asserting numbers — a sign slip in the peak angle
// or swapped ends should fail one of these, not just the
// clip basis test above (which samples fixed E and never looks at the arc bounds).

describe('projectOrbitArc — visible arc', () => {
  function perspectiveLookAt(eye: Vec3, target: Vec3): Float64Array {
    return mat4d.multiply(
      mat4d.perspective(Math.PI / 4, viewportPx[0] / viewportPx[1], 0.1, 100),
      mat4d.lookAt(eye, target, [0, 1, 0]),
    ) as Float64Array;
  }

  /** The visible arc's ends, radians from the nearest point. */
  function ends([uStart, uEnd, ratio]: Arc): Vec2 {
    return [ratio * Math.sinh(uStart), ratio * Math.sinh(uEnd)];
  }

  it('an orbit entirely in front of the camera is fully visible', () => {
    // The shared fixture camera above looks straight at C from outside the
    // ellipse — every sample is in front.
    const { arc } = compose(VP, C, A, B, renderOrigin);
    // The sampling is f32 on the column, so ±π only to f32 precision.
    const [from, to] = ends(arc);
    expect(from).toBeCloseTo(-Math.PI, 5);
    expect(to).toBeCloseTo(Math.PI, 5);
  });

  it('an orbit entirely behind the camera is culled', () => {
    // Eye well past the ellipse along +A, looking further away from it —
    // every orbit point sits behind the eye along the view direction.
    const eye: Vec3 = [C[0] + 5 * A[0], C[1] + 5 * A[1], C[2] + 5 * A[2]];
    const target: Vec3 = [eye[0] + A[0], eye[1] + A[1], eye[2] + A[2]];
    const { arc } = compose(perspectiveLookAt(eye, target), C, A, B, renderOrigin);
    expect(arc[1]).toBe(arc[0]);
  });

  it("a straddling orbit's arc is exactly the in-front interval", () => {
    // Eye inside the orbit's own plane (offset from C along A, short of
    // periapsis), looking further along A: A and B are world-orthogonal in
    // this fixture (A.B == 0), so w(E) is exactly proportional to
    // (cos(E) - 0.5) here — negative over roughly half the orbit.
    const eye: Vec3 = [C[0] + 0.5 * A[0], C[1] + 0.5 * A[1], C[2] + 0.5 * A[2]];
    const target: Vec3 = [eye[0] + A[0] * 10, eye[1] + A[1] * 10, eye[2] + A[2] * 10];
    const { arc, clipBasis } = compose(perspectiveLookAt(eye, target), C, A, B, renderOrigin);
    const [from, to] = ends(arc);

    // Genuinely straddling — neither the fully-open nor fully-closed branch.
    expect(to - from).toBeGreaterThan(0);
    expect(to - from).toBeLessThan(2 * Math.PI - 1e-3);

    const delta = 1e-3;
    // In front at both ends and at interior samples.
    expect(clipAt(clipBasis, from, 2)).toBeGreaterThan(0);
    expect(clipAt(clipBasis, to, 2)).toBeGreaterThan(0);
    for (const t of [0.25, 0.5, 0.75]) {
      expect(clipAt(clipBasis, from + t * (to - from), 2)).toBeGreaterThan(0);
    }
    // `w` decreasing just past either end is NOT enough to pin the endpoints:
    // any sub-interval of the true arc also satisfies "positive inside,
    // smaller further out" (w is monotone moving away from phi on either
    // side). The property that actually locates the crossing is that w has
    // gone NON-POSITIVE just outside — behind the camera — which a truncated
    // arc (e.g. the span cut in half) would fail here.
    expect(clipAt(clipBasis, from - delta, 2)).toBeLessThanOrEqual(0);
    expect(clipAt(clipBasis, to + delta, 2)).toBeLessThanOrEqual(0);
  });
});
