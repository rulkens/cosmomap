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
import { deriveDustHeaderLanes } from '../dust/utils/deriveDustHeaderLanes';
import { packFieldSlices } from '../utils/packFieldSlices';
import { packHiiSlices } from '../utils/packHiiSlices';
import { EMPTY_SHELLS_AND_YOUNG } from '../starFormation/data/emptyShellsAndYoung';
import type { GalaxyMaps } from '../../@types/galaxy/GalaxyMaps';
import type { Galaxy } from '../../@types/galaxy/Galaxy';
import type { MapBrightnessPart } from './@types/MapBrightnessPart';
import type { MapDustInputs } from './@types/MapDustInputs';
import type { MapDustNumbers } from './@types/MapDustNumbers';
import type { MapLight } from './@types/MapLight';
import type { GalaxyLightMap } from '../lightGuide/@types/GalaxyLightMap';
import type { DustHeaderLanes } from '../dust/@types/DustHeaderLanes';
import type { FieldSliceCounts } from '../@types/FieldSliceCounts';
import type { GalaxyFieldComponent } from '../mixture/@types/GalaxyFieldComponent';
import type { GalaxyFieldMixtureInput } from '../mixture/@types/GalaxyFieldMixtureInput';
import type { GalaxyFieldModel } from '../@types/GalaxyFieldModel';
import type { HiiSegment } from '../starFormation/@types/HiiSegment';
import type { HiiShellsAndYoungResult } from '../starFormation/@types/HiiShellsAndYoungResult';

/**
 * Map's derived half: everything read off the stated galaxy's maps. No extras, no placed clouds
 * and no fluid; with no galaxy it is empty.
 */
