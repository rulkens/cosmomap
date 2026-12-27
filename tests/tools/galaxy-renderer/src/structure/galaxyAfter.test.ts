/** Risk: an edit of the drawing changes another part of the galaxy than the one drawn. */
import { describe, expect, it } from 'vitest';
import type { GalaxyOutline } from '../../../../../src/@types/galaxy/GalaxyOutline';
import type { Galaxy } from '../../../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import { withCentrePart } from '../../../../../src/layers/milkyWay/document/utils/centre/withCentrePart';
import { newCurveId } from '../../../../../src/utils/galaxy/structure/curves/newCurveId';
import { splitCurve } from '../../../../../src/utils/galaxy/structure/curves/splitCurve';
import { drawingOfGalaxy } from '../../../../../tools/galaxy-renderer/src/structure/drawingOfGalaxy';
import { galaxyAfter } from '../../../../../tools/galaxy-renderer/src/structure/galaxyAfter';
import { invented } from '../../../../layers/milkyWay/field/drawnArms/inventedSpiral';
import { barredGalaxy } from '../../../../layers/milkyWay/document/barredGalaxy';

const noBar: Galaxy = { ...barredGalaxy, bar: { ...barredGalaxy.bar, light: 0 } };
const noBulge: Galaxy = { ...barredGalaxy, bulge: { ...barredGalaxy.bulge, light: 0 } };

const draw = (galaxy: Galaxy, centre: readonly GalaxyOutline[]) =>
  galaxyAfter(galaxy, { ...drawingOfGalaxy(galaxy), centre }, null);

describe('galaxyAfter', () => {
  it('arms is the galaxy’s own list', () => {
    expect(drawingOfGalaxy(barredGalaxy).arms).toBe(barredGalaxy.arms);
  });

  it('an unchanged drawing returns the same galaxy', () => {
    for (const galaxy of [barredGalaxy, noBar, noBulge]) {
      expect(galaxyAfter(galaxy, drawingOfGalaxy(galaxy), null)).toBe(galaxy);
    }
  });

  it('a removed outline writes that part’s light 0 and keeps its other values', () => {
    const [bulge] = drawingOfGalaxy(barredGalaxy).centre;
    const next = draw(barredGalaxy, [bulge!]);
    expect(next.bar).toEqual({ ...barredGalaxy.bar, light: 0 });
    expect(next.bulge).toBe(barredGalaxy.bulge);
    expect(next.sources['bar.light'].kind).toBe('edited');
  });

  it('an added outline takes the typical light, colour and shape', () => {
    const [bulge] = drawingOfGalaxy(noBar).centre;
    const next = draw(noBar, [bulge!, { a: 0.9, b: 0.1, angle: 2 }]);
    expect(next.bar).toEqual(withCentrePart(noBar, 'bar').bar);
    expect(next.bar.light).toBeGreaterThan(0);
  });

  it('a lone outline squeezed to a bar carries its light', () => {
    const next = draw(noBar, [{ a: 0.05, b: 0.02, angle: 0 }]);
    expect(next.bar).toMatchObject({ light: 0.15, length: 0.05, width: 0.02 });
    expect(next.bulge.light).toBe(0);
  });

  it('either handle of a round bulge sets its radius', () => {
    const bar = drawingOfGalaxy(barredGalaxy).centre[1]!;
    for (const bulge of [
      { a: 0.08, b: 0.05, angle: 0 },
      { a: 0.05, b: 0.08, angle: 0 },
    ]) {
      expect(draw(barredGalaxy, [bulge, bar]).bulge.radius).toBe(0.08);
    }
  });

  it('a lone wide bar is deleted as a bar', () => {
    const wide: Galaxy = { ...noBulge, bar: { ...noBulge.bar, width: 0.2 } };
    const next = draw(wide, []);
    expect(next.bar.light).toBe(0);
    expect(next.bulge).toBe(wide.bulge);
  });

  it('a split recut cuts maps.curves at the matching place, under the same outer id', () => {
    // The drawn curve keeps the old place of a point the arm has since moved.
    const [arm, other] = barredGalaxy.arms;
    const nodes = arm!.nodes.map((n, i) => (i === 10 ? { ...n, radius: n.radius * 1.05 } : n));
    const moved: Galaxy = { ...barredGalaxy, arms: [{ ...arm!, nodes }, other!] };
    const outer = newCurveId([...moved.arms, ...moved.maps.curves], 'arm');
    const drawing = drawingOfGalaxy(moved);
    const next = galaxyAfter(
      moved,
      { ...drawing, arms: splitCurve(drawing.arms, 'arm-1', 10, outer) },
      { type: 'split', id: 'arm-1', node: 10, outer },
    );
    const [inner, , cut] = next.maps.curves;
    expect(cut!.id).toBe(next.arms.at(-1)!.id);
    expect(inner!.nodes.at(-1)!.radius).toBeCloseTo(arm!.nodes[10]!.radius, 2);
    expect(cut!.nodes[0]).toEqual(inner!.nodes.at(-1));
    expect(cut!.nodes.at(-1)).toEqual(arm!.nodes.at(-1));
  });

  it("leaves a generated galaxy's recipe curves alone on a split", () => {
    const made = invented('Sb');
    const arm = made.arms[0]!;
    const outer = newCurveId([...made.arms, ...made.maps.curves], 'arm');
    const drawing = drawingOfGalaxy(made);
    const next = galaxyAfter(
      made,
      { ...drawing, arms: splitCurve(drawing.arms, arm.id, 4, outer) },
      { type: 'split', id: arm.id, node: 4, outer },
    );
    expect(next.arms.length).toBe(made.arms.length + 1);
    expect(next.maps.curves).toBe(made.maps.curves);
  });
});
