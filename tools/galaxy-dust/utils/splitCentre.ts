import type { Galaxy } from '../../../src/layers/milkyWay/@types/galaxy/Galaxy';
import type { GalaxyBarBlob } from '../../../src/layers/milkyWay/@types/galaxy/GalaxyBarBlob';
import type { GalaxyLightParts } from '../@types/GalaxyLightParts';
import type { GalaxyMeasurements } from '../@types/GalaxyMeasurements';
import { barAngleOfMaps } from './barAngleOfMaps';
import { barGaussians } from './centreGaussians';
import { barLightInMaps } from './barLightInMaps';
import { moveCentreLight } from './moveCentreLight';

/** A bar this close to the fitted one, in disc radii or radians, is the fitted one. */
const SAME = 1e-3;

/**
 * The centre of a galaxy whose disc maps are a picture of it: a bulge or bar has only the light
 * that was taken out of those maps, else it would be drawn twice. A bar of another size than the
 * fitted one, or one the owner drew where the fit found none, takes its light out of the maps here.
 */
export function splitCentre(
  parts: GalaxyLightParts,
  from: {
    /** `centre.json` as the fit wrote it: what it took out of the maps. */
    readonly fitted: GalaxyMeasurements;
    /** The shape of a bar the fit found none for. */
    readonly barShape: Galaxy['bar'];
    readonly sources: Readonly<Galaxy['sources']>;
  },
): { readonly parts: GalaxyLightParts; readonly sources: Partial<Galaxy['sources']> } {
  const { fitted, barShape, sources } = from;
  const { halo, maps } = parts;
  let { disc } = parts;
  const value = (name: keyof GalaxyMeasurements) => fitted[name]?.value as number | undefined;
  const bulge = { ...parts.bulge, light: value('bulge.light') ?? 0 };
  let bar = { ...parts.bar, light: value('bar.light') ?? 0 };
  const marked: { -readonly [K in keyof Galaxy['sources']]?: Galaxy['sources'][K] } = {};
  // A stated bulge size is an upper bound: the light was fitted within it.
  const held = value('bulge.radius');
  if (bulge.light > 0 && held !== undefined && held < bulge.radius) {
    bulge.radius = held;
    marked['bulge.radius'] = { kind: 'measured', from: fitted['bulge.radius']!.source.from };
  }
  const taken = { kind: 'measured', from: 'what the disc maps gave up' } as const;
  if (bulge.light === 0) marked['bulge.light'] = taken;

  const drawn = (name: keyof Galaxy['sources']) => sources[name]?.kind === 'edited';
  const fit =
    bar.light > 0
      ? {
          ...bar,
          length: value('bar.length')!,
          width: value('bar.width')!,
          angle: value('bar.angle')!,
          blobs: fitted['bar.blobs']!.value as readonly GalaxyBarBlob[],
        }
      : null;
  // Width and height stay in proportion to the length, unless the owner stated them.
  if (fit && !drawn('bar.width') && bar.length > 0 && fit.length > 0) {
    const stretch = bar.length / fit.length;
    bar = { ...bar, width: bar.width * stretch, height: bar.height * stretch };
  }
  const reshaped =
    fit !== null &&
    [bar.length - fit.length, bar.width - fit.width, bar.angle - fit.angle].some(
      (change) => Math.abs(change) > SAME,
    );
  if (!fit) {
    marked['bar.light'] = taken;
    if (!drawn('bar.length')) return { parts: { disc, bulge, bar, halo, maps }, sources: marked };
    const stretch = bar.length / barShape.length;
    bar = {
      ...barShape,
      length: bar.length,
      angle: drawn('bar.angle') ? bar.angle : barAngleOfMaps(maps, bar.length),
      width: drawn('bar.width') ? bar.width : barShape.width * stretch,
      height: drawn('bar.width') ? bar.height : barShape.height * stretch,
      light: 0,
    };
    if (!drawn('bar.angle')) {
      marked['bar.angle'] = { kind: 'measured', from: 'the m = 2 phase of the disc map' };
    }
  } else if (!reshaped) {
    return { parts: { disc, bulge, bar, halo, maps }, sources: marked };
  }

  const wanted = fit ? fit.light : barLightInMaps(maps, disc, bar);
  if (!(wanted > 0)) {
    return { parts: { disc, bulge, bar: { ...bar, light: 0 }, halo, maps }, sources: marked };
  }
  const moved = moveCentreLight(
    maps,
    disc,
    fit ? barGaussians(fit) : [],
    barGaussians({ ...bar, light: wanted }),
  );
  // The bar is what the maps gave up, so the two together are the picture again.
  bar = { ...bar, light: moved.taken };
  const young = disc.light * disc.youngShare;
  const light = moved.old + young;
  // The young and line light stay what they were: the bar's share comes from the old stars.
  const kept = disc.light / light;
  disc = {
    ...disc,
    light,
    youngShare: Math.min(1, young / light),
    lineShare: disc.lineShare * kept,
    gr: moved.gr,
  };
  marked['bar.light'] = taken;
  return { parts: { disc, bulge, bar, halo, maps: moved.maps }, sources: marked };
}