export function createGalaxyMapModel(): (input: GalaxyFieldMixtureInput) => GalaxyFieldModel {
  /**
   * The galaxy's picture before any hand edit, one object while its recipe holds: the redraw reads
   * it apart once. Null while it has yet to be generated; the stored maps stand until then.
   */
  const ownMaps = createDerived<GalaxyMaps | null, GalaxyFieldMixtureInput>({
    key: ({ galaxy, generated }) => [galaxy?.maps, generated],
    compute: ({ galaxy, generated }) => {
      if (!galaxy) return null;
      if (!generatesMaps(galaxy)) return galaxy.maps;
      return generated ? { ...galaxy.maps, ...generated } : null;
    },
  });

  const editedMaps = createDerived<GalaxyMaps | null, GalaxyFieldMixtureInput>({
    key: (input) => [ownMaps.get(input), input.galaxy?.arms],
    compute: (input) => {
      const maps = ownMaps.get(input);
      const { galaxy } = input;
      return galaxy && maps ? mapsForArms(maps, galaxy.arms, galaxy.disc.youngShare) : null;
    },
  });

  /** The galaxy that is drawn: the stated one, over maps that follow its arms. */
  const lightGalaxy = createDerived<Galaxy | null, GalaxyFieldMixtureInput>({
    key: (input) => [input.galaxy, editedMaps.get(input)],
    compute: (input) => {
      const galaxy = input.galaxy ?? null;
      const maps = editedMaps.get(input);
      return galaxy && maps ? { ...galaxy, arms: maps.curves, maps } : galaxy;
    },
  });

  /** Its own node, so an edit of a number leaves the maps' identity across the worker. */
  const mapDust = createDerived<MapDustInputs | null, GalaxyFieldMixtureInput>({
    key: (input) => {
      const galaxy = lightGalaxy.get(input);
      return galaxy ? Object.values(mapDustInputsOf(galaxy)) : [null];
    },
    compute: (input) => {
      const galaxy = lightGalaxy.get(input);
      return galaxy && mapDustInputsOf(galaxy);
    },
  });

  const mapDustNumbers = createDerived<MapDustNumbers | null, GalaxyFieldMixtureInput>({
    key: (input) => [lightGalaxy.get(input)],
    compute: (input) => {
      const galaxy = lightGalaxy.get(input);
      if (!galaxy) return null;
      const { meanAv, height } = galaxy.dust;
      return { meanAv, height, warp: galaxy.disc.warp, radiusKpc: galaxy.radiusKpc };
    },
  });

  /** The smooth light and its knots, rebuilt only when what it reads of the galaxy moves. */
  const mapLight = createDerived<MapLight | null, GalaxyFieldMixtureInput>({
    key: (input) => {
      const galaxy = lightGalaxy.get(input);
      const size = input.mapLook?.quality.lightMapSize;
      return galaxy ? [size, ...Object.values(mapLightInputsOf(galaxy))] : [null];
    },
    compute: (input) => {
      const galaxy = lightGalaxy.get(input);
      const size = input.mapLook?.quality.lightMapSize;
      return galaxy ? mapLightOf(mapLightInputsOf(galaxy), size) : null;
    },
  });

  /** The maps are all of the disc's light: what is left of the field is the halo. */
  const halo = createDerived<readonly GalaxyFieldComponent[], GalaxyFieldMixtureInput>({
    key: (input) => [lightGalaxy.get(input)],
    compute: (input) => {
      const galaxy = lightGalaxy.get(input);
      return galaxy ? mapHaloOf(galaxy.halo, galaxy.radiusKpc) : [];
    },
  });

  const centralLightMap = createDerived<GalaxyLightMap | null, GalaxyFieldMixtureInput>({
    key: (input) => {
      const galaxy = lightGalaxy.get(input);
      const dustHeight = mapDustNumbers.get(input)?.height;
      return [mapLight.get(input), galaxy?.disc, galaxy?.bulge, galaxy?.bar, dustHeight];
    },
    compute: (input) => {
      const galaxy = lightGalaxy.get(input);
      const light = mapLight.get(input);
      const dust = mapDustNumbers.get(input);
      if (!galaxy || !light) return null;
      return {
        // The finest level's side.
        size: Math.sqrt(light.mips[0]!.length / 3),
        mips: light.mips,
        central: mapCentreOf(galaxy),
        dustHeight: dust ? mapDustHeightOf(dust) : 0,
        uniforms: mapLightUniformsOf(galaxy.disc, galaxy.radiusKpc),
      };
    },
  });

  const brightness = createDerived<readonly MapBrightnessPart[], GalaxyFieldMixtureInput>({
    key: (input) => [lightGalaxy.get(input)],
    compute: (input) => {
      const galaxy = lightGalaxy.get(input);
      return galaxy ? mapBrightnessOf(galaxy) : [];
    },
  });

  /** The maps' knots. */
  const hii = createDerived<HiiShellsAndYoungResult, GalaxyFieldMixtureInput>({
    key: (input) => [mapLight.get(input), lightGalaxy.get(input)?.disc],
    compute: (input) => {
      const galaxy = lightGalaxy.get(input);
      const light = mapLight.get(input);
      if (!galaxy || !light) return EMPTY_SHELLS_AND_YOUNG;
      const { warp, lineShare } = galaxy.disc;
      const components = mapKnotComponents(light.knots, warp, lineShare, galaxy.radiusKpc);
      // The shells' segment: the young tier fades out near the disc.
      const segments = [{ label: 'hii:shells', first: 0, count: components.length }];
      return { ...EMPTY_SHELLS_AND_YOUNG, components, segments };
    },
  });

  /** The header's dust lanes — read every frame, moved only by geometry or the dust section. */
  const dustHeaderLanes = createDerived<DustHeaderLanes, GalaxyFieldMixtureInput>({
    key: (input) => [input.geometry, input.fieldTuning.dust],
    compute: (input) => {
      const dust = input.fieldTuning.dust;
      return deriveDustHeaderLanes(input.geometry, dust, dust.enabled);
    },
  });

  const fieldPack = createDerived<
    { packed: Float32Array; counts: FieldSliceCounts },
    GalaxyFieldMixtureInput
  >({
    key: (input) => [halo.get(input)],
    compute: (input) => packFieldSlices(halo.get(input), [], 0),
  });

  const hiiPack = createDerived<
    { packed: Float32Array; segments: readonly HiiSegment[] },
    GalaxyFieldMixtureInput
  >({
    key: (input) => [hii.get(input)],
    compute: (input) => packHiiSlices(hii.get(input), [], 0),
  });

  return (input) => ({
    centralField: {
      components: halo.get(input),
      spurCloudReservation: null,
      armCloudReservation: null,
    },
    lightMap: centralLightMap.get(input),
    brightness: brightness.get(input),
    dustHeaderLanes: dustHeaderLanes.get(input),
    dustBudget: null,
    mapDust: mapDust.get(input),
    mapDustNumbers: mapDustNumbers.get(input),
    digBudget: null,
    fieldPack: fieldPack.get(input),
    hiiPack: hiiPack.get(input),
    armForcing: new Float32Array(0),
    fluidEvents: [],
  });
}
