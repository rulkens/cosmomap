/** Risk: drawing the centre loses or invents light, or cannot be taken back. */
import { describe, expect, it } from 'vitest';
import { centreOutlinesOf } from '../../../../../tools/galaxy-renderer/src/structure/centreOutlinesOf';
import { withCentreOutline } from '../../../../../tools/galaxy-renderer/src/structure/withCentreOutline';
import { withCentrePart } from '../../../../../tools/galaxy-renderer/src/structure/withCentrePart';
import { barredGalaxy } from '../../../../layers/milkyWay/document/barredGalaxy';

const bulge = { ...barredGalaxy.bulge, light: 0.4, radius: 0.2 };
const round = { ...barredGalaxy, bulge, bar: { ...barredGalaxy.bar, light: 0 } };

describe('centre edits', () => {
  it('moves the light with a bulge squeezed into a bar, and back', () => {
    const squeezed = withCentreOutline(round, 'bulge', { a: 0.3, b: 0.1, angle: 1 });
    expect(squeezed.bulge.light).toBe(0);
    expect(squeezed.bar).toMatchObject({ light: 0.4, length: 0.3, width: 0.1, angle: 1 });

    const back = withCentreOutline(squeezed, 'bar', { a: 0.25, b: 0.2, angle: 1 });
    expect(back.bar.light).toBe(0);
    expect(back.bulge).toMatchObject({ light: 0.4, radius: 0.25 });
  });

  it('keeps each name when both parts have light', () => {
    const both = withCentrePart(round, 'bar');
    const next = withCentreOutline(both, 'bar', { a: 0.2, b: 0.18, angle: 0 });
    expect(next.bar.light).toBeGreaterThan(0);
    expect(next.bulge.light).toBe(0.4);
  });

  it('adds a part with the type’s light on top, and leaves the other alone', () => {
    const both = withCentrePart(round, 'bar');
    expect(both.bar.light).toBeGreaterThan(0);
    expect(both.bar.blobs.length).toBeGreaterThan(0);
    expect(both.bulge).toBe(round.bulge);
    expect(both.disc).toBe(round.disc);
    expect(Object.keys(centreOutlinesOf(both))).toEqual(['bulge', 'bar']);
  });

  it('returns the same galaxy when the outline asks for nothing new', () => {
    expect(withCentreOutline(round, 'bulge', { a: 0.2, b: 0.15, angle: 0 })).toBe(round);
  });
});
