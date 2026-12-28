import { mapsForArms } from './utils/mapsForArms';
import { generatesMaps } from './utils/generatesMaps';
import { mapDustInputsOf } from './utils/mapDustInputsOf';
import { mapDustHeightOf } from '../dust/utils/mapDustHeightOf';
import { mapBrightnessOf } from './utils/light/mapBrightnessOf';
import { mapCentreOf } from './utils/light/mapCentreOf';
import { mapHaloOf } from './utils/light/mapHaloOf';
import { mapKnotComponents } from './utils/light/mapKnotComponents';
import { mapLightInputsOf } from './utils/light/mapLightInputsOf';
import { mapLightOf } from './utils/light/mapLightOf';
import { mapLightUniformsOf } from './utils/light/mapLightUniformsOf';
import { createDerived } from '../../../../utils/cache/createDerived';
import { extinctionKRgb } from '../../../../utils/rendering/extinctionKRgb';
import { DEFAULT_GALAXY_FIELD_TUNING } from '../mixture/utils/galaxyFieldMixture';
import { packFieldSlices } from '../utils/packFieldSlices';
import { packHiiSlices } from '../utils/packHiiSlices';
import { EMPTY_SHELLS_AND_YOUNG } from '../starFormation/data/emptyShellsAndYoung';
import type { GalaxyMaps } from '../../@types/galaxy/GalaxyMaps';
import type { Galaxy } from '../../@types/galaxy/Galaxy';
import type { MapDustInputs } from './@types/MapDustInputs';
import type { MapLight } from './@types/MapLight';
import type { MapModel } from './@types/MapModel';
import type { MapModelInput } from './@types/MapModelInput';

/**
 * Map's derived half: everything read off the stated galaxy's maps. No extras, no placed clouds
 * and no fluid.
 */
export function createGalaxyMapModel(): (input: MapModelInput) => MapModel {
  /**
   * The galaxy's picture before any hand edit, one object while its recipe holds: the redraw reads
   * it apart once. Null while it has yet to be generated; the stored maps stand until then.
   */
  const ownMaps = createDerived<GalaxyMaps | null, MapModelInput>({
    key: ({ galaxy, generated }) => [galaxy.maps, generated],
    compute: ({ galaxy, generated }) => {
      if (!generatesMaps(galaxy)) return galaxy.maps;
      return generated ? { ...galaxy.maps, ...generated } : null;
    },
  });

  const editedMaps = createDerived<GalaxyMaps | null, MapModelInput>({
    key: (input) => [ownMaps.get(input), input.galaxy.arms],
    compute: (input) => {
      const maps = ownMaps.get(input);
      const { galaxy } = input;
      return maps ? mapsForArms(maps, galaxy.arms, galaxy.disc.youngShare) : null;
    },
  });

  /** The galaxy that is drawn: the stated one, over maps that follow its arms. */
  const lightGalaxy = createDerived<Galaxy, MapModelInput>({
    key: (input) => [input.galaxy, editedMaps.get(input)],
    compute: (input) => {
      const maps = editedMaps.get(input);
      return maps ? { ...input.galaxy, arms: maps.curves, maps } : input.galaxy;
    },
  });

  /** Its own node, so an edit of a number leaves the maps' identity across the worker. */
  const dust = createDerived<MapDustInputs, MapModelInput>({
    key: (input) => Object.values(mapDustInputsOf(lightGalaxy.get(input))),
    compute: (input) => mapDustInputsOf(lightGalaxy.get(input)),
  });

  const dustNumbers = createDerived<MapModel['dustNumbers'], MapModelInput>({
    key: (input) => [lightGalaxy.get(input)],
    compute: (input) => {
      const galaxy = lightGalaxy.get(input);
      const { meanAv, height } = galaxy.dust;
      return { meanAv, height, warp: galaxy.disc.warp, radiusKpc: galaxy.radiusKpc };
    },
  });

  const extinctionRgb = createDerived<MapModel['extinctionRgb'], MapModelInput>({
    key: (input) => [input.galaxy.dust.rV],
    compute: ({ galaxy }) =>
      extinctionKRgb(galaxy.dust.rV, DEFAULT_GALAXY_FIELD_TUNING.dust.redness ?? 1),
  });

  /** The smooth light and its knots, rebuilt only when what it reads of the galaxy moves. */
  const mapLight = createDerived<MapLight, MapModelInput>({
    key: (input) => [
      input.look.quality.lightMapSize,
      ...Object.values(mapLightInputsOf(lightGalaxy.get(input))),
    ],
    compute: (input) =>
      mapLightOf(mapLightInputsOf(lightGalaxy.get(input)), input.look.quality.lightMapSize),
  });

  const lightMap = createDerived<MapModel['lightMap'], MapModelInput>({
    key: (input) => {
      const { disc, bulge, bar } = lightGalaxy.get(input);
      return [mapLight.get(input), disc, bulge, bar, dustNumbers.get(input).height];
    },
    compute: (input) => {
      const galaxy = lightGalaxy.get(input);
      const light = mapLight.get(input);
      return {
        // The finest level's side.
        size: Math.sqrt(light.mips[0]!.length / 3),
        mips: light.mips,
        central: mapCentreOf(galaxy),
        dustHeight: mapDustHeightOf(dustNumbers.get(input)),
        uniforms: mapLightUniformsOf(galaxy.disc, galaxy.radiusKpc),
      };
    },
  });

  const brightness = createDerived<MapModel['brightness'], MapModelInput>({
    key: (input) => [lightGalaxy.get(input)],
    compute: (input) => mapBrightnessOf(lightGalaxy.get(input)),
  });

  /** The maps are all of the disc's light: what is left of the field is the halo. */
  const halo = createDerived<MapModel['halo'], MapModelInput>({
    key: (input) => [lightGalaxy.get(input)],
    compute: (input) => {
      const galaxy = lightGalaxy.get(input);
      return packFieldSlices(mapHaloOf(galaxy.halo, galaxy.radiusKpc), [], 0);
    },
  });

  /** The maps' knots. */
  const knots = createDerived<MapModel['knots'], MapModelInput>({
    key: (input) => [mapLight.get(input), lightGalaxy.get(input).disc],
    compute: (input) => {
      const galaxy = lightGalaxy.get(input);
      const { warp, lineShare } = galaxy.disc;
      const components = mapKnotComponents(
        mapLight.get(input).knots,
        warp,
        lineShare,
        galaxy.radiusKpc,
      );
      // The shells' segment: the young tier fades out near the disc.
      const segments = [{ label: 'hii:shells', first: 0, count: components.length }];
      return packHiiSlices({ ...EMPTY_SHELLS_AND_YOUNG, components, segments }, [], 0);
    },
  });

  return (input) => ({
    lightMap: lightMap.get(input),
    brightness: brightness.get(input),
    dust: dust.get(input),
    dustNumbers: dustNumbers.get(input),
    extinctionRgb: extinctionRgb.get(input),
    halo: halo.get(input),
    knots: knots.get(input),
  });
}
