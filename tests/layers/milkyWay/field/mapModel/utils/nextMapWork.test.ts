/** Risk: a drag shows new light on old dust, or never lands because each edit restarts the build. */
import { describe, expect, it } from 'vitest';
import type { MapWork } from '../../../../../../src/layers/milkyWay/field/mapModel/@types/MapWork';
import { nextMapWork } from '../../../../../../src/layers/milkyWay/field/mapModel/utils/nextMapWork';

/** `light` tells models apart; `dust` is what the network reads. */
const work = (light: string, dust: string) =>
  ({ asset: { light }, request: { dust } }) as unknown as MapWork;

const A = work('a', '1');

describe('nextMapWork', () => {
  it('draws nothing before the first build lands', () => {
    const next = nextMapWork({
      drawn: null,
      built: null,
      wanted: A,
      loading: false,
      failed: false,
    });
    expect(next).toEqual({ draw: null, start: A });
  });

  it('shows a light edit at once, over the dust it has', () => {
    const bulge = work('a2', '1');
    const next = nextMapWork({ drawn: A, built: A, wanted: bulge, loading: false, failed: false });
    expect(next).toEqual({ draw: bulge, start: null });
  });

  it('makes edits during a build wait, then swaps and starts only the newest', () => {
    const [b, c, d] = [work('b', '2'), work('c', '3'), work('d', '4')];
    for (const wanted of [b, c, d]) {
      const busy = nextMapWork({ drawn: A, built: A, wanted, loading: true, failed: false });
      expect(busy).toEqual({ draw: A, start: null });
    }
    const landed = nextMapWork({ drawn: A, built: b, wanted: d, loading: false, failed: false });
    expect(landed).toEqual({ draw: b, start: d });
  });

  it('does not fall back to an older build of dust that is already drawn', () => {
    const relit = work('a2', '1');
    const wanted = work('b', '2');
    const next = nextMapWork({ drawn: relit, built: A, wanted, loading: true, failed: false });
    expect(next.draw).toBe(relit);
  });

  it('shows a model whose build gave up rather than none', () => {
    const next = nextMapWork({ drawn: null, built: null, wanted: A, loading: false, failed: true });
    expect(next).toEqual({ draw: A, start: null });
  });
});
